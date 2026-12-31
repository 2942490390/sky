/**
 * @file 剪贴板工具。
 * @description 优先使用原生 Clipboard API，依次回退到 execCommand、uni API 与手动复制面板。
 */

import { UI_CONFIG } from '../config/app.config.js'

/**
 * 尝试使用原生 execCommand 复制。
 * @private
 * @param {string} text 待复制文本。
 * @returns {boolean} 是否成功。
 */
function tryExecCommand(text) {
  try {
    if (typeof document === 'undefined' || !document.body) return false
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.left = '0'
    ta.style.width = '1px'
    ta.style.height = '1px'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.focus()
    ta.setSelectionRange(0, text.length)
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch (e) {}
    document.body.removeChild(ta)
    return ok
  } catch (e) {
    return false
  }
}

/**
 * 弹出手动复制面板作为最终兜底。
 * @private
 * @param {string} text 待复制文本。
 * @returns {Promise<boolean>} 面板关闭后 resolve(true)。
 */
function showManualCopyFallback(text) {
  if (typeof document === 'undefined' || !document.body) {
    return Promise.reject(new Error(UI_CONFIG.cannotShowManualCopyError))
  }

  return new Promise((resolve) => {
    const mask = document.createElement('div')
    mask.style.cssText = `
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.6); z-index: 999999;
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            padding: 20px; box-sizing: border-box;
            backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
        `

    const box = document.createElement('div')
    box.style.cssText = `
            background: #fff; border-radius: 12px; padding: 16px;
            width: 100%; max-width: 400px; display: flex; flex-direction: column; gap: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        `

    const title = document.createElement('div')
    title.textContent = '请长按下方文本框选择复制'
    title.style.cssText = 'font-size: 14px; font-weight: bold; color: #333; text-align: center;'

    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = `
            width: 100%; height: 100px; padding: 10px; box-sizing: border-box;
            border: 1px solid #ccc; border-radius: 8px; font-size: 12px;
            font-family: monospace; color: #333; background: #f8f9fa;
            resize: none; outline: none; -webkit-user-select: text; user-select: text;
            word-break: break-all;
        `

    const btnRow = document.createElement('div')
    btnRow.style.cssText = 'display: flex; gap: 8px;'

    const selectBtn = document.createElement('button')
    selectBtn.textContent = '点击全选'
    selectBtn.style.cssText = `
            flex: 1; padding: 10px; background: #eef1f6; border: 1px solid #d1d5db;
            border-radius: 8px; font-size: 14px; font-weight: bold; color: #4b5563;
            cursor: pointer; -webkit-appearance: none; outline: none;
        `
    selectBtn.onclick = () => {
      ta.focus()
      ta.setSelectionRange(0, text.length)
      selectBtn.textContent = '已全选'
      selectBtn.style.background = '#d1fae5'
      selectBtn.style.color = '#065f46'
      selectBtn.style.borderColor = '#34d399'
      setTimeout(() => {
        selectBtn.textContent = '点击全选'
        selectBtn.style.background = '#eef1f6'
        selectBtn.style.color = '#4b5563'
        selectBtn.style.borderColor = '#d1d5db'
      }, 2000)
    }

    const closeBtn = document.createElement('button')
    closeBtn.textContent = '关闭'
    closeBtn.style.cssText = `
            flex: 1; padding: 10px; background: #FFD966; border: none;
            border-radius: 8px; font-size: 14px; font-weight: bold; color: #4a3b1f;
            cursor: pointer; -webkit-appearance: none; outline: none;
        `

    let clicked = false
    /**
     * 关闭手动复制面板。
     * @returns {void}
     */
    const close = () => {
      if (clicked) return
      clicked = true
      document.body.removeChild(mask)
      resolve(true)
    }
    closeBtn.onclick = close
    mask.onclick = (e) => {
      if (e.target === mask) close()
    }

    btnRow.appendChild(selectBtn)
    btnRow.appendChild(closeBtn)
    box.appendChild(title)
    box.appendChild(ta)
    box.appendChild(btnRow)
    mask.appendChild(box)
    document.body.appendChild(mask)
  })
}

/**
 * 复制文本到剪贴板。
 * @param {string|number} text 待复制内容。
 * @returns {Promise<boolean>} 是否复制成功。
 */
export function copyText(text) {
  if (typeof text !== 'string') {
    if (text === null || text === undefined) return Promise.reject(new Error(UI_CONFIG.emptyCopyError))
    text = String(text)
  }
  if (!text.trim()) return Promise.reject(new Error(UI_CONFIG.emptyCopyError))

  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      const p = navigator.clipboard.writeText(text)
      if (p) {
        return p.then(() => true).catch(() => showManualCopyFallback(text))
      }
    } catch (e) {}
  }

  if (tryExecCommand(text)) {
    return Promise.resolve(true)
  }

  if (typeof uni !== 'undefined' && typeof uni.setClipboardData === 'function') {
    return new Promise((resolve) => {
      uni.setClipboardData({
        data: text,
        showToast: false,
        success: () => resolve(true),
        fail: () => showManualCopyFallback(text)
      })
    })
  }

  return showManualCopyFallback(text)
}

/**
 * 带失败提示的复制封装。
 * @param {string|number} text 待复制文本。
 * @param {string} [_okMsg='已复制'] 成功文案（保留原接口签名）。
 * @returns {Promise<boolean>} 是否成功。
 */
export function copyWithToast(text, _okMsg = UI_CONFIG.copySuccessText) {
  return copyText(text)
    .then(res => res)
    .catch(() => {
      if (typeof uni !== 'undefined' && uni.showToast) {
        uni.showToast({ title: UI_CONFIG.copyFailedText, icon: 'none' })
      }
      return false
    })
}

export { UI_CONFIG as CLIPBOARD_TEXT }
