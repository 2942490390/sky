<script setup>
/**
 * @file 应用根组件（App.vue）生命周期与运行时保障。
 * @description
 * 初始化窗口布局、版本检查、页面响应检测、交互看门狗、手势拦截与单击处理，
 * 并处理输入框聚焦期间的页面滚动锁定。参数来自 `config/app.config.js` 与 `config/runtime.config.js`。
 */

import { onMounted, onUnmounted } from 'vue'
import { initWindowLayout } from '@/common/runtime/windowLayout.js'
import { startVersionCheck, stopVersionCheck } from '@/common/runtime/versionCheck.js'
import { startResponsiveCheck, stopResponsiveCheck, forceReloadPage } from '@/common/runtime/responsiveChecker.js'
import { useReload } from '@/common/runtime/useReload.js'
import { installInteractionWatchdog } from '@/common/runtime/interactionWatchdog.js'
import { installGestureBlocker } from '@/common/runtime/gestureBlocker.js'
import { installTapOnly } from '@/common/runtime/tapOnly.js'
import { APP_CONFIG as CFG } from '@/config/app.config.js'
import { RUNTIME_TEXT } from '@/config/runtime.config.js'

const { reload } = useReload()

/** @type {?Function} visualViewport resize 处理函数 */
let vvHandler = null
/** @type {?Function} 失焦处理函数 */
let onFocusOut = null
/** @type {?Function} 聚焦处理函数 */
let onFocusIn = null
/** @type {?Function} 窗口滚动锁定处理函数 */
let onWindowScroll = null
/** @type {number} 锁定的滚动位置 */
let lockedScrollY = 0

/** @type {?ReturnType<typeof setTimeout>} 失焦恢复定时器 */
let focusOutTimer = null
/** @type {?ReturnType<typeof setTimeout>} visualViewport 恢复定时器 */
let vvTimer = null
/** @type {?ReturnType<typeof setTimeout>} 重载定时器 */
let reloadTimer = null
/** @type {?Function} 卸载交互看门狗的函数 */
let stopInteractionWatchdog = null
/** @type {?Function} 卸载手势拦截的函数 */
let stopGestureBlocker = null
/** @type {?Function} 卸载单击处理的函数 */
let stopTapOnly = null

/** @type {boolean} 是否处于滚动锁定状态 */
let isScrollLocked = false
/** @type {boolean} 是否正在修复交互层（防重入） */
let isRepairing = false

/**
 * 交互层命中异常时的修复回调：提示后整页重载。
 * @param {string} reason 原因。
 * @param {Object} detail 诊断信息。
 * @returns {Promise<void>} 无返回值。
 */
async function repairInteractionLayer(reason, detail) {
  if (isRepairing) return
  isRepairing = true

  console.warn('[interaction] 自动修复按钮命中层:', reason, detail)
  uni.showToast({
    title: '正在修复交互层...',
    icon: 'none',
    duration: 1500
  })

  setTimeout(() => {
    try {
      if (typeof location !== 'undefined' && typeof location.reload === 'function') {
        location.reload()
      }
    } catch (e) {
      console.error('[interaction] 刷新失败:', e)
      isRepairing = false
    }
  }, RUNTIME_TEXT.repairDelayMs)
}

