/**
 * @file 自燃 / 炸花 / 吸火 / 隐藏蜡烛。
 * @description
 * 通过定时分片写入大量内存地址实现自燃、炸花与隐藏蜡烛，
 * 通过多段特征搜索实现吸火。参数来自 `config/burnBloom.config.js`。
 */

import { setAddr } from '../core/addressRegistry.js'
import {
  BURN_BLOOM_LOOP_CONFIG,
  BURN_CONFIG,
  BLOOM_CONFIG,
  XIHUO_CONFIG,
  CANDLE_CONFIG,
  BURN_BLOOM_TEXT
} from '../../config/burnBloom.config.js'

// ================= 自燃 / 炸花 =================
/** @type {?ReturnType<typeof setTimeout>} 自燃循环定时器 */
let burnTimer = null
/** @type {?ReturnType<typeof setTimeout>} 炸花循环定时器 */
let bloomTimer = null
/** @type {?number} 自燃基址缓存 */
let burnAddr = null
/** @type {?number} 炸花基址缓存 */
let bloomAddr = null

/** @type {{index: number, coolDown: number}} 自燃分片进度 */
let burnState = { index: 0, coolDown: 0 }
/** @type {{index: number, coolDown: number}} 炸花分片进度 */
let bloomState = { index: 0, coolDown: 0 }

/**
 * 计算实际写入区间起点：定位地址减去 step * backSteps（向低地址回退）。
 * 例如自燃定位到 0x15ba668d8、step=464、backSteps=200 时，
 * 起点为 0x15ba668d8 - 464 * 200，再向后递增写 max 个地址，
 * 即可覆盖位于定位地址下方的目标地址。
 * @param {number} baseAddr 搜索定位到的基准地址。
 * @param {{step: number, backSteps: number}} cfg 功能参数配置。
 * @returns {number} 写入区间起始地址；基准地址无效时返回 0。
 */
function resolveWriteStart(baseAddr, cfg) {
  if (!(baseAddr > 0)) return 0
  const backOffset = cfg.step * cfg.backSteps
  return baseAddr > backOffset ? baseAddr - backOffset : baseAddr
}

/**
 * 写入当前分片：以回退后的起点为基准，按 step 递增写 max 个地址，每次只写 slicePerLoop 个。
 * @param {number} baseAddr 搜索定位到的基准地址。
 * @param {{max: number, step: number, backSteps: number, writeValue: number}} cfg 功能参数配置。
 * @param {{index: number, coolDown: number}} state 分片进度。
 * @returns {void}
 */
function writeSlice(baseAddr, cfg, state) {
  const rangeStart = resolveWriteStart(baseAddr, cfg)
  if (rangeStart <= 0) return
  const start = state.index
  const end = Math.min(start + BURN_BLOOM_LOOP_CONFIG.slicePerLoop, cfg.max)
  for (let j = start; j < end; j++) {
    try {
      h5gg.setValue(rangeStart + cfg.step * j, cfg.writeValue, BURN_BLOOM_LOOP_CONFIG.writeType)
    } catch (e) {}
  }
  state.index = (end >= cfg.max) ? 0 : end
}

/**
 * 自燃循环：每轮分片写入固定数量的 F32=1。
 * @param {boolean} enabled 是否开启。
 * @returns {void}
 */
