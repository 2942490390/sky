/**
 * @file 页面防抖重载与强制横屏工具。
 * @description 提供带防抖的页面重载状态与横屏窗口设置。参数来自 `config/runtime.config.js`。
 */

import { ref } from 'vue'
import { clearOffsets, clearAllAddrCache } from '../core/h5gg.js'
import { RELOAD_CONFIG as CFG } from '../../config/runtime.config.js'

/**
 * 页面重载 Hook。
 * @returns {{visible: import('vue').Ref<boolean>, reloadKey: import('vue').Ref<number>, reload: (delay?: number|Event) => void}} 重载状态与方法。
 */
export function useReload() {
  const visible = ref(true)
  const reloadKey = ref(0)
  let debounceTimer = null

  /**
   * 防抖版重载：清理偏移与地址缓存后递增 reloadKey。
   * @param {number|Event} [delay=300] 延迟毫秒数；传入事件对象时自动使用默认值。
   * @returns {void}
   */
  function reload(delay = CFG.debounceMs) {
    if (typeof delay !== 'number') delay = CFG.debounceMs

    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      clearOffsets()
      clearAllAddrCache()
      reloadKey.value++
    }, delay)
  }

  return {
    visible,
    reloadKey,
    reload
  }
}

/**
 * 强制设置为横屏窗口尺寸。
 * @returns {void}
 */
export function onForceLandscape() {
  if (typeof setWindowRect !== 'function') return
  const w = window.screen.width
  const h = window.screen.height
  const isLandscape = w > h
  if (isLandscape) {
    setWindowRect(0, 0, h, w)
  } else {
    setWindowRect(0, 0, w, h)
  }
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'))
  }, CFG.landscapeResizeDelayMs)
}
