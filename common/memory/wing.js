/**
 * @file 光翼 / 无翼 / 人物发光 / 炸翼 / 大跳。
 * @description
 * 所有扫描特征、地址偏移、写入值与循环间隔来自 `config/wing.config.js`。
 */

import { getPtr, writeSafe } from '../core/h5gg.js'
import { setAddr } from '../core/addressRegistry.js'
import { getEnergyAddr } from './energy.js'
import {
  WING_SCAN_CONFIG,
  WING_COUNT_CONFIG,
  WY_CONFIG,
  FLY_CONFIG,
  GOLD_F32_CONFIG,
  PLAYER_GLOW_CONFIG,
  WING_BURST_CONFIG,
  BIG_JUMP_CONFIG,
  WING_TEXT
} from '../../config/wing.config.js'

/**
 * 设置光翼数量。
 * @param {number} value 光翼数量（I32）。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setWingCount(value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false
  const addr = await getPtr(WING_COUNT_CONFIG.pointerKey)
  if (!addr || addr <= 0) return false
  setAddr(WING_COUNT_CONFIG.addrKey, addr, { type: WING_COUNT_CONFIG.writeType })
  return writeSafe(addr, v, WING_COUNT_CONFIG.writeType)
}

/**
 * 切换变成无翼状态。
 * @param {boolean} value 是否开启无翼。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setWY(value) {
  const addr = await getEnergyAddr()
  if (!addr || addr <= 0) return false
  const wyAddr = addr + WY_CONFIG.energyOffset
  setAddr(WY_CONFIG.addrKey, wyAddr, { type: WY_CONFIG.writeType })
  return writeSafe(wyAddr, value ? WY_CONFIG.onValue : WY_CONFIG.offValue, WY_CONFIG.writeType)
}

// ================= 一飞冲天 =================
/** @type {number} 一飞冲天地址缓存 */
let flyAddr = 0
/** @type {?number} 原始值备份 */
let flyBackup = null

/**
 * 设置一飞冲天状态。
 * @param {boolean} value 是否开启。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setFly(value) {
  if (flyAddr > 0) {
    try {
      const cur = Number(h5gg.getValue('0x' + flyAddr.toString(16), FLY_CONFIG.readType))
      if (Number.isFinite(cur)) {
        return writeSafe(flyAddr, value ? FLY_CONFIG.onValue : (flyBackup !== null ? flyBackup : FLY_CONFIG.backupFallback), FLY_CONFIG.readType)
      }
    } catch (e) {}
    flyAddr = 0
    flyBackup = null
  }

  try {
    h5gg.clearResults()
    h5gg.searchNumber(FLY_CONFIG.featureI32, FLY_CONFIG.searchType, WING_SCAN_CONFIG.scanLo, WING_SCAN_CONFIG.scanHi)
    if (h5gg.getResultsCount() === 0) return false
    h5gg.searchNearby(FLY_CONFIG.nearbyF32, FLY_CONFIG.floatType, WING_SCAN_CONFIG.nearRange)
    if (h5gg.getResultsCount() === 0) return false
    h5gg.searchNumber(FLY_CONFIG.secondF32, FLY_CONFIG.floatType, WING_SCAN_CONFIG.scanLo, WING_SCAN_CONFIG.scanHi)
    const cnt = h5gg.getResultsCount()
    if (cnt === 0) return false
    const results = h5gg.getResults(cnt)

    let found = 0
    for (let i = 0; i < cnt; i++) {
      const addr = Number(results[i].address)
      if (!addr || addr <= 0) continue
      const checkAddr = addr - FLY_CONFIG.checkOffset
      if (checkAddr <= 0) continue
      const check = Number(h5gg.getValue('0x' + checkAddr.toString(16), FLY_CONFIG.readType))
      if (Math.abs(check - FLY_CONFIG.expectedValue) < FLY_CONFIG.expectedEpsilon) {
        found = addr
        break
      }
    }
    if (!found) return false

    flyAddr = found
    try {
      flyBackup = Number(h5gg.getValue('0x' + flyAddr.toString(16), FLY_CONFIG.readType))
      if (!Number.isFinite(flyBackup)) flyBackup = FLY_CONFIG.backupFallback
    } catch (e) {
      flyBackup = FLY_CONFIG.backupFallback
    }

    setAddr(FLY_CONFIG.addrKey, flyAddr, { type: FLY_CONFIG.readType })
    return writeSafe(flyAddr, value ? FLY_CONFIG.onValue : flyBackup, FLY_CONFIG.readType)
  } catch (e) {
    return false
  } finally {
    try { h5gg.clearResults() } catch (e2) {}
  }
}

/**
 * 清除一飞冲天地址缓存。
 * @returns {void}
 */
