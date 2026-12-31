/**
 * @file 指针链导入解析与稳定性验证。
 * @description
 * 支持两种文本格式：
 * - 格式 B：`[12] Schema=2 ... Path: [Sky-iOS-Gold+0x54A3B48] -> +0xC48 -> ...`
 * - 格式 A：`Sky-iOS-Gold+0x529E8D0+0x1300+0x6C44`
 */

import { POINTER_IMPORTER_CONFIG, POINTER_IMPORTER_TEXT } from '../../config/pointerImporter.config.js'

/**
 * 解析结果条目。
 * @typedef {Object} ParsedChain
 * @property {number} baseNum 基址数值。
 * @property {string} baseHex 规范化的基址十六进制字符串（大写）。
 * @property {Array<number>} offsetNums 偏移数值列表。
 * @property {Array<string>} offsetHexes 规范化后的偏移十六进制字符串列表。
 * @property {number} seq 序号。
 * @property {string} raw 原始行文本。
 */

/**
 * 十六进制字符串转数字（安全版）。
 * @private
 * @param {string} str 十六进制文本（可带 0x 前缀）。
 * @returns {number} 数值；非法时返回 NaN。
 */
function hexToNum(str) {
  if (str === undefined || str === null) return NaN
  const s = String(str).trim().replace(POINTER_IMPORTER_CONFIG.hexPrefixPattern, '')
  if (!POINTER_IMPORTER_CONFIG.hexPattern.test(s)) return NaN
  return parseInt(s, 16)
}

/**
 * 统一构造解析结果并校验数值范围。
 * @private
 * @param {string} moduleKey 模块名。
 * @param {string} baseHex 基址十六进制文本。
 * @param {Array<string>} offsetHexes 偏移十六进制文本列表。
 * @param {number} seq 序号。
 * @param {string} raw 原始行。
 * @returns {ParsedChain|null} 解析结果。
 */
function buildResult(moduleKey, baseHex, offsetHexes, seq, raw) {
  const baseNum = hexToNum(baseHex)
  if (!Number.isFinite(baseNum) || baseNum > Number.MAX_SAFE_INTEGER) return null
  const offsetNums = offsetHexes.map(hexToNum)
  if (offsetNums.some(n => !Number.isFinite(n) || n > Number.MAX_SAFE_INTEGER)) return null

  return {
    baseNum,
    baseHex: '0x' + baseNum.toString(16).toUpperCase(),
    offsetNums,
    offsetHexes: offsetNums.map(n => '0x' + n.toString(16).toUpperCase()),
    seq,
    raw
  }
}

/**
 * 解析格式 B 的单行文本。
 * @private
 * @param {string} line 行文本。
 * @param {string} moduleKey 模块名。
 * @returns {ParsedChain|null} 解析结果。
 */
function parseFormatB(line, moduleKey) {
  const seqMatch = line.match(POINTER_IMPORTER_CONFIG.seqPattern)
  const seq = seqMatch ? parseInt(seqMatch[1], 10) : 0

  const pathIdx = line.indexOf(POINTER_IMPORTER_CONFIG.pathMarker)
  if (pathIdx === -1) return null
  const pathStr = line.slice(pathIdx + POINTER_IMPORTER_CONFIG.pathMarker.length).trim()
  const segments = pathStr.split('->').map(s => s.trim())
  if (segments.length < 2) return null

  const firstSeg = segments[0]
  const lb = firstSeg.indexOf('[')
  const rb = firstSeg.lastIndexOf(']')
  if (lb === -1 || rb === -1) return null

  const inner = firstSeg.slice(lb + 1, rb)
  const plusIdx = inner.lastIndexOf('+')
  if (plusIdx === -1) return null

  const modName = inner.slice(0, plusIdx).trim()
  const baseHex = inner.slice(plusIdx + 1).trim()
  if (modName !== moduleKey) return null

  const offsetHexes = []
  for (let i = 1; i < segments.length; i++) {
    let seg = segments[i]
    if (seg.startsWith('+')) seg = seg.slice(1)
    seg = seg.trim()
    if (seg) offsetHexes.push(seg)
  }

  return buildResult(moduleKey, baseHex, offsetHexes, seq, line)
}

/**
 * 解析格式 A 的单行文本。
 * @private
 * @param {string} line 行文本。
 * @param {string} moduleKey 模块名。
 * @param {number} seq 自动序号。
 * @returns {ParsedChain|null} 解析结果。
 */
function parseFormatA(line, moduleKey, seq) {
  const trimmed = line.trim()
  if (!trimmed) return null
  if (trimmed.indexOf(moduleKey + '+') !== 0) return null

  const rest = trimmed.slice(moduleKey.length)
  if (!rest.startsWith('+')) return null

  const parts = rest.split('+').map(s => s.trim()).filter(Boolean)
  if (parts.length < 2) return null

  for (const p of parts) {
    if (!POINTER_IMPORTER_CONFIG.prefixedHexPattern.test(p)) return null
  }

  const baseHex = parts[0]
  const offsetHexes = parts.slice(1)
  return buildResult(moduleKey, baseHex, offsetHexes, seq, line)
}

/**
 * 解析单行（兼容旧调用：默认按格式 B 解析）。
 * @param {string} line 行文本。
 * @param {string} moduleKey 模块名。
 * @returns {ParsedChain|null} 解析结果。
 */
