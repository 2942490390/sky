<template>
    <Teleport to="body">
        <div v-if="visible" class="dialog-mask" @click.self="handleCancel">
            <div class="dialog-box">
                <div class="dialog-title">{{ title }}</div>
                <input v-if="type === 'prompt'" ref="inputRef" v-model="inputValue" class="dialog-input"
                    :focus="autoFocus" :placeholder="placeholder" @keyup.enter="handleConfirm" />

                <div class="dialog-footer">
                    <button @click="handleCancel" class="mini-btn">取消</button>
                    <button class="primary mini-btn" @click="handleConfirm">确定</button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup>
/**
 * @file 通用弹窗组件（PromptDialog）。
 * @description 支持输入（prompt）、确认（confirm）与提示（alert）三种类型，
 * 通过 onResolve / onReject 与 Promise 封装层通信，内部不负责卸载。
 */

import { nextTick, onMounted, ref } from 'vue'

/**
 * 组件 props。
 * @typedef {Object} PromptDialogProps
 * @property {string} title 标题。
 * @property {'prompt'|'confirm'|'alert'} type 弹窗类型。
 * @property {string|number} defaultValue 输入框默认值。
 * @property {string} placeholder 输入框占位文本。
 * @property {Function} onResolve 确认回调。
 * @property {Function} onReject 取消回调。
 * @property {boolean} immediateFocus 是否自动聚焦输入框。
 */
const props = defineProps({
  title: { type: String, default: '提示' },
  type: { type: String, default: 'prompt' },
  defaultValue: { type: [String, Number], default: '' },
  placeholder: { type: String, default: '' },
  onResolve: { type: Function, required: true },
  onReject: { type: Function, required: true },
  immediateFocus: { type: Boolean, default: false }
})

/** 弹窗是否可见 */
const visible = ref(false)
/** 输入框是否自动聚焦 */
const autoFocus = ref(false)
/** 输入框引用 */
const inputRef = ref(null)
/** 输入框当前值 */
const inputValue = ref(
  props.defaultValue === null || props.defaultValue === undefined
    ? ''
    : String(props.defaultValue)
)

/** 是否已完成结算，防止重复 resolve / reject */
let settled = false

onMounted(() => {
  visible.value = true
  if (props.type === 'prompt' && props.immediateFocus) {
    nextTick(() => {
      const el = inputRef.value?.$el || inputRef.value
      if (el && typeof el.focus === 'function') {
        el.focus()
      }
      autoFocus.value = true
    })
  }
})

/**
 * 确认按钮处理。
 * @returns {void}
 */
function handleConfirm() {
  if (settled) return
  settled = true
  if (props.type === 'prompt') {
    props.onResolve(inputValue.value)
  } else {
    props.onResolve(true)
  }
}

/**
 * 取消 / 关闭按钮处理。
 * @returns {void}
 */
function handleCancel() {
  if (settled) return
  settled = true
  if (props.type === 'confirm' || props.type === 'prompt') {
    props.onReject('cancel')
  } else {
    props.onResolve(undefined)
  }
}
</script>

<style scoped>
.dialog-mask {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    animation: fadeIn 0.2s;
}

.dialog-box {
    background: #fff;
    border-radius: 8px;
    padding: 6px;
    min-width: 320px;
    max-width: 90vw;
    animation: slideIn 0.2s;
}

.dialog-title {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 12px;
}

.dialog-input {
    width: 100%;
    min-height: 60px;
    padding: 0;
    border: 1px solid #ddd;
    border-radius: 4px;
    margin-bottom: 16px;
    outline: none;
    box-sizing: border-box;
}

.dialog-input:focus {
    border-color: #409eff;
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.dialog-footer button {
    padding: 6px 16px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
}

.dialog-footer .primary {
    background: #409eff;
    color: #fff;
    border-color: #409eff;
}

@keyframes fadeIn {
    from {
        opacity: 0
    }

    to {
        opacity: 1
    }
}

@keyframes slideIn {
    from {
        transform: translateY(-20px)
    }

    to {
        transform: translateY(0)
    }
}

.mini-btn {
    padding: 8px 16px;
    border: none;
    border-radius: 12px;
    font-size: 11px;
    cursor: pointer;
    line-height: 1;
}
</style>