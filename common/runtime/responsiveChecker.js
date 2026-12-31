/**
 * @file 页面响应检测（心跳 + 点击帧率 + 强制刷新），用于卡死自动恢复。
 * @description 参数来自 `config/runtime.config.js`。
 */

import { RESPONSIVE_CONFIG as CFG } from '../../config/runtime.config.js'

/** @type {number} 最近一次心跳时间 */
let lastHeartbeat = Date.now()
/** @type {number} 连续心跳偏差次数 */
let consecutiveDrifts = 0
/** @type {?Function} 无响应回调 */
let onUnresponsive = null
/** @type {boolean} 是否暂停检测 */
let paused = false
/** @type {?ReturnType<typeof setInterval>} 心跳定时器 */
let heartbeatTimer = null
/** @type {number} 上次强制刷新时间 */
let lastReloadTime = 0

/**
 * 点击事件检测：确认点击后下一帧是否正常触发。
 * @private
 * @param {Event} event 点击事件。
 * @returns {void}
 */
function onDocumentClick(event) {
  if (paused) return

  const clickTime = performance.now()
  let frameFired = false

  try {
    requestAnimationFrame(function () {
      frameFired = true
      const delay = performance.now() - clickTime
      if (delay > CFG.clickFrameWarnMs) {
        console.warn('[responsive] 点击到下一帧耗时', delay, 'ms')
      }
    })

    setTimeout(function () {
      requestAnimationFrame(function () {
        frameFired = true
      })
    }, 0)
  } catch (e) {
    console.warn('[responsive] requestAnimationFrame异常:', e)
  }

  setTimeout(() => {
    if (!frameFired && !paused) {
      console.warn('[responsive] 点击后 1000ms rAF 未触发')
      if (onUnresponsive) onUnresponsive('click', CFG.clickFrameTimeoutMs)
    }
  }, CFG.clickFrameTimeoutMs)
}

/**
 * 启动页面响应检测。
 * @param {(type: string, detail: number) => void} callback 无响应回调。
 * @returns {void}
 */
export function startResponsiveCheck(callback) {
  onUnresponsive = callback
  lastHeartbeat = Date.now()
  consecutiveDrifts = 0
  paused = false

  heartbeatTimer = setInterval(() => {
    if (paused) {
      lastHeartbeat = Date.now()
      return
    }

    const now = Date.now()
    const drift = now - lastHeartbeat - CFG.heartbeatIntervalMs
    lastHeartbeat = now

    if (drift > CFG.driftThresholdMs) {
      consecutiveDrifts++
      console.warn('[responsive] 偏差', drift, 'ms，连续', consecutiveDrifts, '次')

      if (consecutiveDrifts >= CFG.consecutiveDrifts) {
        consecutiveDrifts = 0
        if (onUnresponsive) onUnresponsive('heartbeat', drift)
      }
    } else {
      consecutiveDrifts = 0
    }
  }, CFG.heartbeatIntervalMs)

  document.addEventListener('click', onDocumentClick, true)
  document.addEventListener('click', onDocumentClick, false)
  document.addEventListener('touchstart', onDocumentClick, true)
}

/**
 * 暂停响应检测。
 * @returns {void}
 */
export function pauseResponsiveCheck() {
  paused = true
}

/**
 * 恢复响应检测并重置心跳。
 * @returns {void}
 */
export function resumeResponsiveCheck() {
  paused = false
  lastHeartbeat = Date.now()
  consecutiveDrifts = 0
}

/**
 * 停止响应检测并移除事件监听。
 * @returns {void}
 */
export function stopResponsiveCheck() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
  document.removeEventListener('click', onDocumentClick, true)
  document.removeEventListener('click', onDocumentClick, false)
  document.removeEventListener('touchstart', onDocumentClick, true)
  onUnresponsive = null
}

/**
 * 强制刷新页面（带冷却时间）。
 * @returns {void}
 */
export function forceReloadPage() {
  const now = Date.now()
  if (now - lastReloadTime < CFG.reloadCooldownMs) {
    console.warn('[responsive] 刷新冷却中，跳过')
    return
  }
  lastReloadTime = now

  console.warn('[responsive] 执行强制刷新')

  if (typeof uni !== 'undefined' && typeof uni.reLaunch === 'function') {
    try {
      uni.reLaunch({ url: CFG.reloadUrl })
      return
    } catch (e) {
      console.warn('[responsive] uni.reLaunch 失败，回退到 window.replace')
    }
  }

  if (typeof window !== 'undefined' && window.location) {
    try {
      const url = window.location.href.split('?')[0]
      window.location.replace(url + '?t=' + Date.now())
    } catch (e) {
      console.error('[responsive] window.replace 失败:', e)
    }
  }
}
