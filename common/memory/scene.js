/**
 * @file 场景亮度设置模块。
 * @description 搜索并缓存场景亮度地址，支持单次设置与循环写入。参数来自 `config/scene.config.js`。
 */

import { setAddr } from '../core/addressRegistry.js'
import { SCENE_CONFIG as CFG } from '../../config/scene.config.js'

/** @type {?number} 场景亮度地址缓存 */
let sceneBrightnessAddr = null
/** @type {?ReturnType<typeof setTimeout>} 场景亮度循环定时器 */
let brightnessTimer = null
/** @type {number} 当前亮度值 */
let currentBrightness = CFG.defaultBrightness

/**
 * 搜索场景亮度地址。
 * @returns {Promise<number|null>} 场景亮度地址；失败返回 null。
 */
export async function findSceneBrightnessAddr() {
  try {
    if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
      return null
    }

    if (sceneBrightnessAddr) {
      try {
        const test = h5gg.getValue('0x' + sceneBrightnessAddr.toString(16), CFG.readType)
        if (test !== undefined && test !== null) {
          return sceneBrightnessAddr
        }
      } catch (e) {
        sceneBrightnessAddr = null
      }
    }

    h5gg.clearResults()
    h5gg.searchNumber(CFG.featureI32, 'I32', CFG.searchFrom, CFG.searchTo)
    h5gg.searchNumber(CFG.featureI32, 'I32', CFG.searchFrom, CFG.searchTo)

    const count = h5gg.getResultsCount()
    if (!count) {
      h5gg.clearResults()
      return null
    }

    const raw = h5gg.getResults(count) || []
    const results = []
    for (let i = 0; i < raw.length; i++) results.push(raw[i])

    for (let i = 0; i < results.length; i++) {
      const item = results[i]
      if (!item || !item.address) continue
      if (item.type !== 'I32') continue

      const addrNum = Number(item.address)
      if (!Number.isFinite(addrNum) || addrNum <= 0) continue

      let v0
      if (item.value !== undefined && item.value !== null) {
        v0 = Number(item.value)
      } else {
        try {
          v0 = Number(h5gg.getValue(item.address, 'I32'))
        } catch (e) {
          continue
        }
      }
      if (v0 !== CFG.featureValue) continue

      let f32Val
      try {
        f32Val = Number(h5gg.getValue(item.address, CFG.readType))
      } catch (e) {
        continue
      }
      if (Math.abs(f32Val - CFG.checkF32) > CFG.checkEpsilon) continue

      const brightnessAddr = addrNum - CFG.offsetBefore
      if (brightnessAddr <= 0) continue

      try {
        h5gg.getValue('0x' + brightnessAddr.toString(16), CFG.readType)
      } catch (e) {
        continue
      }

      h5gg.clearResults()
      sceneBrightnessAddr = brightnessAddr
      return brightnessAddr
    }

    h5gg.clearResults()
    return null
  } catch (e) {
    return null
  }
}

/**
 * 设置场景亮度。
 * @param {number} value 亮度值。
 * @returns {Promise<boolean>} 是否设置成功。
 */
export async function setSceneBrightness(value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false

  currentBrightness = v

  if (!sceneBrightnessAddr) {
    sceneBrightnessAddr = await findSceneBrightnessAddr()
    if (sceneBrightnessAddr) {
      setAddr(CFG.addrKey, sceneBrightnessAddr, { type: CFG.readType })
    }
  }
  if (!sceneBrightnessAddr) {
    uni.showToast({
      icon: 'none',
      title: CFG.addrNotFoundToast,
      duration: CFG.addrNotFoundDuration
    })
    return false
  }

  try {
    h5gg.setValue('0x' + sceneBrightnessAddr.toString(16), v, CFG.writeType)
    return true
  } catch (e) {
    return false
  }
}

/**
 * 场景亮度循环写入（防止游戏重置）。
 * @param {boolean} enabled 是否开启。
 * @param {number} [value] 亮度值。
 * @param {number} [interval=100] 写入间隔（毫秒）。
 * @returns {Promise<void>} 无返回值。
 */
export async function sceneBrightnessLoop(enabled, value, interval = CFG.loopIntervalMs) {
  if (brightnessTimer) {
    clearTimeout(brightnessTimer)
    brightnessTimer = null
  }

  if (!enabled) {
    currentBrightness = CFG.resetBrightness
    return
  }

  const v = Number(value)
  if (Number.isFinite(v)) currentBrightness = v

  if (!sceneBrightnessAddr) {
    sceneBrightnessAddr = await findSceneBrightnessAddr()
    if (sceneBrightnessAddr) {
      setAddr(CFG.addrKey, sceneBrightnessAddr, { type: CFG.readType })
    }
  }
  if (!sceneBrightnessAddr) {
    uni.showToast({
      icon: 'none',
      title: CFG.addrNotFoundToast,
      duration: CFG.addrNotFoundDuration
    })
    return
  }

  try {
    h5gg.setValue('0x' + sceneBrightnessAddr.toString(16), currentBrightness, CFG.writeType)
  } catch (e) {}

  brightnessTimer = setTimeout(() => sceneBrightnessLoop(true, currentBrightness, interval), interval)
}

/**
 * 停止场景亮度循环（保留地址缓存）。
 * @returns {void}
 */
export function stopSceneBrightnessLoop() {
  if (brightnessTimer) {
    clearTimeout(brightnessTimer)
    brightnessTimer = null
  }
  currentBrightness = CFG.resetBrightness
}

/**
 * 清除场景亮度地址缓存。
 * @returns {void}
 */
export function clearSceneBrightnessAddr() {
  sceneBrightnessAddr = null
}
