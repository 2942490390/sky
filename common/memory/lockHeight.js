/**
 * @file 锁定高度模块。
 * @description 复用 rwdz 指针链定位高度地址并定时写入固定值。参数来自 `config/lockHeight.config.js`。
 */

import { setAddr } from '../core/addressRegistry.js'
import { getPtr } from '../core/h5gg.js'
import { LOCK_HEIGHT_CONFIG as CFG } from '../../config/lockHeight.config.js'

/** @type {?ReturnType<typeof setInterval>} 锁定定时器 */
let lockTimer = null
/** @type {?number} 高度地址缓存 */
let lockAddr = null
/** @type {number} 当前锁定值 */
let lockValue = 0
/** @type {boolean} 是否正在锁定 */
let lockEnabled = false

/**
 * 获取并缓存高度地址。
 * @private
 * @returns {Promise<number|null>} 高度地址。
 */
async function getHeightAddr() {
  if (lockAddr && lockAddr > 0) return lockAddr
  const addr = await getPtr(CFG.pointerKey)
  if (!addr || addr <= 0) return null
  lockAddr = addr + CFG.offset
  setAddr(CFG.addrKey, lockAddr, { type: CFG.type, note: CFG.addrNote })
  return lockAddr
}

/**
 * 启动锁定高度。
 * @param {number} value 要锁定的高度。
 * @returns {Promise<boolean>} 是否启动成功。
 */
export async function startLockHeight(value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false

  const addr = await getHeightAddr()
  if (!addr || addr <= 0) return false

  lockValue = v
  lockEnabled = true

  if (lockTimer) {
    clearInterval(lockTimer)
    lockTimer = null
  }

  lockTimer = setInterval(() => {
    if (!lockEnabled) return
    try {
      h5gg.setValue('0x' + addr.toString(16), lockValue, CFG.type)
    } catch (e) {
      stopLockHeight()
    }
  }, CFG.intervalMs)

  return true
}

/**
 * 停止锁定高度。
 * @returns {void}
 */
export function stopLockHeight() {
  lockEnabled = false
  if (lockTimer) {
    clearInterval(lockTimer)
    lockTimer = null
  }
}

/**
 * 是否正在锁定高度。
 * @returns {boolean} 运行状态。
 */
export function isLockHeightRunning() {
  return lockEnabled
}

/**
 * 获取当前锁定值。
 * @returns {number} 锁定值。
 */
export function getLockHeightValue() {
  return lockValue
}

/**
 * 清除高度地址缓存（切换进程后调用）。
 * @returns {void}
 */
export function clearLockHeightAddr() {
  lockAddr = null
}
