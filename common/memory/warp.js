/**
 * @file 任意传送 / 地图核心 / 任意门实现。
 * @description
 * 提供遇境路牌定位、地图核心搜索、地图 ID 解析、任意门结构体定位与字符串写入能力。
 * 全部特征值、偏移与特征码表来自 `config/warp.config.js`。
 */

import { getPtr, writeSafe, waitForOffsetsReady } from '../core/h5gg.js'
import { setAddr } from '../core/addressRegistry.js'
import { map_point, mapIdToName, zhAlias } from '../coordinate/mapPoint.js'
import { speedLoop, stopSpeedLoop } from './energy.js'
import { readMapName } from '../core/strReader.js'
import { getPlayerXAddrSync } from '../coordinate/coordRunner.js'
import {
  WARP_SIGN_CONFIG,
  WARP_EXECUTE_CONFIG,
  MAP_CORE_CONFIG,
  ANYDOOR_CONFIG,
  AD_MAP_SIGNATURES,
  AD_MAP_NAMES,
  WARP_TEXT
} from '../../config/warp.config.js'

// ================= 通用 =================
/** @type {?number} 遇境路牌地址缓存 */
let warpCsdz = null
/** @type {number} 传送前光翼数量备份 */
let originalWing = 0

/**
 * 将字符串前 4 个字符按小端序转换为 U32 数值。
 * @private
 * @param {string} str 输入字符串。
 * @returns {number} U32 数值。
 */
function strToHexLE(str) {
  const prefix = str.substring(0, WARP_SIGN_CONFIG.strPartLen)
  let hex = 0
  for (let i = 0; i < WARP_SIGN_CONFIG.strPartLen; i++) {
    const c = i < prefix.length ? prefix.charCodeAt(i) : 0
    hex |= (c & 0xFF) << (8 * i)
  }
  return hex >>> 0
}

/**
 * 向路牌地址写入字符串（以 0 填充后写入）。
 * @private
 * @param {number} addr 目标地址。
 * @param {string} str 字符串。
 * @param {number} [maxLen=32] 最大长度。
 * @returns {boolean} 是否成功。
 */
function writeWarpSign(addr, str, maxLen = WARP_SIGN_CONFIG.defaultMaxLen) {
  if (!addr || addr <= 0) return false
  const s = String(str || '')
  if (!s) return false
  try {
    for (let i = 0; i < maxLen; i++) {
      h5gg.setValue('0x' + (addr + i).toString(16), 0, WARP_SIGN_CONFIG.writeType)
    }
    const n = Math.min(s.length, maxLen - 1)
    for (let i = 0; i < n; i++) {
      h5gg.setValue('0x' + (addr + i).toString(16), s.charCodeAt(i), WARP_SIGN_CONFIG.writeType)
    }
    h5gg.setValue('0x' + (addr + n).toString(16), 0, WARP_SIGN_CONFIG.writeType)
    return true
  } catch (e) {
    console.error(WARP_TEXT.signWriteError, e)
    return false
  }
}

/**
 * 读取 U32 并格式化为 8 位大写十六进制字符串。
 * @param {number} addrNum 目标地址。
 * @returns {string|null} 例如 `0x646E6143`，读取失败返回 null。
 */
export function readHexU32(addrNum) {
  if (!addrNum || addrNum <= 0) return null
  try {
    const addrStr = '0x' + addrNum.toString(16)
    const raw = h5gg.getValue(addrStr, WARP_SIGN_CONFIG.readType)
    const num = Number(raw)
    if (!Number.isFinite(num)) return null
    return '0x' + (num >>> 0).toString(16).toUpperCase().padStart(8, '0')
  } catch (e) {
    return null
  }
}

/**
 * 查找并缓存遇境路牌地址。
 * @private
 * @returns {Promise<number|null>} 路牌地址。
 */
