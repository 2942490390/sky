/**
 * @file Promise 化的弹窗封装（输入 / 确认 / 提示）。
 * @description 通过挂载 PromptDialog 组件返回 Promise，确认与取消分别 resolve / reject。
 */

import { createVNode, render } from 'vue'
import PromptDialog from '@/components/common/PromptDialog.vue'
import { UI_CONFIG } from '../config/app.config.js'

/**
 * 创建并挂载对话框实例。
 * @private
 * @param {Object} options 对话框配置。
 * @returns {Promise<*>} 用户确认时 resolve，取消时 reject。
 */
function createDialog(options) {
  return new Promise((resolve, reject) => {
    const container = document.createElement('div')
    document.body.appendChild(container)

    let destroyed = false

    /**
     * 卸载并销毁对话框（延迟等待淡出动画）。
     * @returns {void}
     */
    const destroy = () => {
      if (destroyed) return
      destroyed = true
      setTimeout(() => {
        render(null, container)
        if (container.parentNode) container.remove()
      }, UI_CONFIG.promptDestroyDelayMs)
    }

    /**
     * 确认回调。
     * @param {*} val 结果值。
     * @returns {void}
     */
    const onResolve = (val) => {
      resolve(val)
      destroy()
    }

    /**
     * 取消回调。
     * @param {*} val 取消原因。
     * @returns {void}
     */
    const onReject = (val) => {
      reject(val)
      destroy()
    }

    const vnode = createVNode(PromptDialog, {
      ...options,
      onResolve,
      onReject
    })

    render(vnode, container)
  })
}

/**
 * 打开输入框弹窗。
 * @param {Object} [options={}] 弹窗配置。
 * @returns {Promise<string>} 用户输入的内容。
 */
export function usePrompt(options = {}) {
  return createDialog({ type: 'prompt', immediateFocus: true, ...options })
}

/**
 * 打开确认弹窗。
 * @param {Object} [options={}] 弹窗配置。
 * @returns {Promise<boolean>} 用户确认结果。
 */
export function useConfirm(options = {}) {
  return createDialog({ type: 'confirm', ...options })
}

/**
 * 打开提示弹窗。
 * @param {Object} [options={}] 弹窗配置。
 * @returns {Promise<*>} 关闭结果。
 */
export function useAlert(options = {}) {
  return createDialog({ type: 'alert', ...options })
}