export function clearFlyAddr() {
  flyAddr = 0
  flyBackup = null
}

/**
 * 设置人物高度（F32）。
 * @param {number|string} value 高度值。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setGoldF32(value) {
  const v = parseFloat(value)
  if (!Number.isFinite(v)) return false
  const addr = await getPtr(GOLD_F32_CONFIG.pointerKey)
  if (!addr || addr <= 0) return false
  return writeSafe(addr, v, GOLD_F32_CONFIG.writeType)
}

/**
 * 设置人物发光强度。
 * @param {number} [value=1.0] 发光值。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setPlayerGlow(value = PLAYER_GLOW_CONFIG.defaultValue) {
  const v = parseFloat(value)
  if (!Number.isFinite(v)) return false
  const energyAddr = await getEnergyAddr()
  if (!energyAddr || energyAddr <= 0) return false
  const glowAddr = energyAddr + PLAYER_GLOW_CONFIG.energyOffset
  if (!glowAddr || glowAddr <= 0) return false
  setAddr(PLAYER_GLOW_CONFIG.addrKey, glowAddr, { type: PLAYER_GLOW_CONFIG.writeType })
  return writeSafe(glowAddr, v, PLAYER_GLOW_CONFIG.writeType)
}

// ================= 高危炸翼 =================
/** @type {?number} 炸翼写入地址缓存 */
let wingBurstAddr = null

/**
 * 校验炸翼地址缓存是否仍然有效（锚点值不变）。
 * @private
 * @returns {boolean} 是否有效。
 */
function validateWingBurstAddr() {
  if (!wingBurstAddr || wingBurstAddr <= 0) return false
  try {
    const anchorAddr = wingBurstAddr - WING_BURST_CONFIG.targetOffset
    const v = Number(h5gg.getValue('0x' + anchorAddr.toString(16), WING_BURST_CONFIG.readType))
    return v === WING_BURST_CONFIG.anchorValue
  } catch (e) {
    return false
  }
}

/**
 * 在能量地址后的固定区间内扫描锚点，定位炸翼写入地址。
 * @private
 * @param {number} energyAddr 能量地址。
 * @returns {number} 炸翼地址，失败返回 0。
 */
function scanWingBurstAddr(energyAddr) {
  if (!energyAddr || energyAddr <= 0) return 0
  for (let offset = WING_BURST_CONFIG.scanStart;
    offset <= WING_BURST_CONFIG.scanEnd;
    offset += WING_BURST_CONFIG.scanStep) {
    const addr = energyAddr + offset
    try {
      const v = Number(h5gg.getValue('0x' + addr.toString(16), WING_BURST_CONFIG.readType))
      if (v === WING_BURST_CONFIG.anchorValue) {
        return addr + WING_BURST_CONFIG.targetOffset
      }
    } catch (e) {
      continue
    }
  }
  return 0
}

/**
 * 写入高危炸翼数值。
 * @param {number} value I32 写入值。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setWingBurst(value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false

  if (wingBurstAddr && validateWingBurstAddr()) {
    return writeSafe(wingBurstAddr, v, WING_BURST_CONFIG.writeType)
  }

  wingBurstAddr = null
  const energyAddr = await getEnergyAddr()
  if (!energyAddr || energyAddr <= 0) {
    console.warn(WING_TEXT.wingBurstEnergyInvalid)
    return false
  }

  const found = scanWingBurstAddr(energyAddr)
  if (!found) {
    console.warn(
      WING_TEXT.wingBurstNotFoundBefore + WING_BURST_CONFIG.scanStart +
      WING_TEXT.wingBurstNotFoundMiddle + WING_BURST_CONFIG.scanEnd +
      WING_TEXT.wingBurstNotFoundAfter + WING_BURST_CONFIG.anchorValue
    )
    return false
  }

  wingBurstAddr = found
  setAddr(WING_BURST_CONFIG.addrKey, wingBurstAddr, { type: WING_BURST_CONFIG.writeType })
  console.log(
    WING_TEXT.wingBurstFound + wingBurstAddr.toString(16) +
    WING_TEXT.wingBurstFoundAnchor +
    (wingBurstAddr - WING_BURST_CONFIG.targetOffset).toString(16) +
    WING_TEXT.wingBurstFoundEnd
  )

  return writeSafe(wingBurstAddr, v, WING_BURST_CONFIG.writeType)
}

/**
 * 清除炸翼地址缓存。
 * @returns {void}
 */