async function findWarpCsdz() {
  if (warpCsdz) {
    const hex = readHexU32(warpCsdz)
    if (hex === WARP_SIGN_CONFIG.expectedHex) return warpCsdz
    warpCsdz = null
  }

  h5gg.clearResults()
  h5gg.searchNumber(
    WARP_SIGN_CONFIG.featureI32,
    'I32',
    WARP_SIGN_CONFIG.searchFrom,
    WARP_SIGN_CONFIG.searchTo
  )
  const count = h5gg.getResultsCount()

  if (!count) {
    h5gg.clearResults()
    return null
  }

  const results = h5gg.getResults(count) || []

  for (let i = 0; i < results.length; i++) {
    const item = results[i]
    if (!item || !item.address) continue
    const candidate = Number(item.address) + WARP_SIGN_CONFIG.candidateOffset
    const hex = readHexU32(candidate)
    if (hex === WARP_SIGN_CONFIG.expectedHex) {
      warpCsdz = candidate
      console.log(
        WARP_TEXT.prefix + ' ✅ 路牌地址有效: 0x' + candidate.toString(16) +
        ' (' + hex + ')，第 ' + (i + 1) + '/' + results.length + ' 条'
      )
      h5gg.clearResults()
      return warpCsdz
    }
  }

  warpCsdz = null
  h5gg.clearResults()
  return null
}

/**
 * 根据英文关卡名或中文名查找地图 I32 ID。
 * @private
 * @param {string} engName 英文关卡名。
 * @param {string} [zhName] 中文名。
 * @returns {number|null} 地图 I32 ID。
 */
function findMapI32ByName(engName, zhName) {
  const cfg = map_point()
  const table = cfg.rycs_id || {}

  for (const key in table) {
    if (table[key].name === engName) return Number(key)
  }

  if (zhName) {
    const stdZh = zhAlias[zhName] || zhName
    const zhToI32 = {}
    for (const [i32, zh] of Object.entries(mapIdToName)) zhToI32[zh] = i32
    if (zhToI32[stdZh] !== undefined) return Number(zhToI32[stdZh])
  }

  return null
}

/** @type {boolean} 是否正在执行地图传送 */
let warping = false

/**
 * 将指针原始值转换为安全的 BigInt 地址。
 * @private
 * @param {*} raw 原始指针值。
 * @returns {bigint|null} BigInt 地址。
 */
function toSafeBigIntPtr(raw) {
  if (raw === null || raw === undefined) return null
  let v
  try {
    if (typeof raw === 'bigint') {
      v = raw
    } else if (typeof raw === 'number') {
      if (!Number.isFinite(raw)) return null
      v = BigInt(Math.trunc(raw))
    } else if (typeof raw === 'string') {
      const s = raw.trim()
      if (!s) return null
      v = s.startsWith('0x') || s.startsWith('0X') ? BigInt(s) : BigInt(s)
    } else {
      return null
    }
  } catch (e) {
    return null
  }
  if (v < WARP_EXECUTE_CONFIG.rwdzMinPtr) return null
  return v
}

/**
 * 同步获取人物坐标地址（BigInt）。
 * @private
 * @returns {bigint|null} 人物地址。
 */
function getRwdzBigSync() {
  const xAddr = getPlayerXAddrSync()
  if (!xAddr || xAddr <= 0) return null
  return toSafeBigIntPtr(xAddr)
}

/**
 * 通过路牌传送指令切换到目标地图。
 * @param {string} targetMapId 目标地图英文名（或中文名）。
 * @param {string} [targetZhName] 目标地图中文名（用于兜底匹配）。
 * @returns {Promise<{success: boolean, reason?: string, message?: string, lastMapI32?: number}>} 传送结果。
 */
