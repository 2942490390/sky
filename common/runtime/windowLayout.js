/**
 * @file 窗口布局模块。
 * @description
 * 计算并应用面板窗口位置与尺寸：首次强制横屏，方向变化时按回调宽高切换。
 * 参数来自 `config/windowLayout.config.js`。
 */

import { WINDOW_LAYOUT_CONFIG as CFG } from '../../config/windowLayout.config.js'

/**
 * 获取设备物理分辨率（竖屏基准）。
 * @private
 * @returns {{sw: number, sh: number}} 屏幕宽高。
 */
function getScreenSize() {
  let sw = CFG.defaultScreen.width
  let sh = CFG.defaultScreen.height

  if (typeof screen !== 'undefined') {
    if (screen.width && screen.width > 0) sw = screen.width
    if (screen.height && screen.height > 0) sh = screen.height
  }

  if ((!sw || !sh || sw === sh) && typeof h5gg !== 'undefined') {
    try {
      if (typeof h5gg.getScreenSize === 'function') {
        const s = h5gg.getScreenSize()
        if (s && s.width && s.height) {
          sw = s.width
          sh = s.height
        }
      }
    } catch (e) {}
  }

  if (!sw || !sh || sw === sh) {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || CFG.dprFallback
    const match = CFG.models.find(m => m.dpr === Math.round(dpr)) || CFG.models[CFG.defaultModelIndex]
    sw = match.w
    sh = match.h
  }

  return { sw, sh }
}

/**
 * 按方向与屏幕尺寸计算居中窗口矩形。
 * @private
 * @param {'landscape'|'portrait'} mode 方向。
 * @param {number} sw 基准宽。
 * @param {number} sh 基准高。
 * @param {{w: number, h: number}} scale 宽高缩放系数。
 * @returns {{x: number, y: number, w: number, h: number, mode: string, screenW: number, screenH: number}} 窗口矩形。
 */
function buildRect(mode, sw, sh, scale) {
  const screenW = mode === 'landscape' ? Math.max(sw, sh) : Math.min(sw, sh)
  const screenH = mode === 'landscape' ? Math.min(sw, sh) : Math.max(sw, sh)

  let winW = Math.floor(screenW * scale.w)
  let winH = Math.floor(screenH * scale.h)

  if (winW < CFG.minWindowSize) winW = CFG.minWindowSize
  if (winH < CFG.minWindowSize) winH = CFG.minWindowSize

  const x = Math.floor((screenW - winW) / 2)
  const y = Math.floor((screenH - winH) / 2)

  return { x, y, w: winW, h: winH, mode, screenW, screenH }
}

/**
 * 按方向计算窗口尺寸（首次横屏使用）。
 * @private
 * @param {'landscape'|'portrait'} mode 方向。
 * @returns {{x: number, y: number, w: number, h: number, mode: string, screenW: number, screenH: number}} 窗口矩形。
 */
function calcRectByMode(mode) {
  const { sw, sh } = getScreenSize()
  const scale = mode === 'landscape'
    ? { w: CFG.defaultHeightRatio, h: CFG.defaultWidthRatio }
    : { w: CFG.defaultWidthRatio, h: CFG.defaultHeightRatio }
  return buildRect(mode, sw, sh, scale)
}

/**
 * 计算首次加载窗口矩形（强制横屏）。
 * @returns {{x: number, y: number, w: number, h: number, mode: string, screenW: number, screenH: number}} 窗口矩形。
 */
export function calcWindowRect() {
  return calcRectByMode('landscape')
}

/**
 * 设置可拖动区域。
 * @private
 * @param {number} x 左上角 X。
 * @param {number} y 左上角 Y。
 * @param {number} w 宽。
 * @param {number} h 高。
 * @returns {boolean} 是否设置成功。
 */
function setDraggableArea(x, y, w, h) {
  if (typeof setWindowDrag !== 'function') {
    console.warn('[windowLayout] setWindowDrag 不可用')
    return false
  }
  try {
    setWindowDrag(x, y, w, h)
    return true
  } catch (e) {
    console.error('[windowLayout] setWindowDrag 失败:', e)
    return false
  }
}

/**
 * 应用窗口布局（横屏）。
 * @returns {{x: number, y: number, w: number, h: number, mode: string, screenW: number, screenH: number}|null} 窗口矩形。
 */
export function applyWindowLayout() {
  if (typeof setWindowRect !== 'function') {
    console.warn('[windowLayout] setWindowRect 不可用')
    return null
  }
  const rect = calcWindowRect()
  try {
    setWindowRect(rect.x, rect.y, rect.w, rect.h)
    setDraggableArea(CFG.dragArea.x, CFG.dragArea.y, CFG.dragArea.w, CFG.dragArea.h)
  } catch (e) {
    console.error('[windowLayout] setWindowRect 失败:', e)
  }
  return rect
}

/**
 * 按回调宽高计算并应用窗口布局（方向变化时使用）。
 * @private
 * @param {number} w 回调宽。
 * @param {number} h 回调高。
 * @returns {{x: number, y: number, w: number, h: number, mode: string, screenW: number, screenH: number}|null} 窗口矩形。
 */
function applyByCallbackSize(w, h) {
  if (typeof setWindowRect !== 'function') return null

  const mode = w > h ? 'landscape' : 'portrait'
  const scale = mode === 'landscape' ? CFG.landscapeScale : CFG.portraitScale
  const rect = buildRect(mode, w, h, scale)

  try {
    setWindowRect(rect.x, rect.y, rect.w, rect.h)
    setDraggableArea(CFG.dragArea.x, CFG.dragArea.y, CFG.dragArea.w, CFG.dragArea.h)
  } catch (e) {
    console.error('[windowLayout] setWindowRect 失败:', e)
  }

  return rect
}

/**
 * 初始化窗口布局。
 * - 首次强制横屏并多次延迟重试（等待 H5GG 坐标系同步）
 * - 监听 setLayoutAction 方向变化回调
 * @param {(rect: Object) => void} [onChange] 布局变化回调。
 * @returns {void}
 */
export function initWindowLayout(onChange) {
  const first = applyWindowLayout()
  if (first && onChange) onChange(first)

  CFG.retryDelays.forEach(delay => {
    setTimeout(() => {
      const rect = applyWindowLayout()
      if (rect && onChange) onChange(rect)
    }, delay)
  })

  if (typeof setLayoutAction === 'function') {
    setLayoutAction(function (w, h) {
      const rect = applyByCallbackSize(w, h)
      if (rect && onChange) onChange(rect)
    })
  }
}

export const DEFAULT_W = CFG.defaultWidthRatio
export const DEFAULT_H = CFG.defaultHeightRatio