onMounted(() => {
  initWindowLayout((rect) => {
    if (!rect) return
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--panel-w', rect.w + 'px')
      document.documentElement.style.setProperty('--panel-h', rect.h + 'px')
    }
  })

  // #ifdef H5
  startVersionCheck({
    url: '',
    interval: CFG.versionCheckIntervalMs
  })

  startResponsiveCheck((type, detail) => {
    console.warn('页面无响应:', type, detail)

    try {
      reload()
    } catch (e) {
      console.error('reload 失败', e)
    }

    let recovered = false
    let checkCount = 0
    const maxCheck = CFG.recoveryMaxCheck

    /**
     * 检测主线程是否恢复，超时后强制刷新。
     * @returns {void}
     */
    function checkRecovery() {
      if (recovered || checkCount >= maxCheck) {
        if (!recovered) {
          console.warn('[responsive] 10 次检测未恢复，强制刷新')
          forceReloadPage()
        }
        return
      }

      checkCount++
      requestAnimationFrame(() => {
        recovered = true
        console.log('[responsive] 主线程已恢复')
      })

      setTimeout(checkRecovery, CFG.recoveryCheckIntervalMs)
    }

    checkRecovery()
  })
  // #endif

  if (typeof document === 'undefined') return

  // 1. 交互层看门狗：诊断 hit-test 偏移
  try {
    stopInteractionWatchdog = installInteractionWatchdog(repairInteractionLayer)
  } catch (err) {
    console.error('[App] installInteractionWatchdog 失败:', err)
    stopInteractionWatchdog = null
  }

  // 2. 手势拦截：双击、长按、contextmenu
  try {
    stopGestureBlocker = installGestureBlocker({
      allowSelector: CFG.interactionAllowSelector
    })
  } catch (err) {
    console.error('[App] installGestureBlocker 失败:', err)
    stopGestureBlocker = null
  }

  // 3. 只允许单击：滑动 / 长按不触发点击
  try {
    stopTapOnly = installTapOnly({
      moveThreshold: CFG.tapMoveThreshold,
      maxDuration: CFG.tapMaxDuration,
      allowSelector: CFG.tapAllowSelector
    })
  } catch (err) {
    console.error('[App] installTapOnly 失败:', err)
    stopTapOnly = null
  }

  // 焦点进入输入框时锁定页面滚动，防止浏览器 scrollIntoView
  onFocusIn = (e) => {
    const tag = e.target && e.target.tagName
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return

    lockedScrollY = window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop || 0

    isScrollLocked = true

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (isScrollLocked) {
          window.scrollTo(0, lockedScrollY)
          if (document.documentElement) {
            document.documentElement.scrollTop = lockedScrollY
          }
          if (document.body) {
            document.body.scrollTop = lockedScrollY
          }
        }
      })
    })
  }
  document.addEventListener('focusin', onFocusIn, true)

  // 聚焦期间强制拉回滚动位置
  onWindowScroll = () => {
    if (!isScrollLocked) return
    const cur = window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop || 0
    if (Math.abs(cur - lockedScrollY) > CFG.scrollLockTolerance) {
      window.scrollTo(0, lockedScrollY)
      if (document.documentElement) {
        document.documentElement.scrollTop = lockedScrollY
      }
      if (document.body) {
        document.body.scrollTop = lockedScrollY
      }
    }
  }
  window.addEventListener('scroll', onWindowScroll, { passive: true })

  // 失焦处理：解锁滚动并强制重排
  onFocusOut = (e) => {
    const tag = e.target && e.target.tagName
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return

    isScrollLocked = false

    if (focusOutTimer) clearTimeout(focusOutTimer)
    focusOutTimer = setTimeout(() => {
      window.scrollTo(0, 0)
      if (document.documentElement) document.documentElement.scrollTop = 0
      if (document.body) document.body.scrollTop = 0
      window.dispatchEvent(new Event('resize'))
    }, CFG.focusOutDelayMs)
  }
  document.addEventListener('focusout', onFocusOut, true)

  // visualViewport 监听（键盘弹出 / 收起）
  if (window.visualViewport) {
    vvHandler = () => {
      const vv = window.visualViewport
      const keyboardHeight = window.innerHeight - vv.height

      if (keyboardHeight >= CFG.keyboardHeightThreshold && isScrollLocked) {
        window.scrollTo(0, lockedScrollY)
        return
      }

      if (keyboardHeight < CFG.keyboardHeightThreshold) {
        if (vvTimer) clearTimeout(vvTimer)
        vvTimer = setTimeout(() => {
          window.scrollTo(0, 0)
          window.dispatchEvent(new Event('resize'))
        }, CFG.focusOutDelayMs)
      }
    }
    window.visualViewport.addEventListener('resize', vvHandler)
  }
})

onUnmounted(() => {
  if (stopInteractionWatchdog) {
    stopInteractionWatchdog()
    stopInteractionWatchdog = null
  }
  if (stopGestureBlocker) {
    stopGestureBlocker()
    stopGestureBlocker = null
  }
  if (stopTapOnly) {
    stopTapOnly()
    stopTapOnly = null
  }

  if (onFocusIn) {
    document.removeEventListener('focusin', onFocusIn, true)
    onFocusIn = null
  }

  if (onFocusOut) {
    document.removeEventListener('focusout', onFocusOut, true)
    onFocusOut = null
  }

  if (onWindowScroll) {
    window.removeEventListener('scroll', onWindowScroll, { passive: true })
    onWindowScroll = null
  }

  if (window.visualViewport && vvHandler) {
    window.visualViewport.removeEventListener('resize', vvHandler)
    vvHandler = null
  }

  if (focusOutTimer) {
    clearTimeout(focusOutTimer)
    focusOutTimer = null
  }
  if (vvTimer) {
    clearTimeout(vvTimer)
    vvTimer = null
  }
  if (reloadTimer) {
    clearTimeout(reloadTimer)
    reloadTimer = null
  }

  // #ifdef H5
  stopVersionCheck()
  stopResponsiveCheck()
  // #endif
})
</script>

<template>
	<slot />
</template>

<style>
@import './App.css';
@import url('https://cdn.bootcdn.net/ajax/libs/font-awesome/7.2.0/css/all.min.css');
</style>