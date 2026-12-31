/**
 * @file 自定义多行 toast。
 * @description 支持 `\n` 换行；App/H5 端使用 DOM 渲染，其它端降级到 uni.showToast。
 */

import { UI_CONFIG } from '../config/app.config.js'

/** @type {?ReturnType<typeof setTimeout>} 自动隐藏定时器 */
let _timer = null
/** @type {?HTMLElement} toast 元素 */
let _el = null

/**
 * 懒创建 toast DOM 元素。
 * @private
 * @returns {HTMLElement|null} toast 元素。
 */
function ensureEl() {
  // #ifdef APP-PLUS || H5
  if (_el) return _el
  try {
    _el = document.createElement('div')
    _el.id = '__custom_toast__'
    _el.style.cssText = [
      'position:fixed',
      'left:50%',
      'top:50%',
      'transform:translate(-50%,-50%)',
      'background:rgba(0,0,0,0.85)',
      'color:#fff',
      'padding:12px 20px',
      'border-radius:10px',
      'font-size:14px',
      'line-height:1.6',
      'white-space:pre-wrap',
      'word-break:break-all',
      'max-width:80vw',
      'text-align:center',
      `z-index:${UI_CONFIG.toastZIndex}`,
      'opacity:0',
      'transition:opacity .2s',
      'pointer-events:none'
    ].join(';')
    document.body.appendChild(_el)
  } catch (e) {
    _el = null
  }
  // #endif
  return _el
}

/**
 * 显示自定义 toast。
 * @param {string} msg 提示文本。
 * @param {number} [duration=2000] 显示时长（毫秒）。
 * @returns {void}
 */
export function showToast(msg, duration = UI_CONFIG.toastDefaultDuration) {
  const text = String(msg)

  // #ifdef APP-PLUS || H5
  const el = ensureEl()
  if (el) {
    el.textContent = text
    el.style.opacity = '1'
    if (_timer) clearTimeout(_timer)
    _timer = setTimeout(() => {
      el.style.opacity = '0'
    }, duration)
    return
  }
  // #endif

  uni.showToast({ icon: 'none', title: text, duration })
}