export async function executeWarp(targetMapId, targetZhName) {
  if (warping) return { success: false, reason: 'busy' }

  const targetMapI32 = findMapI32ByName(targetMapId, targetZhName)
  if (targetMapI32 === null) {
    uni.showToast({ icon: 'none', title: WARP_TEXT.executeUnknownMap + targetMapId })
    return { success: false, reason: 'unknown-map' }
  }

  warping = true
  try {
    if (!await initMapCore()) throw new Error(WARP_TEXT.executeInitFailed)
    const csAddress = await findWarpCsdz()
    if (!csAddress) throw new Error(WARP_TEXT.executeSignMissing)

    setAddr('warpCsdz', csAddress, { type: 'HEX' })

    const rwdzBig = getRwdzBigSync()
    if (!rwdzBig) throw new Error(WARP_TEXT.executeRwdzInvalid)

    const mapIdHit = await adResolveMapIdAddr(rwdzBig)
    if (!mapIdHit) throw new Error(WARP_TEXT.executeMapIdMissing)
    const mapIdAddrHex = mapIdHit.addrHex

    const currentMapI32 = mapIdHit.value
    setAddr('mapId', mapIdAddrHex, { type: 'I32', value: currentMapI32 })

    uni.showToast({ icon: 'none', title: WARP_TEXT.executeCurrentMapPrefix + currentMapI32 })

    if (currentMapI32 === targetMapI32) {
      uni.showToast({ icon: 'none', title: WARP_TEXT.executeAlreadyThere })
      return { success: true, reason: 'already-there' }
    }

    const wingAddr = await getPtr(WARP_EXECUTE_CONFIG.wingKey)
    if (wingAddr) {
      originalWing = Number(h5gg.getValue('0x' + wingAddr.toString(16), WARP_EXECUTE_CONFIG.wingType))
    }

    writeWarpSign(csAddress, targetMapId, WARP_SIGN_CONFIG.defaultMaxLen)

    if (wingAddr) writeSafe(wingAddr, 0, WARP_EXECUTE_CONFIG.wingType)
    await speedLoop(true, WARP_EXECUTE_CONFIG.speedValue)

    const result = await new Promise(resolve => {
      let tries = 0
      const MAX_TRIES = WARP_EXECUTE_CONFIG.maxTries
      const timer = setInterval(() => {
        tries++
        const cur = Number(h5gg.getValue(mapIdAddrHex, WARP_EXECUTE_CONFIG.mapIdType))
        if (cur === targetMapI32) {
          clearInterval(timer)
          resolve({ success: true })
        } else if (tries >= MAX_TRIES) {
          clearInterval(timer)
          resolve({ success: false, reason: 'timeout', lastMapI32: cur })
        }
      }, WARP_EXECUTE_CONFIG.pollIntervalMs)
    })

    if (wingAddr) writeSafe(wingAddr, originalWing, WARP_EXECUTE_CONFIG.wingType)
    writeWarpSign(csAddress, WARP_SIGN_CONFIG.restoreCode, WARP_SIGN_CONFIG.defaultMaxLen)
    stopSpeedLoop()

    return result
  } catch (e) {
    try {
      writeSafe(await findWarpCsdz(), strToHexLE(WARP_SIGN_CONFIG.restoreCode), WARP_EXECUTE_CONFIG.writeType)
    } catch (_) {}
    stopSpeedLoop()
    uni.showToast({ icon: 'none', title: WARP_TEXT.executeFailed })
    return { success: false, reason: 'error', message: e.message }
  } finally {
    warping = false
  }
}

/**
 * 清除路牌地址缓存。
 * @returns {void}
 */
export function clearWarpAddr() {
  warpCsdz = null
}

// ================= 地图核心 =================
/** @type {?number} 地图核心地址缓存 */
let mapCoreAddr = null
/** @type {?number|string} 当前地图 ID 地址缓存 */
let currentMapIdAddr = null

/**
 * 初始化地图核心地址。
 * @returns {Promise<boolean>} 是否初始化成功。
 */
