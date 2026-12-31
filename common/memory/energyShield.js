/**
 * @file 能量盾核心逻辑（支持多人 × 三类独立开关）。
 * @description
 * 搜索能量盾基准地址，按玩家步长计算能量盾、它人炸、自身炸地址，
 * 并为每个开关维护独立定时器。参数来自 `config/energyShield.config.js`。
 */

import { writeSafe } from '../core/h5gg.js'
import { setAddr } from '../core/addressRegistry.js'
import { ENERGY_SHIELD_CONFIG as CFG } from '../../config/energyShield.config.js'

// ================= 模块状态 =================
/** @type {?number} 基准地址 */
let nldBaseAddr = null
/** @type {?Array<number>} 能量盾地址列表 */
let nldAddrList = null
/** @type {?Array<number>} 它人炸地址列表 */
let nldOtherList = null
/** @type {?Array<number>} 自身炸地址列表 */
let nldSelfList = null

/** @type {Array<*>} 每名玩家的能量盾定时器 */
let nldTimers = new Array(CFG.playerCount).fill(null)
/** @type {Array<*>} 每名玩家的它人炸定时器 */
let nldOtherTimers = new Array(CFG.playerCount).fill(null)
/** @type {Array<*>} 每名玩家的自身炸定时器 */
let nldSelfTimers = new Array(CFG.playerCount).fill(null)

/** @type {Array<boolean>} 每名玩家的能量盾开关状态 */
let nldState = new Array(CFG.playerCount).fill(false)
/** @type {Array<boolean>} 每名玩家的它人炸开关状态 */
let nldOtherState = new Array(CFG.playerCount).fill(false)
/** @type {Array<boolean>} 每名玩家的自身炸开关状态 */
let nldSelfState = new Array(CFG.playerCount).fill(false)

/**
 * 初始化能量盾地址（搜索特征值并计算 8 人地址）。
 * @returns {boolean} 是否初始化成功。
 */
export function initEnergyShield() {
  try {
    stopAllEnergyShield()
    nldBaseAddr = null
    nldAddrList = null
    nldOtherList = null
    nldSelfList = null

    if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
      return false
    }

    h5gg.clearResults()
    h5gg.searchNumber(CFG.featureValue, CFG.featureType, CFG.searchFrom, CFG.searchTo)

    const cnt = h5gg.getResultsCount()
    if (!cnt) {
      h5gg.clearResults()
      return false
    }

    const baseAddr = Number(h5gg.getResults(1)[0].address)
    h5gg.clearResults()

    if (!baseAddr || !Number.isFinite(baseAddr)) return false

    nldBaseAddr = baseAddr
    nldAddrList = new Array(CFG.playerCount)
    nldOtherList = new Array(CFG.playerCount)
    nldSelfList = new Array(CFG.playerCount)

    let cAddr = baseAddr
    for (let i = 0; i < CFG.playerCount; i++) {
      if (i > 0) cAddr += CFG.playerStep
      nldAddrList[i] = cAddr - CFG.offsetMain
      nldOtherList[i] = cAddr - CFG.offsetOther
    }

    let selfAddr = baseAddr - CFG.offsetSelf
    for (let i = 0; i < CFG.playerCount; i++) {
      if (i > 0) selfAddr += CFG.playerStep
      nldSelfList[i] = selfAddr
    }

    setAddr(CFG.baseAddrKey, nldBaseAddr, { type: CFG.addrType })
    for (let i = 0; i < CFG.playerCount; i++) {
      setAddr('nldMain' + i, nldAddrList[i], { type: CFG.writeType })
      setAddr('nldOther' + i, nldOtherList[i], { type: CFG.writeType })
      setAddr('nldSelf' + i, nldSelfList[i], { type: CFG.writeType })
    }
    return true
  } catch (e) {
    return false
  }
}

/**
 * 是否已初始化完成。
 * @returns {boolean} 初始化状态。
 */
export function isInitialized() {
  return !!(nldAddrList && nldOtherList && nldSelfList)
}

/**
 * 控制某一类某一玩家的开关。
 * @param {'main'|'other'|'self'} type 开关类型。
 * @param {number} playerIndex 玩家索引 0~7。
 * @param {boolean} enabled 是否开启。
 * @returns {boolean} 操作是否成功。
 */
