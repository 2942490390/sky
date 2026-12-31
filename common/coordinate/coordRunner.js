/**
 * @file 坐标读取、修改与自动跑图。
 * @description
 * 通过特征搜索优先定位玩家坐标地址，失败时回退 `getPtr('rwdz')`；
 * 提供缓存校验、坐标轮询、单轴修改、瞬移与点位自动跑图。参数来自 `config/coord.config.js`。
 */

import { getPtr, readHexU32 } from '../core/h5gg.js'
import { setAddr, invalidateAddr } from '../core/addressRegistry.js'
import { AUTO_RUN_POINTS } from '../../config/autoRunPoints.config.js'
import { COORD_CONFIG, COORD_LOOP_CONFIG, COORD_TEXT } from '../../config/coord.config.js'

// ================= 缓存状态 =================
/** @type {?ReturnType<typeof setTimeout>} 坐标轮询定时器 */
let coordTimer = null
/** @type {?Function} 坐标轮询回调 */
let coordCallback = null
/** @type {boolean} 坐标轮询运行标志 */
let coordLoopRunning = false
/** @type {number} x 的地址（z = +4, y = +8） */
let cachedXAddr = 0
/** @type {number} 特征值地址 */
let cachedFlagAddr = 0
/** @type {number} 特征值 -40 处必须是 35 */
let cachedKey35Addr = 0

/**
 * 使人物坐标相关地址缓存失效。
 * @returns {void}
 */
export function invalidateRwdzCache() {
  cachedXAddr = 0
  cachedFlagAddr = 0
  cachedKey35Addr = 0
  invalidateAddr('coordX')
  invalidateAddr('coordZ')
  invalidateAddr('coordY')
}

/**
 * 注册坐标地址（X / Z / Y / 特征值）到地址注册表。
 * @private
 * @param {number} xAddr X 坐标地址。
 * @param {number} flagAddr 特征值地址。
 * @returns {void}
 */
function registerCoordAddrs(xAddr, flagAddr) {
  setAddr('coordX', xAddr, { type: COORD_CONFIG.axisType })
  setAddr('coordZ', xAddr + COORD_CONFIG.axisOffsetZ, { type: COORD_CONFIG.axisType })
  setAddr('coordY', xAddr + COORD_CONFIG.axisOffsetY, { type: COORD_CONFIG.axisType })
  setAddr('flagAddr', flagAddr, {
    type: COORD_CONFIG.flagAddrType,
    value: readHexU32(flagAddr)
  })
}

/**
 * 用缓存地址读取一次坐标并校验特征值是否仍有效。
 * @private
 * @returns {{x: number, z: number, y: number}|null} 坐标或 null。
 */
function readFromCache() {
  if (!cachedXAddr) return null
  try {
    const hexStr = readHexU32(cachedFlagAddr)
    if (hexStr !== COORD_CONFIG.expectedFlagHex) return null

    const c35 = Number(h5gg.getValue('0x' + cachedKey35Addr.toString(16), COORD_CONFIG.key35Type))
    if (c35 !== COORD_CONFIG.check35Value) return null

    const x = Number(h5gg.getValue('0x' + cachedXAddr.toString(16), 'F32'))
    const z = Number(h5gg.getValue('0x' + (cachedXAddr + COORD_CONFIG.axisOffsetZ).toString(16), 'F32'))
    const y = Number(h5gg.getValue('0x' + (cachedXAddr + COORD_CONFIG.axisOffsetY).toString(16), 'F32'))

    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return null

    registerCoordAddrs(cachedXAddr, cachedFlagAddr)
    return { x, z, y }
  } catch (e) {
    return null
  }
}

/**
 * 搜索玩家坐标地址（特征码定位）。
 * 命中条件：候选地址 -212 处 == 5 且 -188 处 == 35，命中后 x 地址 = 候选地址 - 148。
 * @private
 * @returns {number} 命中返回 x 地址（>0）；未命中/异常返回 0。
 */
