/**
 * @file 指针链偏移配置的加载、保存、导入导出与更新检测。
 * @description
 * 优先读取本地缓存；没有缓存时使用 `config/offsets.config.js` 默认配置。
 * 对外只返回状态数据，不直接操作 UI 弹窗。
 */

import { getLabel } from '../../config/functionLabels.config.js'
import OFFSETS_CONFIG from '../../config/offsets.config.js'
import { OFFSETS_STORE_CONFIG } from '../../config/offsetsStore.config.js'

const STORAGE_KEY = OFFSETS_STORE_CONFIG.storageKey
const HASH_KEY = OFFSETS_STORE_CONFIG.hashKey

/**
 * 解析配置对象，兼容数字与十六进制字符串。
 * @private
 * @param {Object} raw 原始配置对象。
 * @returns {Object|null} 标准化后的 `{ key: [base, chain] }` 配置。
 */
function parseOffsets(raw) {
  if (!raw || typeof raw !== 'object') return null

  const result = {}
  for (const key in raw) {
    try {
      const item = raw[key]
      if (!Array.isArray(item) || item.length < OFFSETS_STORE_CONFIG.minChainLength) continue

      const base = typeof item[0] === 'number'
        ? item[0]
        : parseInt(String(item[0]).replace(/^0[xX]/, ''), 16)
      if (!Number.isFinite(base)) continue

      const chain = []
      const rawChain = Array.isArray(item[1]) ? item[1] : []
      for (const n of rawChain) {
        const v = typeof n === 'number'
          ? n
          : parseInt(String(n).replace(/^0[xX]/, ''), 16)
        if (Number.isFinite(v)) chain.push(v)
      }

      result[key] = [base, chain]
    } catch (e) {
      console.warn(OFFSETS_STORE_CONFIG.logPrefix + ' 解析配置项失败:', key, e)
    }
  }

  return Object.keys(result).length > 0 ? result : null
}

/** @type {?Object} JS 默认配置（只解析一次） */
let _defaultOffsets = null

/**
 * 获取 JS 默认偏移配置。
 * @private
 * @returns {Object|null} 默认配置。
 */
function getDefaultOffsets() {
  if (_defaultOffsets) return _defaultOffsets
  const parsed = parseOffsets(OFFSETS_CONFIG)
  if (parsed) _defaultOffsets = parsed
  return _defaultOffsets
}

/**
 * 计算 FNV-1a 32 位 hash，用于判断 JS 配置是否变化。
 * @private
 * @param {Object} offsets 偏移配置。
 * @returns {string} 十六进制 hash。
 */
function hashOffsets(offsets) {
  if (!offsets) return OFFSETS_STORE_CONFIG.emptyHash
  const keys = Object.keys(offsets).sort()
  let str = ''
  for (const k of keys) {
    const [base, chain] = offsets[k]
    str += k + ':' + base + ':' + chain.join(',') + ';'
  }
  let h = OFFSETS_STORE_CONFIG.fnvOffset
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = (h * OFFSETS_STORE_CONFIG.fnvPrime) >>> 0
  }
  return h.toString(16)
}

/**
 * 读取本地缓存的偏移配置。
 * @private
 * @returns {Object|null} 缓存配置。
 */
function getCachedOffsets() {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY)
    if (!raw) return null
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object' || Object.keys(parsed).length === 0) {
      return null
    }
    return parsed
  } catch (e) {
    console.warn(OFFSETS_STORE_CONFIG.logPrefix + ' 读取缓存失败', e)
    return null
  }
}

/**
 * 读取本地记录的配置 hash。
 * @private
 * @returns {string} hash 字符串。
 */
function getStoredHash() {
  try {
    return String(uni.getStorageSync(HASH_KEY) || '')
  } catch (e) {
    return ''
  }
}


// ============================================================
// 对外 API
// ============================================================

/**
 * 获取全部可选功能 key。
 * @returns {Array<string>} key 列表。
 */
export function getAllKeys() {
  return Object.keys(getDefaultOffsets())
}

/**
 * 获取功能 key 选项列表（供设置页下拉框使用）。
 * @returns {Array<{key: string, label: string}>} 选项列表。
 */
export function getKeyOptions() {
  return getAllKeys().map(key => ({
    key,
    label: getLabel(key)
  }))
}

/**
 * 获取当前 JS 默认配置的 hash。
 * @returns {string} 配置 hash。
 */