export async function initMapCore() {
  if (mapCoreAddr && currentMapIdAddr) {
    try {
      const testMapId = Number(h5gg.getValue(currentMapIdAddr, MAP_CORE_CONFIG.mapIdType))
      if (Number.isFinite(testMapId)) return true
    } catch (e) {}
  }

  h5gg.clearResults()
  h5gg.searchNumber(MAP_CORE_CONFIG.featureI64, 'I64', MAP_CORE_CONFIG.searchFrom, MAP_CORE_CONFIG.searchTo)
  const count = h5gg.getResultsCount()
  if (count === 0) {
    h5gg.clearResults()
    return false
  }

  const results = h5gg.getResults(count)
  let foundBlock = false

  for (const item of results) {
    const blockBaseAddr = item.address - MAP_CORE_CONFIG.blockOffset
    const checkAddr = '0x' + blockBaseAddr.toString(16)
    const blockValue = Number(h5gg.getValue(checkAddr, 'I32'))

    if (blockValue === MAP_CORE_CONFIG.blockValue) {
      mapCoreAddr = blockBaseAddr - MAP_CORE_CONFIG.coreOffset
      currentMapIdAddr = '0x' + (mapCoreAddr + MAP_CORE_CONFIG.mapIdOffset).toString(16)
      foundBlock = true
      setAddr(MAP_CORE_CONFIG.addrKey, mapCoreAddr, { type: MAP_CORE_CONFIG.addrType })
      console.log(`${MAP_CORE_CONFIG.logPrefix} 初始化成功！核心地址: 0x${mapCoreAddr.toString(16)}, 地图ID地址: ${currentMapIdAddr}`)
      break
    }
  }

  h5gg.clearResults()

  if (!foundBlock) {
    console.error(`${MAP_CORE_CONFIG.logPrefix} 未找到有效的数据块，初始化失败。`)
    mapCoreAddr = null
    currentMapIdAddr = null
    return false
  }

  return true
}

/**
 * 清除地图核心地址缓存。
 * @returns {void}
 */
export function clearMapCore() {
  mapCoreAddr = null
  currentMapIdAddr = null
}

// ============================================================
// 任意门（AnyDoor）实现
// ============================================================
const AD_MAP_ID_SIGNED = new Set(Object.keys(AD_MAP_NAMES).map(Number))
const AD_MAP_ID_UNSIGNED = new Set(Object.keys(AD_MAP_NAMES).map(k => Number(k) >>> 0))

/**
 * 判断数值是否为已知地图 ID（兼容有符号与无符号读取）。
 * @private
 * @param {number} v 地图 ID 值。
 * @returns {boolean} 是否为地图 ID。
 */
function adIsMapIdValue(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return false
  return AD_MAP_ID_SIGNED.has(v) || AD_MAP_ID_UNSIGNED.has(v >>> 0)
}

/** @type {?number} 任意门结构体基址 */
let adRymAddr = null
/** @type {?number} 任意门主结构地址 */
let adRym = null
/** @type {?number} 地图英文名地址 */
let adLevelLoc = null
/** @type {?number} 任意门字符串地址 */
let adStrAddr = null
/** @type {?number} 标志 1 地址 */
let adFlag1Addr = null
/** @type {?number} 标志 2 地址 */
let adFlag2Addr = null
/** @type {boolean} 是否已初始化 */
let adInited = false
/** @type {?number} 当前来源地图 ID */
let adCurrentMapId = null
/** @type {?number} 地图 ID 相对 rwdz 的偏移缓存 */
let adMapIdOffset = null

/**
 * 从 rwdz 向后搜索已知地图 ID，找不到时使用固定偏移兜底。
 * @private
 * @param {bigint} rwdzBig 人物坐标地址（BigInt）。
 * @returns {{addrHex: string, value: number, offset: number, isFallback?: boolean}|null} 命中信息。
 */
function adScanMapId(rwdzBig) {
  if (typeof rwdzBig !== 'bigint') return null

  const startAddr = Number(rwdzBig)
  const startHex = '0x' + startAddr.toString(16)
  const endHex = '0x' + (startAddr + ANYDOOR_CONFIG.mapIdScanMaxBytes).toString(16)
  const candidates = Object.keys(AD_MAP_SIGNATURES)

  try {
    console.log(`${WARP_TEXT.anyDoorPrefix} 开始从 rwdz 搜索地图 ID: ${startHex} ~ ${endHex}`)

    for (let i = 0; i < candidates.length; i++) {
      const val = candidates[i]
      h5gg.clearResults()
      h5gg.searchNumber(val, 'I32', startHex, endHex)
      const count = h5gg.getResultsCount()

      if (count > 0) {
        const results = h5gg.getResults(count)
        h5gg.clearResults()
        const addr = Number(results[0].address)
        console.log(`${WARP_TEXT.anyDoorPrefix} ✅ 命中地图 ID: ${val} 地址: 0x${addr.toString(16)}`)
        return {
          addrHex: '0x' + addr.toString(16),
          value: Number(val),
          offset: addr - startAddr
        }
      }
    }
    h5gg.clearResults()

    console.warn(`${WARP_TEXT.anyDoorPrefix} 区间内未找到，使用固定偏移 ${ANYDOOR_CONFIG.mapIdFixedOffset} 兜底`)
    const fallbackAddr = startAddr + ANYDOOR_CONFIG.mapIdFixedOffset
    const fallbackHex = '0x' + fallbackAddr.toString(16)

    let v = 0
    try {
      v = Number(h5gg.getValue(fallbackHex, 'I32'))
      console.log(`${WARP_TEXT.anyDoorPrefix} 兜底地址 0x${fallbackAddr.toString(16)} 读出值: ${v}`)
    } catch (e) {
      console.error(WARP_TEXT.anyDoorPrefix + ' 读兜底地址异常:', e)
    }

    return {
      addrHex: fallbackHex,
      value: v,
      offset: ANYDOOR_CONFIG.mapIdFixedOffset,
      isFallback: true
    }
  } catch (e) {
    console.error(WARP_TEXT.anyDoorPrefix + ' 搜索异常:', e)
    try { h5gg.clearResults() } catch (_) {}
    return null
  }
}

