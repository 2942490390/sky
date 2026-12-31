/**
 * @file 交互层看门狗（自包含版）。
 * @description 诊断 Safari hit-test 偏移：记录触摸目标与实际命中元素，异常时交给 onRepair 决策。
 */

import { INTERACTION_WATCHDOG_CONFIG as CFG } from '../../config/runtime.config.js'

/**
 * 读取已持久化的诊断事件。
 * @private
 * @returns {Array<Object>} 事件列表。
 */
function getInteractionDiagnostics() {
  try {
    const raw = localStorage.getItem(CFG.storageKey)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) {}
  return []
}

/**
 * 持久化诊断事件（仅保留最近 maxEvents 条）。
 * @private
 * @param {Array<Object>} events 事件列表。
 * @returns {void}
 */
function persist(events) {
  try {
    localStorage.setItem(CFG.storageKey, JSON.stringify(events.slice(-CFG.maxEvents)))
  } catch (e) {}
}

/**
 * 清空交互诊断数据。
 * @private
 * @returns {void}
 */
function clearInteractionDiagnostics() {
  try {
    localStorage.removeItem(CFG.storageKey)
  } catch (e) {}
  try {
    window.__SKY_INTERACTION_DIAGNOSTICS__ = []
  } catch (e) {}
}

/**
 * 向上查找可交互目标元素。
 * @private
 * @param {Element} el 起始元素。
 * @returns {Element|null} 可交互元素或 null。
 */
function getInteractiveTarget(el) {
  if (!el || typeof el.closest !== 'function') return null
  return el.closest(CFG.interactiveSelector)
}

/**
 * 生成一次事件的诊断快照。
 * @private
 * @param {Event} event 事件对象。
 * @param {Element|null} target 可交互目标。
 * @returns {Object} 诊断快照。
 */
function getDiagnostics(event, target) {
  const vv = (typeof window !== 'undefined') ? window.visualViewport : null
  const t = (event.touches && event.touches[0]) ||
    (event.changedTouches && event.changedTouches[0]) ||
    event
  const clientX = t.clientX || 0
  const clientY = t.clientY || 0

  let elementAtPoint = null
  try {
    elementAtPoint = document.elementFromPoint(clientX, clientY)
  } catch (e) {}

  /**
   * 描述 DOM 元素。
   * @param {Element|null} el 元素。
   * @returns {{tag: string, id: string, className: string, text: string}|null} 描述信息。
   */
  const describe = (el) => {
    if (!el) return null
    return {
      tag: el.tagName,
      id: el.id || '',
      className: typeof el.className === 'string' ? el.className : '',
      text: (el.innerText || el.textContent || '').slice(0, 20)
    }
  }

  return {
    ts: Date.now(),
    clientX,
    clientY,
    visualViewport: vv ? {
      width: vv.width,
      height: vv.height,
      offsetTop: vv.offsetTop,
      offsetLeft: vv.offsetLeft,
      scale: vv.scale
    } : null,
    innerW: typeof window !== 'undefined' ? window.innerWidth : 0,
    innerH: typeof window !== 'undefined' ? window.innerHeight : 0,
    scrollY: typeof window !== 'undefined' ? (window.scrollY || 0) : 0,
    target: describe(target),
    elementAtPoint: describe(elementAtPoint)
  }
}

/**
 * 安装交互层看门狗。
 * @param {(reason: string, detail: Object) => void} onRepair 命中异常时的修复回调。
 * @returns {() => void} 卸载函数。
 */
export function installInteractionWatchdog(onRepair) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {}
  }

  const events = getInteractionDiagnostics()
  let pending = null
  let lastRepairAt = 0
  let lastTouchTarget = null
  let lastTouchEvent = null
  let touchStartX = 0
  let touchStartY = 0
  let touchMoved = false

  /**
   * 记录一条诊断事件。
   * @param {string} type 事件类型。
   * @param {Event} event 原始事件。
   * @param {Element|null} target 目标元素。
   * @returns {void}
   */
  const record = (type, event, target) => {
    const item = getDiagnostics(event, target)
    item.type = type
    events.push(item)
    persist(events)
    try {
      window.__SKY_INTERACTION_DIAGNOSTICS__ = events.slice(-CFG.maxEvents)
    } catch (e) {}
  }

  /**
   * 清除待执行的命中检测定时器。
   * @returns {void}
   */
  const clearPending = () => {
    if (pending) {
      clearTimeout(pending)
      pending = null
    }
  }

  /**
   * touchstart 处理。
   * @param {TouchEvent} event 事件。
   * @returns {void}
   */
  const onTouchStart = (event) => {
    const t = event.touches && event.touches[0]
    touchStartX = t ? t.clientX : 0
    touchStartY = t ? t.clientY : 0
    touchMoved = false
    lastTouchTarget = getInteractiveTarget(event.target) || null
    lastTouchEvent = event
    if (lastTouchTarget) record('touchstart', event, lastTouchTarget)
  }

  /**
   * touchmove 处理（判断是否发生滑动）。
   * @param {TouchEvent} event 事件。
   * @returns {void}
   */
  const onTouchMove = (event) => {
    const t = event.touches && event.touches[0]
    if (!t) return
    const dx = Math.abs(t.clientX - touchStartX)
    const dy = Math.abs(t.clientY - touchStartY)
    if (dx > CFG.touchMoveThreshold || dy > CFG.touchMoveThreshold) touchMoved = true
  }

  /**
   * click 处理（记录正常点击）。
   * @param {MouseEvent} event 事件。
   * @returns {void}
   */
  const onClick = (event) => {
    const target = getInteractiveTarget(event.target)
    if (target) record('click', event, target)
    clearPending()
  }

  /**
   * touchend 处理（延迟判断命中是否错位）。
   * @param {TouchEvent} event 事件。
   * @returns {void}
   */
  const onTouchEnd = (event) => {
    if (touchMoved) return

    const target = getInteractiveTarget(event.target)
    if (!target || target.disabled) return

    record('touchend', event, target)
    clearPending()

    pending = setTimeout(() => {
      pending = null
      const now = Date.now()
      if (now - lastRepairAt < CFG.repairCooldownMs) return

      const diag = getDiagnostics(lastTouchEvent || event, target)

      const realEl = document.elementFromPoint(diag.clientX, diag.clientY)
      if (!realEl) return
      if (target.contains(realEl) || realEl.contains(target)) return

      lastRepairAt = now
      record('click-missed', lastTouchEvent || event, target)
      if (typeof onRepair === 'function') {
        onRepair('hit-test-mismatch', diag)
      }
    }, CFG.clickMissDelayMs)
  }

  document.addEventListener('touchstart', onTouchStart, true)
  document.addEventListener('touchmove', onTouchMove, true)
  document.addEventListener('touchend', onTouchEnd, true)
  document.addEventListener('click', onClick, true)

  try {
    window.__SKY_INTERACTION_DIAGNOSTICS__ = events.slice(-CFG.maxEvents)
    window.__SKY_CLEAR_INTERACTION_DIAGNOSTICS__ = clearInteractionDiagnostics
  } catch (e) {}

  return () => {
    clearPending()
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('click', onClick, true)
  }
}
