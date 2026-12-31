/**
 * @file 任意门写字节切图跑图。
 * @description
 * 自动回遇境并开启自燃、炸花，按传入地点列表依次传送、等待加载并吸火。
 */

import { goMapAnyDoor, initAnyDoor } from '../memory/warp.js'
import { burnLoop, bloomLoop, stopBurnLoop, stopBloomLoop, xihuoOnce } from '../memory/burnBloom.js'
import { AUTO_RUN_MAP_CONFIG as CFG } from '../../config/inPlace.config.js'

/** @type {boolean} 是否正在跑图 */
let _running = false
/** @type {boolean} 是否请求停止 */
let _stopRequested = false
/** @type {?ReturnType<typeof setTimeout>} 当前等待定时器 */
let _timer = null

/**
 * 是否正在执行切图跑图。
 * @returns {boolean} 运行状态。
 */
export function isAutoRunRunning() {
  return _running
}

/**
 * 请求停止切图跑图并清理辅助循环。
 * @returns {void}
 */
export function stopAutoRunMap() {
  _stopRequested = true
  if (_timer) {
    clearTimeout(_timer)
    _timer = null
  }
  stopBurnLoop()
  stopBloomLoop()
  _running = false
}

/**
 * 可被停止请求提前中断的等待。
 * @private
 * @param {number} ms 等待毫秒数。
 * @returns {Promise<void>} 等待完成。
 */
function safeDelay(ms) {
  return new Promise(resolve => {
    _timer = setTimeout(() => {
      _timer = null
      resolve()
    }, ms)
  })
}

/**
 * 开始切图跑图。
 * @param {Array<{warpId: string, name: string}>} spots 跑图地点列表。
 * @param {(step: number, total: number, spot: {name: string}) => void} [onProgress] 进度回调。
 * @returns {Promise<{success: boolean, reason: string, message?: string}>} 执行结果。
 */
export async function startAutoRunMap(spots, onProgress) {
  if (_running) return { success: false, reason: 'already-running' }
  if (!Array.isArray(spots) || spots.length === 0) return { success: false, reason: 'no-spots' }

  _running = true
  _stopRequested = false

  try {
    // 1. 传回遇境（使用任意门）
    if (onProgress) onProgress(0, spots.length, { name: '返回遇境' })
    uni.showToast({ icon: 'none', title: CFG.toastReturnHome })

    const ok = await initAnyDoor()
    if (!ok) throw new Error('任意门初始化失败')

    const warpR = await goMapAnyDoor(CFG.returnHomeCode)
    if (!warpR.success) throw new Error('返回遇境失败')

    await safeDelay(CFG.returnHomeDelayMs)
    if (_stopRequested) throw new Error('cancelled')

    // 2. 开启辅助功能
    uni.showToast({ icon: 'none', title: CFG.toastAssist })
    burnLoop(true)
    bloomLoop(true)
    await safeDelay(CFG.assistDelayMs)

    // 3. 依次传送并吸火
    for (let i = 0; i < spots.length; i++) {
      if (_stopRequested) throw new Error('cancelled')

      const spot = spots[i]
      if (onProgress) onProgress(i + 1, spots.length, spot)

      uni.showToast({ icon: 'none', title: `${CFG.toastWarpPrefix}${spot.name}` })

      const warpRes = await goMapAnyDoor(spot.warpId)
      if (_stopRequested) throw new Error('cancelled')

      if (!warpRes.success) {
        console.warn(`${CFG.logPrefix} 传送 ${spot.name} 失败:`, warpRes.reason)
        await safeDelay(CFG.failDelayMs)
        continue
      }

      await safeDelay(CFG.mapLoadDelayMs)
      if (_stopRequested) throw new Error('cancelled')

      uni.showToast({ icon: 'none', title: `${CFG.toastXihuoPrefix}${spot.name}` })
      const xihuoOk = await xihuoOnce()
      if (!xihuoOk) {
        console.log(`${CFG.logPrefix} ${spot.name} 没有找到可吸的烛火`)
        uni.showToast({ icon: 'none', title: `${spot.name}${CFG.toastXihuoNoneSuffix}` })
      }
      await safeDelay(CFG.xihuoDelayMs)
    }

    if (onProgress) onProgress(spots.length, spots.length, { name: '跑图完成' })
    return { success: true, reason: 'done' }
  } catch (e) {
    if (e.message === 'cancelled') {
      return { success: false, reason: 'cancelled' }
    }
    console.error(CFG.logPrefix + ' 异常:', e)
    return { success: false, reason: 'error', message: e.message }
  } finally {
    stopBurnLoop()
    stopBloomLoop()
    _running = false
    _stopRequested = false
  }
}