export function setEnergyShield(type, playerIndex, enabled) {
  if (playerIndex < 0 || playerIndex >= CFG.playerCount) return false

  if (!isInitialized()) {
    if (!initEnergyShield()) return false
  }

  const map = {
    main: { list: nldAddrList, timers: nldTimers, state: nldState, interval: CFG.intervalMain },
    other: { list: nldOtherList, timers: nldOtherTimers, state: nldOtherState, interval: CFG.intervalOther },
    self: { list: nldSelfList, timers: nldSelfTimers, state: nldSelfState, interval: CFG.intervalSelf }
  }
  const cfg = map[type]
  if (!cfg) return false

  const addr = cfg.list[playerIndex]
  if (!addr || addr <= 0) return false

  if (cfg.timers[playerIndex]) {
    clearInterval(cfg.timers[playerIndex])
    cfg.timers[playerIndex] = null
  }

  if (enabled) {
    cfg.state[playerIndex] = true
    cfg.timers[playerIndex] = setInterval(() => {
      try {
        writeSafe(addr, CFG.writeValue, CFG.writeType)
      } catch (e) {
        clearInterval(cfg.timers[playerIndex])
        cfg.timers[playerIndex] = null
        cfg.state[playerIndex] = false
      }
    }, cfg.interval)
  } else {
    cfg.state[playerIndex] = false
  }

  return true
}

/**
 * 批量设置某一类能量盾开关。
 * @param {'main'|'other'|'self'} type 开关类型。
 * @param {boolean} enabled 是否开启。
 * @returns {void}
 */
export function setAllEnergyShield(type, enabled) {
  for (let i = 0; i < CFG.playerCount; i++) {
    setEnergyShield(type, i, enabled)
  }
}

/**
 * 停止所有能量盾定时器并重置开关状态（保留地址缓存）。
 * @returns {void}
 */
export function stopAllEnergyShield() {
  const allTimers = [nldTimers, nldOtherTimers, nldSelfTimers]
  for (const arr of allTimers) {
    for (let i = 0; i < arr.length; i++) {
      if (arr[i]) {
        clearInterval(arr[i])
        arr[i] = null
      }
    }
  }
  nldState.fill(false)
  nldOtherState.fill(false)
  nldSelfState.fill(false)
}

/**
 * 查询单名玩家某一类开关状态。
 * @param {'main'|'other'|'self'} type 开关类型。
 * @param {number} playerIndex 玩家索引。
 * @returns {boolean} 是否开启。
 */
export function getState(type, playerIndex) {
  if (playerIndex < 0 || playerIndex >= CFG.playerCount) return false
  if (type === 'main') return nldState[playerIndex]
  if (type === 'other') return nldOtherState[playerIndex]
  if (type === 'self') return nldSelfState[playerIndex]
  return false
}

/**
 * 获取全部开关状态快照。
 * @returns {{main: Array<boolean>, other: Array<boolean>, self: Array<boolean>}} 状态快照。
 */
export function getAllStates() {
  return {
    main: nldState.slice(),
    other: nldOtherState.slice(),
    self: nldSelfState.slice()
  }
}

/**
 * 获取能量盾基准地址。
 * @returns {number|null} 基准地址。
 */
export function getBaseAddr() {
  return nldBaseAddr
}

/**
 * 获取能量盾地址列表（长度 8，可能含 null）。
 * @returns {Array<number|null>} 地址列表。
 */
export function getMainAddrList() {
  return nldAddrList ? nldAddrList.slice() : new Array(CFG.playerCount).fill(null)
}

/**
 * 获取它人炸地址列表（长度 8）。
 * @returns {Array<number|null>} 地址列表。
 */
export function getOtherAddrList() {
  return nldOtherList ? nldOtherList.slice() : new Array(CFG.playerCount).fill(null)
}

/**
 * 获取自身炸地址列表（长度 8）。
 * @returns {Array<number|null>} 地址列表。
 */
export function getSelfAddrList() {
  return nldSelfList ? nldSelfList.slice() : new Array(CFG.playerCount).fill(null)
}

/**
 * 格式化地址为 `0x...`，无效时返回 `-`。
 * @param {number|string|null|undefined} addr 地址。
 * @returns {string} 格式化结果。
 */
export function fmtAddr(addr) {
  if (addr === null || addr === undefined) return '-'
  const n = Number(addr)
  if (!Number.isFinite(n) || n <= 0) return '-'
  try {
    return '0x' + n.toString(16)
  } catch (e) {
    return '-'
  }
}

/**
 * 重置能量盾模块（停止全部定时器并清空地址缓存）。
 * @returns {void}
 */
export function resetEnergyShield() {
  stopAllEnergyShield()
  nldBaseAddr = null
  nldAddrList = null
  nldOtherList = null
  nldSelfList = null
}
