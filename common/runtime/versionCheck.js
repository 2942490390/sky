/**
 * @file 页面版本检查（主线程侧）。
 * @description 负责启动 Worker、接收 hash 变化消息、弹窗提示并刷新页面。参数来自 `config/runtime.config.js`。
 */

import { VERSION_CHECK_CONFIG as CFG } from '../../config/runtime.config.js'

/** @type {?Worker} Worker 实例 */
let worker = null
/** @type {boolean} 是否已启动 */
let started = false

/**
 * 获取入口 JS 的 URL。
 * @private
 * @returns {string} 入口脚本地址，未找到返回空字符串。
 */
function getEntryScriptUrl() {
  if (typeof document === 'undefined') return ''
  const scripts = document.querySelectorAll('script[src]')
  for (let i = 0; i < scripts.length; i++) {
    const src = scripts[i].src
    if (src && src.includes(CFG.entryScriptMatch)) {
      return src
    }
  }
  for (let i = 0; i < scripts.length; i++) {
    const src = scripts[i].src
    if (src && src.endsWith('.js')) return src
  }
  return ''
}

/**
 * 弹窗提示版本更新并在确认后强制刷新。
 * @private
 * @returns {void}
 */
function showUpdateAlert() {
  uni.showModal({
    title: CFG.modalTitle,
    content: CFG.modalContent,
    confirmText: CFG.modalConfirmText,
    cancelText: CFG.modalCancelText,
    success: (res) => {
      if (res.confirm) {
        const baseUrl = window.location.href.split('?')[0]
        window.location.href = baseUrl + '?t=' + Date.now()
      }
    }
  })
}

/**
 * 启动版本检查 Worker。
 * @param {Object} [options={}] 选项。
 * @param {string} [options.url] 入口脚本地址（空字符串时自动探测）。
 * @param {number} [options.interval] 检查间隔（毫秒）。
 * @returns {void}
 */
export function startVersionCheck(options = {}) {
  if (started) return
  if (typeof Worker === 'undefined') {
    console.warn(CFG.missingWorkerWarn)
    return
  }

  try {
    worker = new Worker(CFG.workerUrl)

    worker.onmessage = (e) => {
      const msg = e.data
      if (!msg) return

      if (msg.type === 'init') {
        // 首次 hash 无需处理
      } else if (msg.type === 'changed') {
        showUpdateAlert()
      }
    }

    worker.onerror = (e) => {
      console.error('[versionCheck] Worker 错误:', e)
    }

    worker.postMessage({
      type: 'start',
      url: options.url || getEntryScriptUrl(),
      interval: options.interval || CFG.defaultIntervalMs
    })

    started = true
  } catch (e) {
    console.error('[versionCheck] 启动失败:', e)
  }
}

/**
 * 停止版本检查。
 * @returns {void}
 */
export function stopVersionCheck() {
  if (worker) {
    worker.postMessage({ type: 'stop' })
    worker.terminate()
    worker = null
  }
  started = false
}

/**
 * 手动触发一次检查。
 * @returns {void}
 */
export function checkVersionNow() {
  if (worker) {
    worker.postMessage({ type: 'checkNow' })
  }
}