/**
 * 解析当前地图 ID 地址（缓存偏移优先，否则重新扫描）。
 * @private
 * @param {bigint} rwdzBig 人物坐标地址。
 * @returns {Promise<{addrHex: string, value: number, offset: number, cached?: boolean, isFallback?: boolean}|null>} 地图 ID 信息。
 */
async function adResolveMapIdAddr(rwdzBig) {
  if (typeof rwdzBig !== 'bigint') return null
  console.log(WARP_TEXT.anyDoorPrefix + ' rwdz=0x' + rwdzBig.toString(16))

  if (adMapIdOffset !== null && adMapIdOffset >= 0) {
    const target = rwdzBig + BigInt(adMapIdOffset)
    const addrHex = '0x' + target.toString(16)
    let v
    try {
      v = Number(h5gg.getValue(addrHex, 'I32'))
    } catch (e) {
      v = NaN
    }
    if (adIsMapIdValue(v) || adMapIdOffset === ANYDOOR_CONFIG.mapIdFixedOffset) {
      return { addrHex, value: v, offset: adMapIdOffset, cached: true }
    }
  }

  adMapIdOffset = null

  const hit = adScanMapId(rwdzBig)
  if (hit) {
    adMapIdOffset = hit.offset
    return hit
  }

  return null
}

/**
 * 读取当前地图信息。
 * @private
 * @returns {Promise<{id: number|null, name: string, sig: string|null, addr?: string|null}>} 当前地图信息。
 */
async function adGetCurrentMap() {
  try {
    if (typeof waitForOffsetsReady === 'function') {
      await waitForOffsetsReady()
    }

    const rwdzBig = getRwdzBigSync()
    if (!rwdzBig) {
      return { id: null, name: '人物地址异常', sig: null }
    }

    const hit = await adResolveMapIdAddr(rwdzBig)
    if (!hit) {
      return { id: null, name: '未找到地图ID', sig: null, addr: null }
    }

    const mapIdAddrHex = hit.addrHex
    const curMapId = hit.value

    if (adIsMapIdValue(curMapId)) {
      setAddr('mapId', mapIdAddrHex, { type: 'I32' })
      setAddr('mapName', mapIdAddrHex, {
        type: 'STRING',
        derive: (getValueFn) => {
          const id = Number(getValueFn(mapIdAddrHex, 'I32'))
          return mapIdToName[String(id)] || ('未知(' + id + ')')
        }
      })
    }

    const sig = AD_MAP_SIGNATURES[String(curMapId)] || null
    return {
      id: curMapId,
      name: mapIdToName[String(curMapId)] || '未知',
      sig,
      addr: mapIdAddrHex
    }
  } catch (e) {
    console.error(WARP_TEXT.anyDoorPrefix + ' 读当前地图异常:', e)
    return { id: null, name: '读取异常', sig: null, addr: null }
  }
}

/**
 * 向地址写入任意门关卡字符串（清空 → 写入 → 补 0）。
 * @private
 * @param {number} addr 地址。
 * @param {string} str 字符串。
 * @returns {boolean} 是否成功。
 */
