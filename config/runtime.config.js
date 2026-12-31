/**
 * @file 运行时保障与交互参数配置。
 * @description
 * 包含版本检查 Worker、页面响应检测、交互看门狗、手势拦截、只允许单击与页面重载的参数。
 */

/** 版本检查配置。 */
export const VERSION_CHECK_CONFIG = Object.freeze({
  workerUrl: '/static/version.worker.js',
  defaultIntervalMs: 30 * 1000,
  entryScriptMatch: '/js/index',
  modalTitle: '版本更新',
  modalContent: '检测到新版本，是否立即刷新？',
  modalConfirmText: '立即刷新',
  modalCancelText: '稍后',
  missingWorkerWarn: '[versionCheck] Worker 不支持'
})

/** 页面响应检查配置。 */
export const RESPONSIVE_CONFIG = Object.freeze({
  heartbeatIntervalMs: 1000,
  driftThresholdMs: 3000,
  consecutiveDrifts: 2,
  clickFrameTimeoutMs: 1000,
  clickFrameWarnMs: 500,
  reloadCooldownMs: 30000,
  reloadUrl: '/pages/index/index'
})

/** 交互看门狗配置。 */
export const INTERACTION_WATCHDOG_CONFIG = Object.freeze({
  maxEvents: 200,
  repairCooldownMs: 3000,
  storageKey: '__SKY_INTERACTION_DIAG__',
  interactiveSelector: 'button, input, select, textarea, a, [role="button"], [data-clickable]',
  touchMoveThreshold: 10,
  clickMissDelayMs: 500
})

/** 手势拦截配置。 */
export const GESTURE_BLOCKER_CONFIG = Object.freeze({
  allowSelector: '[data-gesture-allow]',
  longPressMs: 500
})

/** 只允许单击配置。 */
export const TAP_ONLY_CONFIG = Object.freeze({
  moveThreshold: 10,
  maxDuration: 500,
  allowSelector: 'input, textarea, select, option, [contenteditable="true"], [data-tap-allow]',
  directionThreshold: 5,
  syntheticClickWindowMs: 50
})

/** 页面重载配置。 */
export const RELOAD_CONFIG = Object.freeze({
  debounceMs: 300,
  landscapeResizeDelayMs: 300
})

/** 运行时提示与日志文案。 */
export const RUNTIME_TEXT = Object.freeze({
  responsiveWarnPrefix: '[responsive]',
  clockWarnPrefix: '[windowLayout]',
  reloadWarnPrefix: '[interaction]',
  tapWarnPrefix: '[tapOnly]',
  repairToast: '正在修复交互层...',
  repairToastDuration: 1500,
  repairDelayMs: 800
})
