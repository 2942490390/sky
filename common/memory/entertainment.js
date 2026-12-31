/**
 * @file 娱乐功能独立模块。
 * @description
 * 提供通用循环写入器与分片批写器，并基于配置生成能量、隐身、守护无翼、
 * 无视冥龙、防举报、好友树、燃烧弹、去风墙、跳过动画、烟花与全局离线功能。
 * 依赖 `../core/h5gg.js` 的指针/模块地址读取与地址注册表上报。
 */

import { getPtr, getModuleAddr } from '../core/h5gg.js'
import { setAddr } from '../core/addressRegistry.js'
import {
  ENTERTAINMENT_LOOP_CONFIG,
  ENTERTAINMENT_WRITE_LOOPS,
  ENTERTAINMENT_BATCH_LOOPS,
  SKIP_ANIM_CONFIG,
  FIREWORK_V2_CONFIG,
  GLOBAL_OFFLINE_CONFIG
} from '../../config/entertainment.config.js'

// ============================================================
// 内部工具
// ============================================================

/**
 * 将地址统一转换为正整数。
 * @private
 * @param {*} v 地址值（数值 / 字符串 / BigInt）。
 * @returns {number} 合法地址，否则为 0。
 */
function toAddrNum(v) {
  if (v === null || v === undefined) return 0
  if (typeof v === 'bigint') return Number(v)
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * 安全写内存，失败不抛异常。
 * @private
 * @param {number} addr 地址。
 * @param {number|string} value 写入值。
 * @param {string} type 写入类型。
 * @returns {boolean} 是否成功。
 */
function safeWrite(addr, value, type) {
  const a = toAddrNum(addr)
  if (!a) return false
  try {
    h5gg.setValue('0x' + a.toString(16), value, type)
    return true
  } catch (e) {
    return false
  }
}

/**
 * 显示轻提示。
 * @private
 * @param {string} msg 文案。
 * @returns {void}
 */
function toast(msg) {
  try {
    uni.showToast({
      icon: 'none',
      title: String(msg),
      duration: ENTERTAINMENT_LOOP_CONFIG.toastDuration
    })
  } catch (e) {}
}

// ============================================================
// 通用循环控制器
// ============================================================

/**
 * 循环写入任务配置。
 * @typedef {Object} WriteLoopOptions
 * @property {string} [key] 指针链 key（走 getPtr）。
 * @property {Function} [addrFn] 自定义取址函数（优先于 key）。
 * @property {string} [setKey] 地址注册表 key（仅 addrFn 路径手动上报）。
 * @property {number|string} value 写入值。
 * @property {string} type 写入类型。
 * @property {number} [interval] 循环间隔（毫秒）。
 * @property {boolean} [reResolve] 地址失效后是否重新获取。
 * @property {Function} [onFail] 首次获取地址失败回调。
 */

/**
 * 创建通用循环写入控制器（递归 setTimeout，失败自动重试）。
 * @private
 * @param {WriteLoopOptions} opts 控制器配置。
 * @returns {{start: Function, stop: Function, isRunning: Function}} 控制器实例。
 */
function createWriteLoop(opts) {
  const {
    key,
    addrFn,
    setKey,
    value,
    type,
    interval = ENTERTAINMENT_LOOP_CONFIG.defaultIntervalMs,
    reResolve = true,
    onFail
  } = opts

  let timer = null
  let running = false
  let addr = 0
  let failCount = 0

  /**
   * 解析目标地址。
   * @returns {Promise<number>} 地址。
   */
  async function resolveAddr() {
    try {
      if (typeof addrFn === 'function') {
        return toAddrNum(await addrFn())
      }
      if (key) {
        return toAddrNum(await getPtr(key))
      }
    } catch (e) {}
    return 0
  }

  /**
   * 单轮执行。
   * @returns {Promise<void>} 无返回值。
   */
  async function tick() {
    if (!running) return

    if (!addr && reResolve) {
      addr = await resolveAddr()
      if (!addr) {
        failCount++
        if (failCount === 1 && typeof onFail === 'function') {
          onFail()
        }
        if (failCount > ENTERTAINMENT_LOOP_CONFIG.maxFailCount) {
          running = false
          return
        }
        timer = setTimeout(tick, Math.max(interval, ENTERTAINMENT_LOOP_CONFIG.failRetryMinMs))
        return
      }
      failCount = 0

      if (setKey && typeof addrFn === 'function') {
        setAddr(setKey, addr, { type })
      }
    }

    if (addr) {
      safeWrite(addr, value, type)
    }

    timer = setTimeout(tick, interval)
  }

  return {
    async start() {
      if (running) return
      running = true
      failCount = 0
      addr = 0
      await tick()
    },
    stop() {
      running = false
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      addr = 0
    },
    isRunning() {
      return running
    }
  }
}

// ============================================================
// 通用分片批写控制器
// ============================================================

/**
 * 分片批写任务配置。
 * @typedef {Object} BatchLoopOptions
 * @property {string} [key] 指针链 key。
 * @property {Function} [addrFn] 自定义取址函数。
 * @property {string} [setKey] 地址注册表 key。
 * @property {number|string} value 写入值。
 * @property {string} type 写入类型。
 * @property {number} total 项数。
 * @property {number} step 每项间隔字节。
 * @property {number} [slice] 每轮写入项数。
 * @property {number} [interval] 每轮间隔（毫秒）。
 * @property {Function} [onFail] 获取地址失败回调。
 */

/**
 * 创建分片批写控制器（每轮写入一片，写完一轮后循环）。
 * @private
 * @param {BatchLoopOptions} opts 控制器配置。
 * @returns {{start: Function, stop: Function, isRunning: Function}} 控制器实例。
 */
function createBatchLoop(opts) {
  const {
    key,
    addrFn,
    setKey,
    value,
    type,
    total,
    step,
    slice = 4,
    interval = 200,
    onFail
  } = opts

  let timer = null
  let running = false
  let addr = 0
  let index = 0
  let failCount = 0

  /**
   * 解析目标地址。
   * @returns {Promise<number>} 地址。
   */
  async function resolveAddr() {
    try {
      if (typeof addrFn === 'function') {
        return toAddrNum(await addrFn())
      }
      if (key) {
        return toAddrNum(await getPtr(key))
      }
    } catch (e) {}
    return 0
  }

  /**
   * 单轮执行。
   * @returns {Promise<void>} 无返回值。
   */
  async function tick() {
    if (!running) return

    if (!addr) {
      addr = await resolveAddr()
      if (!addr) {
        failCount++
        if (failCount === 1 && typeof onFail === 'function') onFail()
        if (failCount > ENTERTAINMENT_LOOP_CONFIG.maxFailCount) {
          running = false
          return
        }
        timer = setTimeout(tick, Math.max(interval, ENTERTAINMENT_LOOP_CONFIG.failRetryMinMs))
        return
      }
      failCount = 0
      index = 0

      if (setKey && typeof addrFn === 'function') {
        setAddr(setKey, addr, { type })
      }
    }

    const start = index
    const end = Math.min(start + slice, total)
    for (let i = start; i < end; i++) {
      safeWrite(addr + step * i, value, type)
    }
    index = (end >= total) ? 0 : end

    timer = setTimeout(tick, interval)
  }

  return {
    async start() {
      if (running) return
      running = true
      failCount = 0
      addr = 0
      index = 0
      await tick()
    },
    stop() {
      running = false
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      addr = 0
      index = 0
    },
    isRunning() {
      return running
    }
  }
}

/**
 * 根据配置创建循环写入实例。
 * @private
 * @param {Object} cfg 配置项。
 * @returns {{start: Function, stop: Function, isRunning: Function}} 控制器实例。
 */
function makeWriteLoop(cfg) {
  const options = {
    value: cfg.value,
    type: cfg.type,
    interval: cfg.interval,
    onFail: () => toast(cfg.failToast)
  }
  if (typeof cfg.moduleOffset === 'number') {
    options.addrFn = () => getModuleAddr(cfg.moduleOffset)
    options.setKey = cfg.setKey
  } else {
    options.key = cfg.key
  }
  return createWriteLoop(options)
}

/**
 * 根据配置创建分片批写实例。
 * @private
 * @param {Object} cfg 配置项。
 * @returns {{start: Function, stop: Function, isRunning: Function}} 控制器实例。
 */
function makeBatchLoop(cfg) {
  return createBatchLoop({
    key: cfg.key,
    value: cfg.value,
    type: cfg.type,
    total: cfg.total,
    step: cfg.step,
    slice: cfg.slice,
    interval: cfg.interval,
    onFail: () => toast(cfg.failToast)
  })
}

// ============================================================
// 各功能实例
// ============================================================
const _energy = makeWriteLoop(ENTERTAINMENT_WRITE_LOOPS.energyV2)
const _invisible = makeWriteLoop(ENTERTAINMENT_WRITE_LOOPS.invisible)
const _noWing = makeWriteLoop(ENTERTAINMENT_WRITE_LOOPS.noWingGuard)
const _krill = makeWriteLoop(ENTERTAINMENT_WRITE_LOOPS.krill)
const _antiReport = makeWriteLoop(ENTERTAINMENT_WRITE_LOOPS.antiReport)
const _friendTree = makeWriteLoop(ENTERTAINMENT_WRITE_LOOPS.friendTree)

/**
 * 无限能量循环（V2，写 F32=14）。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function energyLoopV2(checked) {
  if (checked) _energy.start()
  else _energy.stop()
}

/**
 * 停止无限能量循环（V2）。
 * @returns {void}
 */
export function stopEnergyLoopV2() {
  _energy.stop()
}

/**
 * 隐身循环（写 F32=0）。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function invisibleLoop(checked) {
  if (checked) _invisible.start()
  else _invisible.stop()
}

/**
 * 停止隐身循环。
 * @returns {void}
 */
export function stopInvisibleLoop() {
  _invisible.stop()
}

/**
 * 守护无翼循环（写 I32=0）。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function noWingGuardLoop(checked) {
  if (checked) _noWing.start()
  else _noWing.stop()
}

/**
 * 停止守护无翼循环。
 * @returns {void}
 */
export function stopNoWingGuardLoop() {
  _noWing.stop()
}

/**
 * 无视冥龙循环（写 I32=0）。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function ignoreKrillLoop(checked) {
  if (checked) _krill.start()
  else _krill.stop()
}

/**
 * 停止无视冥龙循环。
 * @returns {void}
 */
export function stopIgnoreKrillLoop() {
  _krill.stop()
}

/**
 * 防举报循环（写 I32=257）。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function antiReportLoop(checked) {
  if (checked) _antiReport.start()
  else _antiReport.stop()
}

/**
 * 停止防举报循环。
 * @returns {void}
 */
export function stopAntiReportLoop() {
  _antiReport.stop()
}

/**
 * 解锁好友树循环（写 I32=256）。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function friendTreeLoop(checked) {
  if (checked) _friendTree.start()
  else _friendTree.stop()
}

/**
 * 停止解锁好友树循环。
 * @returns {void}
 */
export function stopFriendTreeLoop() {
  _friendTree.stop()
}

const _ignite = makeBatchLoop(ENTERTAINMENT_BATCH_LOOPS.ignite)
const _wall = makeBatchLoop(ENTERTAINMENT_BATCH_LOOPS.wall)

/**
 * 燃烧弹分片循环。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function igniteLoop(checked) {
  if (checked) _ignite.start()
  else _ignite.stop()
}

/**
 * 停止燃烧弹循环。
 * @returns {void}
 */
export function stopIgniteLoop() {
  _ignite.stop()
}

/**
 * 去风墙分片循环。
 * @param {boolean} checked 是否开启。
 * @returns {void}
 */
export function wallLoop(checked) {
  if (checked) _wall.start()
  else _wall.stop()
}

/**
 * 停止去风墙循环。
 * @returns {void}
 */
export function stopWallLoop() {
  _wall.stop()
}

/**
 * 设置跳过动画（即时写入，不循环）。
 * @param {boolean} on 是否开启。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setSkipAnim(on) {
  const addr = toAddrNum(getModuleAddr(SKIP_ANIM_CONFIG.moduleOffset))
  if (!addr) {
    toast(SKIP_ANIM_CONFIG.failToast)
    return false
  }
  const value = on ? SKIP_ANIM_CONFIG.onValue : SKIP_ANIM_CONFIG.offValue
  setAddr(SKIP_ANIM_CONFIG.addrKey, addr, { type: SKIP_ANIM_CONFIG.type, value })
  return safeWrite(addr, value, SKIP_ANIM_CONFIG.type)
}

/**
 * 无限烟花（一次性写入三处）。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function fireworkV2() {
  const outfit = toAddrNum(await getPtr(FIREWORK_V2_CONFIG.outfitKey))
  const wxyha = toAddrNum(await getPtr(FIREWORK_V2_CONFIG.wxyhaKey))
  if (!outfit || !wxyha) {
    toast(FIREWORK_V2_CONFIG.failToast)
    return false
  }
  safeWrite(outfit + FIREWORK_V2_CONFIG.outfitOffset, FIREWORK_V2_CONFIG.outfitMagic, FIREWORK_V2_CONFIG.writeType)
  safeWrite(wxyha, FIREWORK_V2_CONFIG.wxyhaValue, FIREWORK_V2_CONFIG.writeType)
  safeWrite(wxyha + FIREWORK_V2_CONFIG.wxyhaOffset, FIREWORK_V2_CONFIG.wxyhaValue, FIREWORK_V2_CONFIG.writeType)
  toast(FIREWORK_V2_CONFIG.successToast)
  return true
}

/** @type {number} 全局离线地址缓存 */
let _offlineAddr = 0
/** @type {?ReturnType<typeof setTimeout>} 全局离线阶段定时器 */
let _offlineTimer = null
/** @type {boolean} 全局离线是否处于开启状态 */
let _offlineOn = false

/**
 * 全局离线（双阶段写入）。
 * @param {boolean} on 是否开启。
 * @returns {Promise<boolean>} 是否执行成功。
 */
export async function globalOffline(on) {
  if (_offlineTimer) {
    clearTimeout(_offlineTimer)
    _offlineTimer = null
  }
  _offlineOn = !!on

  if (!_offlineAddr) {
    _offlineAddr = toAddrNum(await getPtr(GLOBAL_OFFLINE_CONFIG.key))
  }
  if (!_offlineAddr) {
    toast(GLOBAL_OFFLINE_CONFIG.failToast)
    return false
  }

  if (on) {
    safeWrite(_offlineAddr, GLOBAL_OFFLINE_CONFIG.onMainValue, GLOBAL_OFFLINE_CONFIG.mainType)
    _offlineTimer = setTimeout(() => {
      if (!_offlineOn) return
      safeWrite(_offlineAddr + GLOBAL_OFFLINE_CONFIG.extraOffsetA, GLOBAL_OFFLINE_CONFIG.extraValue, GLOBAL_OFFLINE_CONFIG.extraType)
      safeWrite(_offlineAddr + GLOBAL_OFFLINE_CONFIG.extraOffsetB, GLOBAL_OFFLINE_CONFIG.onExtraBValue, GLOBAL_OFFLINE_CONFIG.extraType)
    }, GLOBAL_OFFLINE_CONFIG.delayMs)
  } else {
    safeWrite(_offlineAddr, GLOBAL_OFFLINE_CONFIG.offMainValue, GLOBAL_OFFLINE_CONFIG.offMainType)
    _offlineTimer = setTimeout(() => {
      safeWrite(_offlineAddr + GLOBAL_OFFLINE_CONFIG.extraOffsetA, GLOBAL_OFFLINE_CONFIG.extraValue, GLOBAL_OFFLINE_CONFIG.extraType)
      safeWrite(_offlineAddr + GLOBAL_OFFLINE_CONFIG.extraOffsetB, GLOBAL_OFFLINE_CONFIG.offExtraBValue, GLOBAL_OFFLINE_CONFIG.extraType)
    }, GLOBAL_OFFLINE_CONFIG.delayMs)
  }
  return true
}

/**
 * 停止全局离线并清除阶段定时器。
 * @returns {void}
 */
export function stopGlobalOffline() {
  if (_offlineTimer) {
    clearTimeout(_offlineTimer)
    _offlineTimer = null
  }
  _offlineOn = false
}

/**
 * 停止全部娱乐功能（页面卸载时统一调用）。
 * @returns {void}
 */
export function stopAllEntertainment() {
  _energy.stop()
  _invisible.stop()
  _noWing.stop()
  _krill.stop()
  _antiReport.stop()
  _friendTree.stop()
  _ignite.stop()
  _wall.stop()
  stopGlobalOffline()
}