export function clearWingBurstAddr() {
  wingBurstAddr = null
}

// ================= 大跳 =================
/** @type {?number} 大跳地址缓存 */
let bigJumpAddr = null
/** @type {number} 大跳锚点地址 */
let bigJumpAnchorAddr = 0
/** @type {?ReturnType<typeof setTimeout>} 大跳循环定时器 */
let bigJumpTimer = null
/** @type {number} 当前大跳写入值 */
let currentBigJump = 0
/** @type {?number} 原始值备份 */
let bigJumpBackup = null

/**
 * 校验大跳地址缓存是否有效。
 * @private
 * @returns {boolean} 是否有效。
 */
function validateBigJumpAddr() {
  if (!bigJumpAddr) return false
  try {
    const anchorAddr = bigJumpAddr + BIG_JUMP_CONFIG.anchorOffset
    const anchorVal = Number(h5gg.getValue('0x' + anchorAddr.toString(16), BIG_JUMP_CONFIG.readType))
    if (!Number.isFinite(anchorVal)) return false
    if (Math.abs(anchorVal - BIG_JUMP_CONFIG.anchorF32) > BIG_JUMP_CONFIG.floatEps) return false
    const cur = Number(h5gg.getValue('0x' + bigJumpAddr.toString(16), BIG_JUMP_CONFIG.readType))
    return Number.isFinite(cur)
  } catch (e) {
    return false
  }
}

/**
 * 设置大跳数值（首次会执行特征搜索并缓存地址）。
 * @param {number} value 大跳数值。
 * @returns {Promise<boolean>} 是否写入成功。
 */
export async function setBigJump(value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false

  if (bigJumpAddr && validateBigJumpAddr()) {
    return writeSafe(bigJumpAddr, v, BIG_JUMP_CONFIG.writeType)
  }

  bigJumpAddr = null
  bigJumpAnchorAddr = 0

  try {
    h5gg.clearResults()
    h5gg.searchNumber(BIG_JUMP_CONFIG.featureI32, BIG_JUMP_CONFIG.searchType, WING_SCAN_CONFIG.scanLo, WING_SCAN_CONFIG.scanHi)
    if (h5gg.getResultsCount() === 0) return false
    h5gg.searchNearby(BIG_JUMP_CONFIG.nearbyF32, BIG_JUMP_CONFIG.readType, WING_SCAN_CONFIG.nearRange)
    if (h5gg.getResultsCount() === 0) return false
    h5gg.searchNumber(BIG_JUMP_CONFIG.secondF32, BIG_JUMP_CONFIG.readType, WING_SCAN_CONFIG.scanLo, WING_SCAN_CONFIG.scanHi)
    const cnt = h5gg.getResultsCount()
    if (cnt === 0) return false

    const results = h5gg.getResults(cnt)
    let foundAddr = 0
    let foundAnchor = 0
    for (let i = 0; i < cnt; i++) {
      const addr = Number(results[i].address)
      if (!addr || addr <= 0) continue
      const candidateAddr = addr - BIG_JUMP_CONFIG.anchorOffset
      if (candidateAddr <= 0) continue
      const check = Number(h5gg.getValue('0x' + candidateAddr.toString(16), BIG_JUMP_CONFIG.readType))
      if (Math.abs(check - BIG_JUMP_CONFIG.candidateCheckValue) < BIG_JUMP_CONFIG.candidateCheckEps) {
        foundAddr = candidateAddr
        foundAnchor = addr
        break
      }
    }
    if (!foundAddr) {
      console.warn(WING_TEXT.bigJumpNotFound)
      return false
    }

    bigJumpAddr = foundAddr
    bigJumpAnchorAddr = foundAnchor
    try {
      bigJumpBackup = Number(h5gg.getValue('0x' + bigJumpAddr.toString(16), BIG_JUMP_CONFIG.readType))
      if (!Number.isFinite(bigJumpBackup)) bigJumpBackup = BIG_JUMP_CONFIG.backupFallback
    } catch (e) {
      bigJumpBackup = BIG_JUMP_CONFIG.backupFallback
    }

    setAddr(BIG_JUMP_CONFIG.addrKey, bigJumpAddr, { type: BIG_JUMP_CONFIG.readType })
    console.log(
      WING_TEXT.bigJumpFound + bigJumpAddr.toString(16) +
      WING_TEXT.bigJumpFoundAnchor + bigJumpAnchorAddr.toString(16) +
      WING_TEXT.bigJumpFoundSuffix
    )

    return writeSafe(bigJumpAddr, v, BIG_JUMP_CONFIG.writeType)
  } catch (e) {
    return false
  } finally {
    try { h5gg.clearResults() } catch (e2) {}
  }
}