export function getConfigHash() {
  return hashOffsets(getDefaultOffsets())
}

/**
 * 获取本地记录的配置 hash。
 * @returns {string} 已保存的 hash。
 */
export function getStoredConfigHash() {
  return getStoredHash()
}

/**
 * 加载当前生效的偏移配置：有本地缓存用缓存，否则用 JS 默认配置。
 * @returns {Object} 偏移配置。
 */
export function loadOffsets() {
  const cached = getCachedOffsets()
  if (cached) return cached
  return getDefaultOffsets()
}

/**
 * 保存用户配置到本地缓存，并记录当前 JS hash。
 * @param {Object} offsets 偏移配置。
 * @returns {boolean} 是否保存成功。
 */
export function saveOffsets(offsets) {
  try {
    uni.setStorageSync(STORAGE_KEY, JSON.stringify(offsets))
    uni.setStorageSync(HASH_KEY, getConfigHash())
    return true
  } catch (e) {
    return false
  }
}

/**
 * 恢复默认配置（清空本地缓存并返回 JS 默认配置）。
 * @returns {Object} 默认偏移配置。
 */
export function resetOffsets() {
  clearCache()
  return getDefaultOffsets()
}

/**
 * 清空本地偏移缓存与 hash。
 * @returns {void}
 */
export function clearCache() {
  try {
    uni.removeStorageSync(STORAGE_KEY)
    uni.removeStorageSync(HASH_KEY)
  } catch (e) {}
}

/**
 * 将偏移配置导出为 JS 代码文本。
 * @param {Object} offsets 偏移配置。
 * @returns {string} 可复制的 JS 文本。
 */
export function exportAsJS(offsets) {
  const lines = Object.keys(offsets).map(k => {
    const [base, chain] = offsets[k]
    const baseStr = '0x' + Number(base).toString(16).toUpperCase()
    const chainStr = '[' + chain.map(n => '0x' + Number(n).toString(16).toUpperCase()).join(', ') + ']'
    return `    ${k}: [${baseStr}, ${chainStr}],`
  })
  return '{\n' + lines.join('\n') + '\n}'
}

/**
 * 配置更新状态。
 * @typedef {Object} OffsetUpdateStatus
 * @property {boolean} hasCache 本地是否有缓存。
 * @property {boolean} hasUpdate JS 配置是否更新（hash 不一致）。
 * @property {string} cachedHash 本地记录的 hash。
 * @property {string} currentHash 当前 JS hash。
 * @property {boolean} isFirstTime 本地有缓存但无 hash（旧版本升级）。
 */

/**
 * 获取当前配置的更新状态（纯数据，不涉及 UI）。
 * @returns {OffsetUpdateStatus} 更新状态。
 */
export function getUpdateStatus() {
  const cached = getCachedOffsets()
  const currentHash = getConfigHash()
  const cachedHash = getStoredHash()

  if (!cached) {
    return {
      hasCache: false,
      hasUpdate: false,
      cachedHash,
      currentHash,
      isFirstTime: false
    }
  }

  if (!cachedHash) {
    return {
      hasCache: true,
      hasUpdate: false,
      cachedHash: '',
      currentHash,
      isFirstTime: true
    }
  }

  return {
    hasCache: true,
    hasUpdate: cachedHash !== currentHash,
    cachedHash,
    currentHash,
    isFirstTime: false
  }
}

/**
 * 应用新版本配置：把 JS 默认配置写入缓存并更新 hash。
 * @returns {boolean} 是否成功。
 */
export function applyNewConfig() {
  try {
    uni.setStorageSync(STORAGE_KEY, JSON.stringify(getDefaultOffsets()))
    uni.setStorageSync(HASH_KEY, getConfigHash())
    return true
  } catch (e) {
    return false
  }
}

/**
 * 保留本地配置：只更新 hash，避免下次再次弹窗。
 * @returns {boolean} 是否成功。
 */
export function keepLocalConfig() {
  try {
    uni.setStorageSync(HASH_KEY, getConfigHash())
    return true
  } catch (e) {
    return false
  }
}

/**
 * 静默记录当前 hash（旧版本升级时补写 hash，不弹窗）。
 * @returns {boolean} 是否成功。
 */
export function syncHashSilently() {
  try {
    uni.setStorageSync(HASH_KEY, getConfigHash())
    return true
  } catch (e) {
    return false
  }
}
