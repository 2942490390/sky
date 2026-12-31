/**
 * @file H5GG 内存读写核心适配层。
 * @description
 * 负责主模块基址定位、指针链解引用、安全写入、偏移缓存加载与功能缓存清理。
 * 所有业务模块通过本文件访问 H5GG；功能实现拆分至 `common/memory/`，此处保持原有导出 API。
 */

import { point } from './getPoint.js'
import { setAddr, ADDR_META } from './addressRegistry.js'
import { readMapName } from './strReader.js'
import { H5GG_CONFIG, H5GG_FALLBACK_METHODS } from '../../config/h5gg.config.js'
import { clearFeatureCaches } from '../memory/index.js'

// ============================================================
// h5gg 环境兜底
// ============================================================
if (typeof h5gg === 'undefined') {
  globalThis.h5gg = { ...H5GG_FALLBACK_METHODS }
  uni.showToast({ icon: 'none', title: H5GG_CONFIG.missingEnvToast })
}

/**
 * 异步等待指定毫秒数。
 * @param {number} ms 等待时长（毫秒）。
 * @returns {Promise<void>} 等待完成后 resolve。
 */
export function customDelay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 读取指针地址并转换为数字。
 * @param {number|string} addr 内存地址（数字或十六进制字符串）。
 * @returns {number} 解引用后的数值。
 */
export function addrjump(addr) {
  return Number(h5gg.getValue(addr, H5GG_CONFIG.pointerReadType))
}

// ============================================================
// getMain 缓存
// ============================================================
/** @type {?{mainBase: number, mainEnd: number, mainName: string}} 主模块缓存 */
let _mainCache = null
/** @type {boolean} 是否已尝试过定位主模块 */
let _mainCacheTried = false

/**
 * 获取主模块范围信息（带缓存）。
 * @private
 * @returns {{mainBase: number, mainEnd: number, mainName: string}|null} 主模块信息。
 */
function getMain() {
  if (_mainCache) return _mainCache
  if (_mainCacheTried) return null
  _mainCacheTried = true

  let list = null
  try {
    list = h5gg.getRangesList(H5GG_CONFIG.mainModuleName)
  } catch (e) {}

  if (!list || list.length === 0) {
    try {
      const all = h5gg.getRangesList(0)
      for (let i = 0; i < all.length; i++) {
        if (String(all[i].name || '').indexOf(H5GG_CONFIG.mobileModuleKeyword) !== -1) {
          list = [all[i]]
          break
        }
      }
    } catch (e) {}
  }

  if (list && list.length > 0) {
    _mainCache = {
      mainBase: Number(list[0].start),
      mainEnd: Number(list[0].end),
      mainName: list[0].name
    }
    return _mainCache
  }

  return null
}

/**
 * 清除主模块地址缓存。
 * @returns {void}
 */
export function clearMainCache() {
  _mainCache = null
  _mainCacheTried = false
}

/**
 * 安全写入内存值，失败时静默返回 false。
 * @param {number} addrNum 目标地址（数字）。
 * @param {number|string} val 写入值。
 * @param {string} type 写入类型（如 I32 / F32 / U8）。
 * @returns {boolean} 是否写入成功。
 */
export function writeSafe(addrNum, val, type) {
  if (!addrNum || addrNum <= 0) return false
  try {
    h5gg.setValue(H5GG_CONFIG.hexPrefix + addrNum.toString(H5GG_CONFIG.defaultPointerBase), val, type)
    return true
  } catch (e) {
    return false
  }
}

// ============================================================
// Offsets 缓存
// ============================================================
/** @type {?Object} 当前偏移配置缓存 */
let Offsets = null
/** @type {?Promise<Object>} 偏移配置加载中的 Promise */
let offsetsPromise = null

/**
 * 确保偏移配置已加载。
 * @private
 * @returns {Promise<Object>} 偏移配置对象。
 */
function ensureOffsets() {
  if (Offsets) return Promise.resolve(Offsets)
  if (!offsetsPromise) {
    offsetsPromise = Promise.resolve(point())
      .then(res => {
        Offsets = res || {}
        return Offsets
      })
      .catch(err => {
        offsetsPromise = null
        throw err
      })
  }
  return offsetsPromise
}

/**
 * 根据主模块基址与偏移计算模块地址。
 * @param {number} off 相对主模块的偏移量。
 * @returns {number} 模块地址；主模块不可用时返回 0。
 */
export function getModuleAddr(off) {
  const main = getMain()
  return main ? Number(main.mainBase) + off : 0
}

/**
 * 同步解析指针链并注册地址。
 * @private
 * @param {string} key 指针链配置 key。
 * @returns {number|null} 最终内存地址；配置或模块缺失时返回 null。
 */
function getPtrSync(key) {
  if (!Offsets) return null
  const cfg = Offsets[key]
  if (!cfg) return null
  const main = getMain()
  if (!main) return null

  let addr = Number(main.mainBase) + cfg[0]
  const chain = cfg[1]
  for (let i = 0; i < chain.length - 1; i++) {
    addr = addrjump(addr) + chain[i]
  }
  const finalAddr = addrjump(addr) + chain[chain.length - 1]
  const meta = ADDR_META[key]
  const type = meta ? meta.type : 'BASE'

  // STR 类型：读取字符串并上报注册表
  if (type === 'STR' || type === 'STRING') {
    const addrHex = H5GG_CONFIG.hexPrefix + finalAddr.toString(H5GG_CONFIG.defaultPointerBase)
    const str = readMapName(addrHex)
    setAddr(key, finalAddr, { type: 'STR', value: str })
    return finalAddr
  }

  setAddr(key, finalAddr, { type })
  return finalAddr
}

/**
 * 异步获取指针链最终地址。
 * @param {string} key 指针链配置 key。
 * @returns {Promise<number|null>} 最终内存地址。
 */
export async function getPtr(key) {
  await ensureOffsets()
  return getPtrSync(key)
}

/**
 * 等待偏移配置加载完成。
 * @returns {Promise<boolean>} 已就绪时返回 true。
 */
export async function waitForOffsetsReady() {
  await ensureOffsets()
  return true
}

/**
 * 清空偏移配置与主模块缓存。
 * @returns {void}
 */
export function clearOffsets() {
  Offsets = null
  offsetsPromise = null
  clearMainCache()
}

/**
 * 收集对象原型链上的所有方法名（去重，不含 Object.prototype）。
 * @param {Object} obj 待检查对象。
 * @returns {Array<string>} 方法名列表。
 */
export function getAllMethodsFromPrototype(obj) {
  const methods = []
  let currentObj = obj

  while (currentObj) {
    const props = Object.getOwnPropertyNames(currentObj)
    props.forEach(prop => {
      if (typeof currentObj[prop] === 'function' && !methods.includes(prop)) {
        methods.push(prop)
      }
    })
    currentObj = Object.getPrototypeOf(currentObj)
    if (currentObj === Object.prototype) break
  }
  return methods
}

// ============================================================
// 功能模块 re-export（保持对外 API 不变）
// ============================================================
export * from '../memory/energy.js'
export * from '../memory/burnBloom.js'
export * from '../memory/wing.js'
export * from '../memory/warp.js'

/**
 * 清理所有功能模块的地址缓存。
 * @returns {void}
 */
export function clearAllAddrCache() {
  clearFeatureCaches()
}