function adWriteString(addr, str) {
  if (!addr || addr <= 0) return false
  const s = String(str || '')
  if (!s) return false
  try {
    for (let i = 0; i < ANYDOOR_CONFIG.strClearLen; i++) {
      h5gg.setValue('0x' + (addr + i).toString(16), 0, ANYDOOR_CONFIG.byteType)
    }
    const limit = s.substring(0, ANYDOOR_CONFIG.strMaxLen)
    for (let i = 0; i < limit.length; i++) {
      h5gg.setValue('0x' + (addr + i).toString(16), limit.charCodeAt(i) & 0xFF, ANYDOOR_CONFIG.byteType)
    }
    h5gg.setValue('0x' + (addr + limit.length).toString(16), 0, ANYDOOR_CONFIG.byteType)
    return true
  } catch (e) {
    console.error(WARP_TEXT.anyDoorScanError, e)
    return false
  }
}

/**
 * 从地址读取任意门关卡字符串。
 * @private
 * @param {number} addr 地址。
 * @returns {string} 读取结果；失败返回空字符串。
 */
function adReadString(addr) {
  if (!addr || addr <= 0) return ''
  try {
    const raw = []
    for (let i = 0; i < ANYDOOR_CONFIG.strClearLen; i++) {
      raw.push(Number(h5gg.getValue('0x' + (addr + i).toString(16), ANYDOOR_CONFIG.byteType)))
    }
    let start = -1
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] >= 0x20 && raw[i] <= 0x7E) {
        start = i
        break
      }
    }
    if (start < 0) return ''
    let out = ''
    for (let i = start; i < raw.length; i++) {
      const b = raw[i]
      if (b === 0 || b < 0x20 || b > 0x7E) break
      out += String.fromCharCode(b)
    }
    return out
  } catch (e) {}
  return ''
}

/**
 * 根据特征码全局搜索任意门结构体并缓存各级地址。
 * @private
 * @param {string} searchValue 特征码。
 * @returns {boolean} 是否定位成功。
 */
function adLocateBySig(searchValue) {
  if (!searchValue) return false
  try {
    h5gg.clearResults()
    console.log(`${WARP_TEXT.anyDoorPrefix} 用特征码 ${searchValue} 全局搜索结构体...`)
    h5gg.searchNumber(searchValue, 'I32', ANYDOOR_CONFIG.searchFrom, ANYDOOR_CONFIG.searchTo)
    const count = h5gg.getResultsCount()
    if (!count) {
      console.warn(`${WARP_TEXT.anyDoorPrefix} 特征码 ${searchValue} 搜索不到`)
      h5gg.clearResults()
      return false
    }
    const results = h5gg.getResults(count) || []
    h5gg.clearResults()

    let chosen = null
    for (let i = 0; i < results.length; i++) {
      const baseAddr = Number(results[i].address)
      if (!baseAddr || baseAddr <= 0) continue

      const testStr = baseAddr + ANYDOOR_CONFIG.viaNameOffset + ANYDOOR_CONFIG.strOffset
      let sample = ''
      try {
        const raw = []
        for (let j = 0; j < ANYDOOR_CONFIG.strClearLen; j++) {
          raw.push(Number(h5gg.getValue('0x' + (testStr + j).toString(16), ANYDOOR_CONFIG.byteType)))
        }
        let start = -1
        for (let j = 0; j < raw.length; j++) {
          if (raw[j] >= 0x20 && raw[j] <= 0x7E) {
            start = j
            break
          }
        }
        if (start >= 0) {
          for (let j = start; j < raw.length; j++) {
            const b = raw[j]
            if (b === 0 || b < 0x20 || b > 0x7E) break
            sample += String.fromCharCode(b)
          }
        }
      } catch (e) {
        continue
      }

      const isMapName = ANYDOOR_CONFIG.namePattern.test(sample)
      if (isMapName) {
        chosen = { baseAddr, sample }
        break
      }
    }

    if (!chosen) {
      console.warn(`${WARP_TEXT.anyDoorPrefix} 特征码 ${searchValue} 没找到有效结构体`)
      return false
    }

    adRymAddr = chosen.baseAddr
    adRym = chosen.baseAddr + ANYDOOR_CONFIG.viaNameOffset
    adLevelLoc = adRymAddr + ANYDOOR_CONFIG.levelLocOffset
    adStrAddr = adRym + ANYDOOR_CONFIG.strOffset
    adFlag1Addr = adRym + ANYDOOR_CONFIG.flag1Offset
    adFlag2Addr = adRym + ANYDOOR_CONFIG.flag2Offset

    console.log(`${WARP_TEXT.anyDoorPrefix} ✅ 结构体定位成功: baseAddr=0x${chosen.baseAddr.toString(16)}, str="${chosen.sample}"`)
    return true
  } catch (e) {
    console.error(WARP_TEXT.anyDoorPrefix + ' 特征码搜索异常:', e)
    try { h5gg.clearResults() } catch (_) {}
    return false
  }
}

