/**
 * @file 应用入口与通用工具参数配置。
 * @description 包含 App.vue 生命周期参数、toast / prompt / 剪贴板提示与文件读取默认分片。
 */

/** App.vue 生命周期参数。 */
export const APP_CONFIG = Object.freeze({
  versionCheckIntervalMs: 60 * 1000,
  recoveryMaxCheck: 10,
  recoveryCheckIntervalMs: 1000,
  keyboardHeightThreshold: 50,
  focusOutDelayMs: 100,
  scrollLockTolerance: 1,
  interactionAllowSelector: '[data-gesture-allow]',
  tapMoveThreshold: 10,
  tapMaxDuration: 500,
  tapAllowSelector: 'input, textarea, [contenteditable="true"], [data-tap-allow]'
})

/** 通用提示与工具参数。 */
export const UI_CONFIG = Object.freeze({
  toastDefaultDuration: 2000,
  toastZIndex: 999999,
  promptDefaultTitle: '提示',
  promptDefaultType: 'prompt',
  promptDefaultValue: '',
  promptPlaceholder: '',
  promptDestroyDelayMs: 220,
  copySuccessText: '已复制',
  copyFailedText: '复制失败',
  emptyCopyError: 'empty',
  cannotShowManualCopyError: '无法弹出手动复制'
})

/** 文件读取配置。 */
export const FILE_READER_CONFIG = Object.freeze({
  defaultChunkSize: 64 * 1024,
  utf8Encoding: 'utf-8',
  fileProtocolPrefix: 'file://',
  filePathSchemePattern: /^\w+:\/\//
})