function searchPlayerAddr() {
  try {
    h5gg.clearResults()
    h5gg.searchNumber(
      COORD_CONFIG.featureValue,
      'I32',
      COORD_CONFIG.searchFrom,
      COORD_CONFIG.searchTo
    )
    const cnt = h5gg.getResultsCount()
    if (cnt === 0) {
      h5gg.clearResults()
      return 0
    }
    const results = h5gg.getResults(cnt)
    if (!results || results.length === 0) {
      h5gg.clearResults()
      return 0
    }

    let foundXAddr = 0
    for (let i = 0; i < results.length; i++) {
      const addr = Number(results[i].address)
      if (!addr || addr <= 0) continue
      const add212 = addr - COORD_CONFIG.check5Delta
      const add188 = addr - COORD_CONFIG.check35Delta
      const v5 = Number(h5gg.getValue(add212, COORD_CONFIG.key35Type))
      const v35 = Number(h5gg.getValue(add188, COORD_CONFIG.key35Type))
      if (v5 === COORD_CONFIG.check5Value && v35 === COORD_CONFIG.check35Value) {
        foundXAddr = addr - COORD_CONFIG.flagCheckOffset
      }
    }
    h5gg.clearResults()
    return foundXAddr
  } catch (e) {
    h5gg.clearResults()
    return 0
  }
}

/**
 * 首次定位：优先特征搜索，失败回退 `getPtr('rwdz')`，成功后回灌缓存。
 * @private
 * @returns {Promise<{x: number, z: number, y: number}|null>} 坐标或 null。
 */
async function readByPtrAndCache() {
  let xAddr = searchPlayerAddr()

  if (xAddr) {
    console.log(COORD_TEXT.featureHitLog + xAddr.toString(16))
  }

  if (!xAddr) {
    try {
      const raw = await getPtr(COORD_LOOP_CONFIG.rwdzKey)
      if (raw) {
        xAddr = typeof raw === 'bigint' ? Number(raw) : Number(raw)
      }
    } catch {
      return null
    }
    if (!xAddr) return null
    console.log(COORD_TEXT.fallbackLog + xAddr.toString(16))
  }

  try {
    const x = Number(h5gg.getValue('0x' + xAddr.toString(16), 'F32'))
    const z = Number(h5gg.getValue('0x' + (xAddr + COORD_CONFIG.axisOffsetZ).toString(16), 'F32'))
    const y = Number(h5gg.getValue('0x' + (xAddr + COORD_CONFIG.axisOffsetY).toString(16), 'F32'))

    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return null

    cachedXAddr = xAddr
    cachedFlagAddr = xAddr + COORD_CONFIG.cachedFlagOffset
    cachedKey35Addr = xAddr + COORD_CONFIG.cachedKey35Offset
    registerCoordAddrs(cachedXAddr, cachedFlagAddr)
    return { x, z, y }
  } catch {
    return null
  }
}

/**
 * 读取一次坐标：缓存有效直接返回，否则重新定位并回灌缓存。
 * @returns {Promise<{x: number, z: number, y: number}|null>} 坐标或 null。
 */
export async function readCoordOnce() {
  const cached = readFromCache()
  if (cached) return cached

  const fresh = await readByPtrAndCache()
  if (fresh) return fresh

  invalidateRwdzCache()
  return null
}

/**
 * 确保坐标地址已缓存（不返回坐标）。
 * @returns {Promise<boolean>} 是否已缓存。
 */
export async function ensureCoordAddrCached() {
  if (cachedXAddr) {
    if (readFromCache()) return true
    invalidateRwdzCache()
  }
  const fresh = await readByPtrAndCache()
  return !!fresh
}

/**
 * 启动坐标轮询。
 * @param {(coord: {x: number, z: number, y: number}) => void} cb 坐标回调。
 * @param {number} [interval=500] 轮询间隔（毫秒）。
 * @param {number} [firstDelay=300] 首次延迟（毫秒）。
 * @returns {void}
 */