/**
 * 定位任意门结构体（先解析地图 ID，再用对应特征码搜索）。
 * @private
 * @returns {Promise<boolean>} 是否成功。
 */
async function adLocateAnyDoorStruct() {
  const rwdzBig = getRwdzBigSync()
  if (!rwdzBig) {
    console.warn(WARP_TEXT.anyDoorPrefix + ' 结构体定位时 coordRunner 同步定位失败')
    return false
  }

  const hit = await adResolveMapIdAddr(rwdzBig)
  if (!hit) {
    console.warn(WARP_TEXT.anyDoorPrefix + ' 无法获取地图 ID')
    return false
  }

  const curMapId = hit.value
  console.log(`${WARP_TEXT.anyDoorPrefix} 当前地图 ID: ${curMapId}`)

  const sig = AD_MAP_SIGNATURES[String(curMapId)]
  if (!sig) {
    console.warn(`${WARP_TEXT.anyDoorPrefix} mapId ${curMapId} 没有对应的特征码，无法定位结构体`)
    return false
  }
  console.log(`${WARP_TEXT.anyDoorPrefix} mapId ${curMapId} 对应的特征码: ${sig}`)

  return adLocateBySig(sig)
}

/**
 * 初始化任意门（缓存有效直接返回，否则重新定位结构体）。
 * @returns {Promise<boolean>} 是否初始化成功。
 */
export async function initAnyDoor() {
  if (adInited && adRym && adStrAddr) {
    try {
      Number(h5gg.getValue('0x' + adFlag1Addr.toString(16), 'I32'))
      return true
    } catch (e) {
      console.warn(WARP_TEXT.anyDoorPrefix + ' 缓存地址失效，需要重新搜索')
      adInited = false
    }
  }

  const cur = await adGetCurrentMap()
  if (!cur.id) {
    console.warn(WARP_TEXT.anyDoorPrefix + ' 无法读取当前地图，初始化失败')
    return false
  }
  console.log(WARP_TEXT.anyDoorPrefix + ' 当前地图: ' + cur.name + ' (I32=' + cur.id + ')' + ', 地址= ' + (cur.addr || '未知'))

  const ok = await adLocateAnyDoorStruct()
  adInited = ok
  if (ok) {
    adCurrentMapId = cur?.id
    setAddr('任意门特征码', adRymAddr, { type: 'I32' })
    setAddr('任意门字符串', adStrAddr, { type: 'STR' })
    console.log(WARP_TEXT.anyDoorPrefix + ' 缓存成功，来源地图: ' + cur?.name)
    const strRaw = readMapName('0x' + (adLevelLoc).toString(16))
    setAddr('levelLoc', adLevelLoc, { type: 'STR', value: strRaw })
  }
  return ok
}

/**
 * 通过任意门传送到目标关卡。
 * @param {string} code 关卡英文名（如 `CandleSpace`）。
 * @returns {Promise<{success: boolean, reason?: string, writtenCode?: string, flag1?: number, flag2?: number, message?: string, maxLen?: number, input?: number}>} 执行结果。
 */