export function burnLoop(enabled) {
  if (burnTimer) {
    clearTimeout(burnTimer)
    burnTimer = null
  }
  if (!enabled) {
    burnState = { index: 0, coolDown: 0 }
    return
  }

  if (!burnAddr) {
    const ok = searchBurnAddr()
    if (!ok) {
      uni.showToast({ icon: 'none', title: BURN_BLOOM_TEXT.burnNotFoundToast })
      return
    }
    burnState.index = 0
    setAddr(BURN_CONFIG.addrKey, burnAddr, { type: BURN_BLOOM_LOOP_CONFIG.addrType })
  } else {
    try {
      const test = h5gg.getValue('0x' + burnAddr.toString(16), 'F32')
      if (test === undefined || test === null) {
        burnAddr = null
        const ok = searchBurnAddr()
        if (!ok) {
          uni.showToast({ icon: 'none', title: BURN_BLOOM_TEXT.burnInvalidToast })
          return
        }
        burnState.index = 0
        setAddr(BURN_CONFIG.addrKey, burnAddr, { type: BURN_BLOOM_LOOP_CONFIG.addrType })
      }
    } catch (e) {
      burnAddr = null
      const ok = searchBurnAddr()
      if (!ok) {
        uni.showToast({ icon: 'none', title: BURN_BLOOM_TEXT.burnInvalidToast })
        return
      }
      burnState.index = 0
      setAddr(BURN_CONFIG.addrKey, burnAddr, { type: BURN_BLOOM_LOOP_CONFIG.addrType })
    }
  }

  if (burnAddr > 0) {
    writeSlice(burnAddr, BURN_CONFIG, burnState)
  }

  burnTimer = setTimeout(() => burnLoop(true), BURN_BLOOM_LOOP_CONFIG.loopDelayMs)
}

/**
 * 搜索自燃地址（主方式失败时自动尝试备用方式）。
 * @private
 * @returns {boolean} 是否找到。
 */
function searchBurnAddr() {
  try {
    h5gg.clearResults()
    h5gg.searchNumber(
      BURN_CONFIG.featureI32,
      'I32',
      BURN_BLOOM_LOOP_CONFIG.searchFrom,
      BURN_BLOOM_LOOP_CONFIG.searchTo
    )
    const cnt = h5gg.getResultsCount()
    if (cnt > 0) {
      const results = h5gg.getResults(cnt)
      if (results && results.length > 0) {
        for (let i = 0; i < results.length; i++) {
          const addrNum = Number(results[i].address)
          const v20 = Number(h5gg.getValue(addrNum + BURN_CONFIG.checkOffset20, BURN_CONFIG.checkType20))
          const v72 = Number(h5gg.getValue(addrNum + BURN_CONFIG.checkOffset72, BURN_CONFIG.checkType72))
          if (v20 === BURN_CONFIG.checkValue20 && v72 === BURN_CONFIG.checkValue72) {
            burnAddr = addrNum + BURN_CONFIG.resultOffset
            h5gg.clearResults()
            return true
          }
        }
      }
    }
    h5gg.clearResults()
  } catch (e) {
    try { h5gg.clearResults() } catch (_) {}
  }
  return searchBurnAddrFallback()
}

/**
 * 备用搜索自燃地址：
 * 先搜 I32 1003，再邻近搜 I32 -1027080192，再次全范围搜 -1027080192，
 * 命中地址向上偏移 -64（地址 - 64）即为自燃地址。
 * @private
 * @returns {boolean} 是否找到。
 */
function searchBurnAddrFallback() {
  try {
    h5gg.clearResults()
    h5gg.searchNumber(
      BURN_CONFIG.fallbackFeatureI32,
      'I32',
      BURN_BLOOM_LOOP_CONFIG.searchFrom,
      BURN_BLOOM_LOOP_CONFIG.searchTo
    )
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }

    h5gg.searchNearby(
      BURN_CONFIG.fallbackNearbyI32,
      'I32',
      BURN_CONFIG.fallbackNearbyRange
    )
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }

    h5gg.searchNumber(
      BURN_CONFIG.fallbackSecondI32,
      'I32',
      BURN_BLOOM_LOOP_CONFIG.searchFrom,
      BURN_BLOOM_LOOP_CONFIG.searchTo
    )
    const cnt = h5gg.getResultsCount()
    if (cnt === 0) {
      h5gg.clearResults()
      return false
    }
    const results = h5gg.getResults(cnt)
    if (!results || results.length === 0) {
      h5gg.clearResults()
      return false
    }

    for (let i = 0; i < results.length; i++) {
      const addrNum = Number(results[i].address)
      if (!Number.isFinite(addrNum) || addrNum <= 0) continue
      const candidate = addrNum + BURN_CONFIG.fallbackAddrOffset
      if (candidate <= 0) continue
      burnAddr = candidate
      h5gg.clearResults()
      return true
    }

    h5gg.clearResults()
    return false
  } catch (e) {
    try { h5gg.clearResults() } catch (_) {}
    return false
  }
}