export function startCoordLoop(cb, interval = COORD_LOOP_CONFIG.intervalMs, firstDelay = COORD_LOOP_CONFIG.firstDelayMs) {
  stopCoordLoop()
  coordCallback = cb
  coordLoopRunning = true

  /**
   * 单轮轮询。
   * @returns {Promise<void>} 无返回值。
   */
  const tick = async () => {
    if (!coordLoopRunning || !coordCallback) return

    try {
      const c = await readCoordOnce()
      if (c && coordCallback && coordLoopRunning) coordCallback(c)
    } catch (e) {
      console.warn(COORD_TEXT.loopErrorLog, e)
    }

    if (coordLoopRunning && coordCallback) {
      coordTimer = setTimeout(tick, interval)
    }
  }

  coordTimer = setTimeout(tick, firstDelay)
}

/**
 * 停止坐标轮询。
 * @returns {void}
 */
export function stopCoordLoop() {
  coordLoopRunning = false
  if (coordTimer) {
    clearTimeout(coordTimer)
    coordTimer = null
  }
  coordCallback = null
}

/**
 * 修改单个坐标轴。
 * @param {'x'|'z'|'y'} axis 坐标轴。
 * @param {number|string} value 目标值。
 * @returns {Promise<boolean>} 是否修改成功。
 */
export async function setCoordAxis(axis, value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false

  const ok = await ensureCoordAddrCached()
  if (!ok || !cachedXAddr) return false

  const offset = axis === 'x'
    ? COORD_CONFIG.axisOffsetX
    : axis === 'z'
      ? COORD_CONFIG.axisOffsetZ
      : COORD_CONFIG.axisOffsetY
  h5gg.setValue('0x' + (cachedXAddr + offset).toString(16), v, 'F32')
  return true
}

/**
 * 瞬移到指定坐标。
 * @param {number} x X 坐标。
 * @param {number} z Z 坐标。
 * @param {number} y Y 坐标。
 * @returns {Promise<boolean>} 是否修改成功。
 */
export async function teleportTo(x, z, y) {
  const ok = await ensureCoordAddrCached()
  if (!ok || !cachedXAddr) return false
  h5gg.setValue('0x' + cachedXAddr.toString(16), x, 'F32')
  h5gg.setValue('0x' + (cachedXAddr + COORD_CONFIG.axisOffsetZ).toString(16), z, 'F32')
  h5gg.setValue('0x' + (cachedXAddr + COORD_CONFIG.axisOffsetY).toString(16), y, 'F32')
  return true
}

// ================= 自动跑图 =================
/** @type {?ReturnType<typeof setTimeout>} 自动跑图定时器 */
let autoRunTimer = null
/** @type {boolean} 自动跑图运行中 */
let autoRunRunning = false
/** @type {number} 当前点位索引 */
let autoRunIndex = 0
/** @type {number} 当前间隔（秒） */
let autoRunIntervalSec = COORD_LOOP_CONFIG.defaultRunIntervalSec
/** @type {boolean} 是否正在启动中（防重入） */
let autoRunStarting = false

/**
 * 启动自动跑图。
 * @param {Object} [opts={}] 选项。
 * @param {number} [opts.intervalSec=3.0] 每步间隔（秒）。
 * @param {boolean} [opts.reset=false] 是否重置索引。
 * @param {Function} [opts.onStep] 每步完成回调 `(index, total) => void`。
 * @param {Function} [opts.onFinish] 全部完成回调。
 * @returns {Promise<void>} 无返回值。
 */