/**
 * 大跳循环写入。
 * @param {boolean} enabled 是否开启。
 * @param {number} [value] 大跳数值。
 * @returns {Promise<void>} 无返回值。
 */
export async function bigJumpLoop(enabled, value) {
  if (bigJumpTimer) {
    clearTimeout(bigJumpTimer)
    bigJumpTimer = null
  }
  if (!enabled) return

  const v = Number(value)
  if (Number.isFinite(v)) currentBigJump = v

  if (bigJumpAddr && !validateBigJumpAddr()) {
    bigJumpAddr = null
    bigJumpAnchorAddr = 0
  }

  if (!bigJumpAddr) {
    bigJumpAddr = await getPtr(BIG_JUMP_CONFIG.pointerKey)
    if (bigJumpAddr) setAddr(BIG_JUMP_CONFIG.addrKey, bigJumpAddr, { type: BIG_JUMP_CONFIG.readType })
  }
  if (!bigJumpAddr) return

  writeSafe(bigJumpAddr, currentBigJump, BIG_JUMP_CONFIG.writeType)
  bigJumpTimer = setTimeout(() => bigJumpLoop(true, currentBigJump), BIG_JUMP_CONFIG.loopIntervalMs)
}

/**
 * 停止大跳循环。
 * @returns {void}
 */
export function stopBigJumpLoop() {
  if (bigJumpTimer) {
    clearTimeout(bigJumpTimer)
    bigJumpTimer = null
  }
  currentBigJump = 0
}

/**
 * 清除大跳地址缓存。
 * @returns {void}
 */
export function clearBigJumpAddr() {
  bigJumpAddr = null
  bigJumpAnchorAddr = 0
  bigJumpBackup = null
}

/**
 * 获取大跳缓存状态（供调试查看）。
 * @returns {{hasCache: boolean, addr: number|null, addrHex: string|null, anchorAddr: number, anchorAddrHex: string|null, valid: boolean, currentValue: number|null, anchorValue: number|null}} 状态信息。
 */
export function getBigJumpCacheStatus() {
  return {
    hasCache: !!bigJumpAddr,
    addr: bigJumpAddr,
    addrHex: bigJumpAddr ? '0x' + bigJumpAddr.toString(16) : null,
    anchorAddr: bigJumpAnchorAddr,
    anchorAddrHex: bigJumpAnchorAddr ? '0x' + bigJumpAnchorAddr.toString(16) : null,
    valid: validateBigJumpAddr(),
    currentValue: bigJumpAddr
      ? Number(h5gg.getValue('0x' + bigJumpAddr.toString(16), BIG_JUMP_CONFIG.readType))
      : null,
    anchorValue: bigJumpAddr
      ? Number(h5gg.getValue('0x' + (bigJumpAddr + BIG_JUMP_CONFIG.anchorOffset).toString(16), BIG_JUMP_CONFIG.readType))
      : null
  }
}

/**
 * 清理光翼模块的全部地址缓存（供统一缓存清理入口调用）。
 * @returns {void}
 */
export function clearWingCaches() {
  wingBurstAddr = null
  bigJumpAddr = null
  bigJumpAnchorAddr = 0
  bigJumpBackup = null
  flyAddr = 0
  flyBackup = null
}
