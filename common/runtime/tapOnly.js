/**
 * @file 只允许单击模块。
 * @description 将触摸手势转换为受控 click，拦截滑动与长按产生的点击；特定输入元素可放行。
 */

import { TAP_ONLY_CONFIG as CFG } from '../../config/runtime.config.js'

/**
 * 安装只允许单击的触摸处理。
 * @param {Object} [options={}] 选项。
 * @param {number} [options.moveThreshold=10] 判定为滑动的位移阈值（像素）。
 * @param {number} [options.maxDuration=500] 判定为长按的时长阈值（毫秒）。
 * @param {string} [options.allowSelector] 放行的元素选择器。
 * @returns {() => void} 卸载函数。
 */
export function installTapOnly(options = {}) {
  if (typeof document === 'undefined') return () => {}
  if (typeof globalThis.setWindowTouch === 'function') {
    setWindowTouch(true)
  }

  const moveThreshold = options.moveThreshold ?? CFG.moveThreshold
  const maxDuration = options.maxDuration ?? CFG.maxDuration
  const allowSelector = options.allowSelector || CFG.allowSelector

  /**
   * 判断目标是否允许原生触摸行为。
   * @param {Element} el 目标元素。
   * @returns {boolean} 是否放行。
   */
  const isAllowed = (el) => {
    if (!el || typeof el.closest !== 'function') return false
    return !!el.closest(allowSelector)
  }

  let startX = 0
  let startY = 0
  let startTime = 0
  let moved = false
  let started = false
  let startTarget = null
  let moveDirection = null
  let lastSyntheticClickTs = 0

  /**
   * touchstart 处理。
   * @param {TouchEvent} e 事件。
   * @returns {void}
   */
  const onTouchStart = (e) => {
    const t = e.touches && e.touches[0]
    if (!t) return

    if (isAllowed(e.target)) {
      started = false
      startTarget = null
      return
    }

    startTarget = e.target
    startX = t.clientX
    startY = t.clientY
    startTime = Date.now()
    moved = false
    started = true
    moveDirection = null
  }

  /**
   * touchmove 处理（方向锁定与滑动判定）。
   * @param {TouchEvent} e 事件。
   * @returns {void}
   */
  const onTouchMove = (e) => {
    if (!started) return
    const t = e.touches && e.touches[0]
    if (!t) return

    const dx = Math.abs(t.clientX - startX)
    const dy = Math.abs(t.clientY - startY)

    if (!moveDirection && (dx > CFG.directionThreshold || dy > CFG.directionThreshold)) {
      moveDirection = dx > dy ? 'horizontal' : 'vertical'
    }

    if (moveDirection === 'horizontal' && e.cancelable) {
      e.preventDefault()
    }

    if (dx > moveThreshold || dy > moveThreshold) moved = true
  }

  /**
   * touchend 处理（合成干净的 click）。
   * @param {TouchEvent} e 事件。
   * @returns {void}
   */
  const onTouchEnd = (e) => {
    if (!started) return
    started = false

    if (moved) {
      startTarget = null
      return
    }

    const duration = Date.now() - startTime
    if (duration > maxDuration) {
      startTarget = null
      return
    }

    const target = startTarget
    startTarget = null

    if (!target || !target.isConnected) return

    if (e.cancelable) e.preventDefault()

    lastSyntheticClickTs = Date.now()

    const clickEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      view: window,
      detail: 1
    })
    try {
      target.dispatchEvent(clickEvent)
    } catch (err) {
      console.warn('[tapOnly] dispatch click 失败:', err)
    }
  }

  /**
   * touchcancel 处理。
   * @returns {void}
   */
  const onTouchCancel = () => {
    started = false
    moved = false
    startTarget = null
    moveDirection = null
  }

  /**
   * 捕获阶段拦截紧随合成 click 之后浏览器原生 click。
   * @param {MouseEvent} e 事件。
   * @returns {void}
   */
  const onClickCapture = (e) => {
    if (!e.isTrusted) return
    if (Date.now() - lastSyntheticClickTs < CFG.syntheticClickWindowMs) {
      e.stopPropagation()
      e.preventDefault()
      lastSyntheticClickTs = 0
    }
  }

  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
  document.addEventListener('touchend', onTouchEnd, { passive: false, capture: true })
  document.addEventListener('touchcancel', onTouchCancel, { passive: true, capture: true })
  document.addEventListener('click', onClickCapture, true)

  return () => {
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('touchcancel', onTouchCancel, true)
    document.removeEventListener('click', onClickCapture, true)
  }
}