export async function startAutoRun(opts = {}) {
  if (autoRunStarting) return
  autoRunStarting = true
  try {
    const {
      intervalSec = COORD_LOOP_CONFIG.defaultRunIntervalSec,
      reset = false,
      onStep,
      onFinish
    } = opts
    if (autoRunTimer) {
      clearTimeout(autoRunTimer)
      autoRunTimer = null
    }
    if (reset) autoRunIndex = 0
    autoRunIntervalSec = Number.isFinite(intervalSec) && intervalSec >= 0
      ? intervalSec
      : COORD_LOOP_CONFIG.defaultRunIntervalSecFallback
    autoRunRunning = true

    /**
     * 执行一个点位并安排下一步。
     * @returns {Promise<void>} 无返回值。
     */
    const step = async () => {
      if (!autoRunRunning) return
      try {
        if (autoRunIndex >= AUTO_RUN_POINTS.length) {
          stopAutoRun()
          try {
            onFinish && onFinish()
          } catch (e) {}
          return
        }
        const p = AUTO_RUN_POINTS[autoRunIndex]
        await teleportTo(p[0], p[1], p[2])
        if (!autoRunRunning) return
        try {
          onStep && onStep(autoRunIndex, AUTO_RUN_POINTS.length)
        } catch (e) {}
        autoRunIndex++
      } catch (e) {
        console.error(COORD_TEXT.stepErrorLog, e)
      } finally {
        if (autoRunRunning) autoRunTimer = setTimeout(step, autoRunIntervalSec * 1000)
      }
    }
    step()
  } finally {
    autoRunStarting = false
  }
}

/**
 * 停止自动跑图。
 * @returns {void}
 */
export function stopAutoRun() {
  autoRunRunning = false
  if (autoRunTimer) {
    clearTimeout(autoRunTimer)
    autoRunTimer = null
  }
}

/**
 * 重置自动跑图索引。
 * @returns {void}
 */
export function resetAutoRunIndex() {
  autoRunIndex = 0
}

/**
 * 是否正在自动跑图。
 * @returns {boolean} 运行状态。
 */
export function isAutoRunRunning() {
  return autoRunRunning
}

/**
 * 获取自动跑图进度。
 * @returns {{current: number, total: number}} 当前进度。
 */
export function getAutoRunProgress() {
  return {
    current: autoRunIndex,
    total: AUTO_RUN_POINTS.length
  }
}

/**
 * 重置自动跑图模块状态。
 * @returns {void}
 */
export function resetAutoRunModule() {
  stopAutoRun()
  autoRunIndex = 0
  autoRunStarting = false
}

/**
 * 同步获取人物 x 地址（缓存有效优先，否则特征搜索）。
 * @returns {number} x 地址（>0），失败返回 0。
 */
export function getPlayerXAddrSync() {
  if (cachedXAddr) {
    try {
      const hexStr = readHexU32(cachedFlagAddr)
      if (hexStr === COORD_CONFIG.expectedFlagHex) {
        const c35 = Number(h5gg.getValue('0x' + cachedKey35Addr.toString(16), COORD_CONFIG.key35Type))
        if (c35 === COORD_CONFIG.check35Value) {
          const x = Number(h5gg.getValue('0x' + cachedXAddr.toString(16), 'F32'))
          const z = Number(h5gg.getValue('0x' + (cachedXAddr + COORD_CONFIG.axisOffsetZ).toString(16), 'F32'))
          const y = Number(h5gg.getValue('0x' + (cachedXAddr + COORD_CONFIG.axisOffsetY).toString(16), 'F32'))
          if (Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(y)) {
            return cachedXAddr
          }
        }
      }
    } catch (e) {}
    invalidateRwdzCache()
  }

  const xAddr = searchPlayerAddr()
  if (xAddr) {
    cachedXAddr = xAddr
    cachedFlagAddr = xAddr + COORD_CONFIG.cachedFlagOffset
    cachedKey35Addr = xAddr + COORD_CONFIG.cachedKey35Offset
    try {
      registerCoordAddrs(cachedXAddr, cachedFlagAddr)
    } catch (e) {}
    console.log(COORD_TEXT.syncHitLog + xAddr.toString(16))
    return xAddr
  }

  return 0
}
