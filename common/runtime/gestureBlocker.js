/**
 * @file 手势拦截模块。
 * @description 拦截双击、右键 / 长按菜单，可通过 `[data-gesture-allow]` 在特定元素上放行。
 */

import { GESTURE_BLOCKER_CONFIG as CFG } from '../../config/runtime.config.js'

/**
 * 安装手势拦截。
 * @param {Object} [options={}] 选项。
 * @param {string} [options.allowSelector='[data-gesture-allow]'] 允许手势的选择器。
 * @returns {() => void} 卸载函数。
 */
export function installGestureBlocker(options = {}) {
  if (typeof document === 'undefined') return () => {}

  const allowSelector = options.allowSelector || CFG.allowSelector

  /**
   * 判断目标是否允许手势。
   * @param {Element} el 目标元素。
   * @returns {boolean} 是否放行。
   */
  const isAllowed = (el) => {
    if (!el || typeof el.closest !== 'function') return false
    return !!el.closest(allowSelector)
  }

  /**
   * 拦截双击。
   * @param {MouseEvent} e 事件。
   * @returns {void}
   */
  const onDblClick = (e) => {
    if (isAllowed(e.target)) return
    e.preventDefault()
    e.stopPropagation()
  }
  document.addEventListener('dblclick', onDblClick, true)

  /**
   * 拦截右键 / 长按 contextmenu。
   * @param {MouseEvent} e 事件。
   * @returns {void}
   */
  const onContextMenu = (e) => {
    if (isAllowed(e.target)) return
    e.preventDefault()
    e.stopPropagation()
  }
  document.addEventListener('contextmenu', onContextMenu, true)

  let longPressTimer = null

  /**
   * touchstart 时启动长按计时（预防 iOS 长按选择）。
   * @param {TouchEvent} e 事件。
   * @returns {void}
   */
  const onTouchStartLP = (e) => {
    if (isAllowed(e.target)) return
    const t = e.touches && e.touches[0]
    if (!t) return

    longPressTimer = setTimeout(() => {
      longPressTimer = null
    }, CFG.longPressMs)
  }

  /**
   * 清除长按计时器。
   * @returns {void}
   */
  const clearLP = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer)
      longPressTimer = null
    }
  }

  document.addEventListener('touchstart', onTouchStartLP, { passive: true, capture: true })
  document.addEventListener('touchmove', clearLP, { passive: true, capture: true })
  document.addEventListener('touchend', clearLP, { passive: true, capture: true })
  document.addEventListener('touchcancel', clearLP, { passive: true, capture: true })

  return () => {
    document.removeEventListener('dblclick', onDblClick, true)
    document.removeEventListener('contextmenu', onContextMenu, true)
    document.removeEventListener('touchstart', onTouchStartLP, true)
    document.removeEventListener('touchmove', clearLP, true)
    document.removeEventListener('touchend', clearLP, true)
    document.removeEventListener('touchcancel', clearLP, true)
    clearLP()
  }
}