export function parseOneLine(line, moduleKey) {
  return parseFormatB(line, moduleKey)
}

/**
 * 从完整文本中解析所有匹配行（自动识别格式 A / B，并去重）。
 * @param {string} text 文件文本。
 * @param {string} [moduleKey='Sky-iOS-Gold'] 模块名。
 * @returns {Array<ParsedChain>} 去重后的解析结果。
 */
export function parseText(text, moduleKey = POINTER_IMPORTER_CONFIG.defaultModuleKey) {
  const results = []
  const lines = text.split(/\r?\n/)
  let autoSeq = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line) continue
    if (line.indexOf(moduleKey) === -1) continue

    let r = null
    if (line.indexOf(POINTER_IMPORTER_CONFIG.pathMarker) !== -1) {
      r = parseFormatB(line, moduleKey)
    }
    if (!r) {
      r = parseFormatA(line, moduleKey, ++autoSeq)
    }
    if (r) results.push(r)
  }

  const seen = new Set()
  const dedup = []
  for (const r of results) {
    const key = r.baseHex + '|' + r.offsetHexes.join('+')
    if (seen.has(key)) continue
    seen.add(key)
    dedup.push(r)
  }
  return dedup
}

/**
 * 统一转换为 UI 展示格式。
 * @param {ParsedChain} r 解析结果。
 * @returns {{baseNum: number, baseHex: string, offsetNums: Array<number>, offsetHexes: Array<string>, seq: number}} 展示结构。
 */
export function toChainPair(r) {
  return {
    baseNum: r.baseNum,
    baseHex: '0x' + r.baseNum.toString(16).toUpperCase(),
    offsetNums: r.offsetNums.slice(),
    offsetHexes: r.offsetNums.map(n => '0x' + n.toString(16).toUpperCase()),
    seq: r.seq
  }
}

/**
 * 判断地址是否在合法可读区间内。
 * @private
 * @param {number} n 地址数值。
 * @returns {boolean} 是否合法。
 */
function isValidAddr(n) {
  return Number.isFinite(n) &&
    n >= POINTER_IMPORTER_CONFIG.addrMin &&
    n <= POINTER_IMPORTER_CONFIG.addrMax
}

/**
 * 验证单条指针链是否仍然可解析。
 * @param {Object} h5ggRef H5GG 引用。
 * @param {{mainBase: number}} mainInfo 主模块信息。
 * @param {{baseNum: number, offsetNums: Array<number>}} item 待验证指针链。
 * @returns {boolean} 是否稳定可用。
 */
export function verifyChain(h5ggRef, mainInfo, item) {
  if (!h5ggRef || !mainInfo || !mainInfo.mainBase) return false
  let addr = Number(mainInfo.mainBase) + item.baseNum
  if (!isValidAddr(addr)) return false

  const chain = item.offsetNums
  try {
    for (let i = 0; i < chain.length - 1; i++) {
      const v = Number(h5ggRef.getValue('0x' + addr.toString(16), 'I64'))
      if (!isValidAddr(v)) return false
      addr = v + chain[i]
      if (!isValidAddr(addr)) return false
    }
    const finalV = Number(h5ggRef.getValue('0x' + addr.toString(16), 'I64'))
    if (!isValidAddr(finalV)) return false
    const finalAddr = finalV + chain[chain.length - 1]
    return isValidAddr(finalAddr)
  } catch (e) {
    return false
  }
}

/**
 * 批量筛选稳定可用的指针链。
 * @param {Array<Object>} items 待验证条目。
 * @param {Object|null} h5ggRef H5GG 引用。
 * @param {Function} getMainFn 获取主模块信息的函数。
 * @param {Function} [onProgress] 进度回调 `(done, total, item, ok) => void`。
 * @returns {Promise<Array<Object>>} 稳定条目列表。
 */
export async function filterStableChains(items, h5ggRef, getMainFn, onProgress) {
  const mainInfo = getMainFn && getMainFn()

  if (!mainInfo || !h5ggRef) {
    console.log(
      POINTER_IMPORTER_TEXT.skipVerifyLog,
      items.length,
      POINTER_IMPORTER_TEXT.skipVerifySuffix
    )
    if (onProgress) onProgress(items.length, items.length, null, true)
    return items.slice()
  }

  const stable = []
  const total = items.length

  for (let i = 0; i < total; i++) {
    const item = items[i]
    const ok = verifyChain(h5ggRef, mainInfo, item)
    if (ok) stable.push(item)

    if (onProgress) onProgress(i + 1, total, item, ok)
    await new Promise(r => setTimeout(r, POINTER_IMPORTER_CONFIG.verifyYieldMs))
  }

  return stable
}

/**
 * 检查文件头。
 * 宽松模式：返回 `{ ok, hasHeader }`，由调用方决定是否继续解析。
 * @param {string} text 文件文本。
 * @returns {{ok: boolean, hasHeader: boolean}} 校验结果。
 */
export function checkHeader(text) {
  if (!text) return { ok: false, hasHeader: false }
  const head = text.slice(0, POINTER_IMPORTER_CONFIG.headerSliceLength)
  const hasHeader = head.indexOf(POINTER_IMPORTER_CONFIG.requiredHeader) !== -1
  return { ok: true, hasHeader }
}
