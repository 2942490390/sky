import { createVNode, render } from 'vue'
import PromptDialog from '@/components/PromptDialog.vue'

/**
 * 创建一个对话框，返回一个Promise对象
 * @param {Object} options - 对话框的配置选项
 * @returns {Promise} - 返回一个Promise对象，用于处理对话框的确认和取消操作
 */
function createDialog(options) {
    // 创建并返回一个Promise对象，用于处理异步操作
    return new Promise((resolve, reject) => {
        // 创建一个容器元素，用于挂载对话框
        const container = document.createElement('div')
        // 将容器添加到文档的body中
        document.body.appendChild(container)

        // 标记对话框是否已销毁
        let destroyed = false
        // 销毁对话框的函数
        const destroy = () => {
            // 如果已经销毁，则直接返回
            if (destroyed) return
            // 标记为已销毁
            destroyed = true
            // 下一帧再卸载，让淡出动画能走完
            setTimeout(() => {
                render(null, container)
                if (container.parentNode) container.remove()
            }, 220)
        }

        const onResolve = (val) => {
            resolve(val)
            destroy()
        }
        const onReject = (val) => {
            reject(val)
            destroy()
        }

        const vnode = createVNode(PromptDialog, {
            ...options,
            onResolve,
            onReject,
        })

        render(vnode, container)
    })
}

export function usePrompt(options = {}) {
    return createDialog({ type: 'prompt', immediateFocus: true, ...options })
}

export function useConfirm(options = {}) {
    return createDialog({ type: 'confirm', ...options })
}

export function useAlert(options = {}) {
    return createDialog({ type: 'alert', ...options })
}