/** @type {number} 炸花候选基址临时值 */
let zrzhBaseAddr = 0

/**
 * 搜索单次炸花地址。
 * @private
 * @returns {number|boolean} 命中返回地址，失败返回 false，扫描完无命中返回 true。
 */
function searchOneZhahua() {
  try {
    h5gg.clearResults()
    h5gg.searchNumber(BLOOM_CONFIG.featureI32, 'I32', BURN_BLOOM_LOOP_CONFIG.searchFrom, BURN_BLOOM_LOOP_CONFIG.searchTo)
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }
    h5gg.searchNearby(BLOOM_CONFIG.nearbyI64, 'I64', BLOOM_CONFIG.nearbyRange)
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }
    h5gg.searchNumber(BLOOM_CONFIG.secondI64, 'I64', BURN_BLOOM_LOOP_CONFIG.searchFrom, BURN_BLOOM_LOOP_CONFIG.searchTo)
    const cnt = h5gg.getResultsCount()
    if (cnt === 0) {
      h5gg.clearResults()
      return false
    }
    const results = h5gg.getResults(cnt)
    if (!results || results.length === 0) {
      h5gg.clearResults()
      return false
    }
    for (let i = 0; i < results.length; i++) {
      const addrNum = Number(results[i].address)
      const v4 = Number(h5gg.getValue(addrNum + BLOOM_CONFIG.checkOffset4, 'I32'))
      const v8 = Number(h5gg.getValue(addrNum + BLOOM_CONFIG.checkOffset8, 'I64'))
      const v1420 = Number(h5gg.getValue(addrNum + BLOOM_CONFIG.checkOffset1420, 'F64'))
      if (v4 === BLOOM_CONFIG.checkValue4 && v8 === BLOOM_CONFIG.checkValue8 && v1420 === BLOOM_CONFIG.checkValue1420) {
        zrzhBaseAddr = addrNum + BLOOM_CONFIG.baseOffset
        return zrzhBaseAddr
      }
    }
    h5gg.clearResults()
    return true
  } catch (e) {
    return false
  }
}

/** @type {number} 炸花任务代际号（避免异步搜索期间被重新开启后串台） */
let bloomGen = 0

/**
 * 炸花循环：每轮分片写入固定数量的 F32=0。
 * @param {boolean} enabled 是否开启。
 * @returns {void}
 */
export function bloomLoop(enabled) {
  const gen = ++bloomGen
  if (bloomTimer) {
    clearTimeout(bloomTimer)
    bloomTimer = null
  }
  if (!enabled) {
    bloomState = { index: 0, coolDown: 0 }
    return
  }

  if (!bloomAddr) {
    const addr = searchOneZhahua()
    if (gen !== bloomGen) return
    if (!(addr > 0)) {
      uni.showToast({ icon: 'none', title: BURN_BLOOM_TEXT.bloomNotFoundToast })
      return
    }
    bloomAddr = addr
    bloomState.index = 0
    setAddr(BLOOM_CONFIG.addrKey, bloomAddr, { type: BURN_BLOOM_LOOP_CONFIG.addrType })
  } else {
    let valid = false
    try {
      const test = h5gg.getValue('0x' + bloomAddr.toString(16), 'F32')
      if (test !== undefined && test !== null) valid = true
    } catch (e) {}

    if (!valid) {
      bloomAddr = null
      const addr = searchOneZhahua()
      if (gen !== bloomGen) return
      if (!(addr > 0)) {
        uni.showToast({ icon: 'none', title: BURN_BLOOM_TEXT.bloomInvalidToast })
        return
      }
      bloomAddr = addr
      bloomState.index = 0
      setAddr(BLOOM_CONFIG.addrKey, bloomAddr, { type: BURN_BLOOM_LOOP_CONFIG.addrType })
      uni.showToast({ icon: 'none', title: '0x' + addr.toString(16) })
    }
  }

  if (bloomAddr > 0) {
    writeSlice(bloomAddr, BLOOM_CONFIG, bloomState)
  }

  if (gen !== bloomGen) return
  bloomTimer = setTimeout(() => bloomLoop(true), BURN_BLOOM_LOOP_CONFIG.loopDelayMs)
}

