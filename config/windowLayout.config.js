/**
 * @file 窗口布局参数配置。
 * @description 包含默认缩放比例、基准屏幕、设备型号表、方向缩放系数、最小窗口与重试延迟。
 */

/** 窗口布局配置。 */
export const WINDOW_LAYOUT_CONFIG = Object.freeze({
  defaultWidthRatio: 0.8,
  defaultHeightRatio: 0.6,
  defaultScreen: Object.freeze({ width: 852, height: 393 }),
  dprFallback: 3,
  minWindowSize: 300,
  models: Object.freeze([
    { dpr: 3, w: 430, h: 932 },
    { dpr: 3, w: 393, h: 852 },
    { dpr: 3, w: 390, h: 844 },
    { dpr: 3, w: 428, h: 926 },
    { dpr: 2, w: 414, h: 896 },
    { dpr: 2, w: 375, h: 667 },
    { dpr: 2, w: 320, h: 568 }
  ]),
  defaultModelIndex: 1,
  landscapeScale: Object.freeze({ w: 0.7, h: 0.95 }),
  portraitScale: Object.freeze({ w: 0.95, h: 0.8 }),
  retryDelays: Object.freeze([200, 500, 1000, 1500]),
  dragArea: Object.freeze({ x: 0, y: 0, w: 400, h: 100 })
})