export async function goMapAnyDoor(code) {
  if (!code || typeof code !== 'string') {
    return { success: false, reason: 'bad-arg' }
  }
  if (!ANYDOOR_CONFIG.codePattern.test(code)) {
    return { success: false, reason: 'bad-code' }
  }
  if (code.length > ANYDOOR_CONFIG.strMaxLen) {
    return { success: false, reason: 'code-too-long', maxLen: ANYDOOR_CONFIG.strMaxLen, input: code.length }
  }

  if (!await initAnyDoor()) {
    return { success: false, reason: 'init-failed' }
  }

  try {
    const before = adReadString(adStrAddr)
    console.log(WARP_TEXT.anyDoorPrefix + ' 写前字符串="' + before + '"')

    if (!adWriteString(adStrAddr, code)) {
      return { success: false, reason: 'write-string-failed' }
    }
    const afterWrite = adReadString(adStrAddr)
    console.log(WARP_TEXT.anyDoorPrefix + ' 写后立即读="' + afterWrite + '" (期望="' + code + '")')

    if (afterWrite !== code) {
      console.warn(WARP_TEXT.anyDoorPrefix + ' ⚠️ 写后读回不匹配，继续写标志...')
    }

    const addr1Hex = '0x' + adFlag1Addr.toString(16)
    const addr2Hex = '0x' + adFlag2Addr.toString(16)
    h5gg.setValue(addr2Hex, ANYDOOR_CONFIG.flag2Value, 'I32')
    h5gg.setValue(addr1Hex, ANYDOOR_CONFIG.flag1Value, 'I32')

    const f1 = Number(h5gg.getValue(addr1Hex, 'I32'))
    const f2 = Number(h5gg.getValue(addr2Hex, 'I32'))
    console.log(WARP_TEXT.anyDoorPrefix + ' 标志回读: flag1=' + f1 + ', flag2=' + f2)

    return { success: true, writtenCode: afterWrite, flag1: f1, flag2: f2 }
  } catch (e) {
    console.error(WARP_TEXT.anyDoorPrefix + ' goMapAnyDoor 异常:', e)
    return { success: false, reason: 'exception', message: e.message }
  }
}

/**
 * 仅写入任意门关卡字符串（不触发标志）。
 * @param {string} code 关卡英文名。
 * @returns {boolean} 是否写入成功。
 */
export function writeAnyDoorCode(code) {
  if (!adInited || !adStrAddr) return false
  return adWriteString(adStrAddr, code)
}

/**
 * 触发任意门（写入两个标志）。
 * @returns {boolean} 是否成功。
 */
export function triggerAnyDoor() {
  if (!adInited || !adFlag1Addr || !adFlag2Addr) return false
  try {
    h5gg.setValue('0x' + adFlag2Addr.toString(16), ANYDOOR_CONFIG.flag2Value, 'I32')
    h5gg.setValue('0x' + adFlag1Addr.toString(16), ANYDOOR_CONFIG.flag1Value, 'I32')
    return true
  } catch (e) {
    return false
  }
}

/**
 * 读取当前任意门关卡字符串。
 * @returns {string} 当前字符串。
 */
export function readCurrentAnyDoorCode() {
  if (!adInited || !adStrAddr) return ''
  return adReadString(adStrAddr)
}

/**
 * 获取任意门缓存状态。
 * @returns {{inited: boolean, hasCache: boolean, sourceMapId: number|null, sourceMapName: string|null}} 状态信息。
 */
export function getAnyDoorCacheStatus() {
  return {
    inited: adInited,
    hasCache: !!(adInited && adRym && adStrAddr),
    sourceMapId: adCurrentMapId,
    sourceMapName: adCurrentMapId != null
      ? (AD_MAP_NAMES[String(adCurrentMapId)] || mapIdToName[String(adCurrentMapId)] || String(adCurrentMapId))
      : null
  }
}

/**
 * 清除任意门缓存。
 * @returns {void}
 */
export function clearAnyDoorCache() {
  adRym = null
  adStrAddr = null
  adFlag1Addr = null
  adFlag2Addr = null
  adInited = false
  adCurrentMapId = null
  adMapIdOffset = null
}

/**
 * 清理传送模块的全部缓存（供统一缓存清理入口调用）。
 * @returns {void}
 */
export function clearWarpCaches() {
  warpCsdz = null
  mapCoreAddr = null
  currentMapIdAddr = null
  clearAnyDoorCache()
}