/**
 * 停止自燃循环并重置进度。
 * @returns {void}
 */
export function stopBurnLoop() {
  if (burnTimer) {
    clearTimeout(burnTimer)
    burnTimer = null
  }
  burnState = { index: 0, coolDown: 0 }
}

/**
 * 停止炸花循环并重置进度。
 * @returns {void}
 */
export function stopBloomLoop() {
  if (bloomTimer) {
    clearTimeout(bloomTimer)
    bloomTimer = null
  }
  bloomState = { index: 0, coolDown: 0 }
}

/**
 * 在指定地址区间内执行完整吸火流程。
 * @private
 * @param {string} minHex 区间起始地址（十六进制）。
 * @param {string} maxHex 区间结束地址（十六进制）。
 * @returns {boolean} 是否成功写入。
 */
function runXihuoSearch(minHex, maxHex) {
  try {
    h5gg.clearResults()

    h5gg.searchNumber(XIHUO_CONFIG.value, XIHUO_CONFIG.searchType, minHex, maxHex)
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }

    h5gg.searchNearby(XIHUO_CONFIG.nearbyValue, XIHUO_CONFIG.searchType, XIHUO_CONFIG.nearbyRange)
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }

    h5gg.searchNumber(XIHUO_CONFIG.value, XIHUO_CONFIG.searchType, minHex, maxHex)
    const count = h5gg.getResultsCount()
    if (!count) {
      h5gg.clearResults()
      return false
    }

    h5gg.editAll(XIHUO_CONFIG.editValue, XIHUO_CONFIG.searchType)
    console.log(BURN_BLOOM_TEXT.xihuoDoneLog + count + BURN_BLOOM_TEXT.xihuoDoneSuffix)
    return true
  } catch (e) {
    try { h5gg.clearResults() } catch (_) {}
    return false
  }
}

/**
 * 三段式吸火：第一段固定 0x100000000 ~ 0x200000000，再加两个固定簇，任一命中即成功。
 * @returns {Promise<boolean>} 是否成功。
 */
export async function xihuoOnce() {
  if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
    return false
  }

  const allRanges = [
    [XIHUO_CONFIG.rangeFrom, XIHUO_CONFIG.rangeTo]
  ].concat(XIHUO_CONFIG.fixedRanges)

  for (let i = 0; i < allRanges.length; i++) {
    const seg = allRanges[i]
    const label = i === 0
      ? BURN_BLOOM_TEXT.xihuoSegmentPrefix
      : BURN_BLOOM_TEXT.xihuoSegmentPattern + (i + 1) + BURN_BLOOM_TEXT.xihuoSegmentSuffix

    uni.showToast({
      icon: 'none',
      title: `${label} ${seg[0]} ~ ${seg[1]}`,
      duration: XIHUO_CONFIG.toastDuration
    })
    console.log(BURN_BLOOM_TEXT.xihuoSegLog + label + ':', { min: seg[0], max: seg[1] })

    if (runXihuoSearch(seg[0], seg[1])) return true
  }

  console.log(BURN_BLOOM_TEXT.xihuoAllFailed)
  return false
}

// ================= 隐藏蜡烛 =================
/** @type {?string} 蜡烛基址缓存（十六进制字符串） */
let candleBaseAddrCache = null

