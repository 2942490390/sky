/**
 * @file 开发监控页（PageDevMonitor）参数配置。
 * @description 包含地址值刷新间隔、提示时长、过滤模式与空状态文案。
 */

/** 开发监控页配置。 */
export const DEV_MONITOR_CONFIG = Object.freeze({
  refreshIntervalMs: 1000,
  refreshToastDuration: 600,
  copiedToast: '已复制',
  emptyTitle: '暂无匹配地址',
  emptySubtitle: '请先在游戏中触发对应功能，地址会自动注册',
  filterModes: Object.freeze(['all', 'ok', 'bad']),
  defaultFilterMode: 'all',
  defaultTag: '—',
  statusOk: '●',
  statusBad: '○'
})