/**
 * 查找隐藏蜡烛基址。
 * @private
 * @returns {Promise<string|null>} 基址十六进制字符串。
 */
async function findCandleBaseAddrs() {
  if (candleBaseAddrCache) {
    try {
      const v = Number(h5gg.getValue(candleBaseAddrCache, 'I32'))
      if (Number.isFinite(v)) return candleBaseAddrCache
    } catch (e) {}
    candleBaseAddrCache = null
  }

  if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
    return null
  }

  try { h5gg.clearResults() } catch (e) {}
  try {
    h5gg.searchNumber(CANDLE_CONFIG.featureI32, 'I32', CANDLE_CONFIG.searchFrom, CANDLE_CONFIG.searchTo)
  } catch (e) {
    return null
  }

  await new Promise(r => setTimeout(r, 0))

  let results = []
  try {
    const count = h5gg.getResultsCount()
    if (!count) return null
    const raw = h5gg.getResults(count) || []
    for (let i = 0; i < raw.length; i++) results.push(raw[i])
  } catch (e) {
    return null
  }

  for (let i = 0; i < results.length; i++) {
    const item = results[i]
    if (!item || !item.address || item.type !== 'I32') continue

    let valAtAddr
    try {
      valAtAddr = Number(h5gg.getValue(item.address, 'I32'))
    } catch (e) {
      continue
    }
    if (valAtAddr !== Number(CANDLE_CONFIG.featureI32)) continue

    const nextAddrNum = Number(item.address)
    if (!Number.isFinite(nextAddrNum) || nextAddrNum <= 0) continue

    const nextAddrHex = '0x' + (nextAddrNum + CANDLE_CONFIG.nextOffset).toString(16)

    let nextVal
    try {
      nextVal = Number(h5gg.getValue(nextAddrHex, 'I32'))
    } catch (e) {
      continue
    }

    if (CANDLE_CONFIG.nextValues.includes(nextVal)) {
      candleBaseAddrCache = nextAddrHex
      setAddr(CANDLE_CONFIG.addrKey, nextAddrHex, { type: CANDLE_CONFIG.addrType })
      return nextAddrHex
    }
  }

  return null
}

/**
 * 设置隐藏蜡烛可见性。
 * @param {boolean} visible 是否显示（未勾选隐藏时 visible=true 写入显示值）。
 * @returns {Promise<boolean>} 是否成功。
 */
export async function setCandleVisibility(visible) {
  try {
    const yclzaddr = await findCandleBaseAddrs()
    if (!yclzaddr) return false

    const base = Number(yclzaddr)
    if (!Number.isFinite(base) || base <= 0) {
      candleBaseAddrCache = null
      return false
    }

    const value = visible ? CANDLE_CONFIG.visibleValue : CANDLE_CONFIG.hiddenValue
    for (let batch = 0; batch < Math.ceil(CANDLE_CONFIG.total / CANDLE_CONFIG.batchSize); batch++) {
      const start = batch * CANDLE_CONFIG.batchSize
      const end = Math.min(start + CANDLE_CONFIG.batchSize, CANDLE_CONFIG.total)
      for (let i = start; i < end; i++) {
        const addr = '0x' + (base - CANDLE_CONFIG.step * i).toString(16)
        h5gg.setValue(addr, value, CANDLE_CONFIG.writeType)
      }
      if (batch % CANDLE_CONFIG.busyBatchEvery === 0) {
        let d = 0
        while (d < CANDLE_CONFIG.busyLoopCount) d++
      }
    }
    return true
  } catch (err) {
    candleBaseAddrCache = null
    return false
  }
}

/**
 * 清除蜡烛地址缓存。
 * @returns {void}
 */
export function clearCandleAddr() {
  candleBaseAddrCache = null
}

/**
 * 清理自燃 / 炸花 / 蜡烛地址缓存（供统一缓存清理入口调用）。
 * @returns {void}
 */
export function clearBurnBloomCaches() {
  burnAddr = null
  bloomAddr = null
  candleBaseAddrCache = null
}
