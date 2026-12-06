// common/features/warp.js
// 任意传送 / 地图核心

import {
	getPtr,
	writeSafe,
	waitForOffsetsReady
} from '../h5gg.js'
import {
	setAddr
} from '../addressRegistry.js'
import {
	map_point,
	mapIdToName,
	zhAlias
} from '../getMapPoint.js'
import {
	speedLoop,
	stopSpeedLoop
} from './energy.js'
import {
	readMapName
} from '@/common/str-tool/strReader.js'
import {
	getPlayerXAddrSync
} from '../coordRunner.js'

// ================= 通用 =================
let warpCsdz = null
let originalWing = 0

function strToHexLE(str) {
	const prefix = str.substring(0, 4)
	let hex = 0
	for (let i = 0; i < 4; i++) {
		const c = i < prefix.length ? prefix.charCodeAt(i) : 0
		hex |= (c & 0xFF) << (8 * i)
	}
	return hex >>> 0
}

function writeWarpSign(addr, str, maxLen = 32) {
	if (!addr || addr <= 0) return false
	const s = String(str || '')
	if (!s) return false
	try {
		for (let i = 0; i < maxLen; i++) {
			h5gg.setValue('0x' + (addr + i).toString(16), 0, 'U8')
		}
		const n = Math.min(s.length, maxLen - 1)
		for (let i = 0; i < n; i++) {
			h5gg.setValue('0x' + (addr + i).toString(16), s.charCodeAt(i), 'U8')
		}
		h5gg.setValue('0x' + (addr + n).toString(16), 0, 'U8')
		return true
	} catch (e) {
		console.error('[传送] writeWarpSign 异常:', e)
		return false
	}
}

export function readHexU32(addrNum) {
	if (!addrNum || addrNum <= 0) return null
	try {
		const addrStr = '0x' + addrNum.toString(16)
		const raw = h5gg.getValue(addrStr, 'U32')
		const num = Number(raw)
		if (!Number.isFinite(num)) return null
		return '0x' + (num >>> 0).toString(16).toUpperCase().padStart(8, '0')
	} catch (e) {
		return null
	}
}

const WARPS_CSDZ_HEX = '0x646E6143'

async function findWarpCsdz() {
	if (warpCsdz) {
		const hex = readHexU32(warpCsdz)
		if (hex === WARPS_CSDZ_HEX) return warpCsdz
		warpCsdz = null
	}

	h5gg.clearResults()
	h5gg.searchNumber('1487508559', 'I32', '0x130000000', '0x200000000')
	const count = h5gg.getResultsCount()

	if (!count) {
		h5gg.clearResults()
		return null
	}

	const results = h5gg.getResults(count) || []

	for (let i = 0; i < results.length; i++) {
		const item = results[i]
		if (!item || !item.address) continue
		const candidate = Number(item.address) + 12
		const hex = readHexU32(candidate)
		if (hex === WARPS_CSDZ_HEX) {
			warpCsdz = candidate
			console.log('[传送] ✅ 路牌地址有效: 0x' + candidate.toString(16) +
				' (' + hex + ')，第 ' + (i + 1) + '/' + results.length + ' 条')
			h5gg.clearResults()
			return warpCsdz
		}
	}

	warpCsdz = null
	h5gg.clearResults()
	return null
}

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

let warping = false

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
	if (v < 0x10000000n) return null
	return v
}

function getRwdzBigSync() {
	const xAddr = getPlayerXAddrSync()
	if (!xAddr || xAddr <= 0) return null
	return toSafeBigIntPtr(xAddr)
}

export async function executeWarp(targetMapId, targetZhName) {
	if (warping) return { success: false, reason: 'busy' }

	const targetMapI32 = findMapI32ByName(targetMapId, targetZhName)
	if (targetMapI32 === null) {
		uni.showToast({ icon: 'none', title: '未知地图: ' + targetMapId })
		return { success: false, reason: 'unknown-map' }
	}

	warping = true
	try {
		if (!await initMapCore()) throw new Error('地图核心初始化失败')
		const csAddress = await findWarpCsdz()
		if (!csAddress) throw new Error('未找到遇境路牌地址')

		setAddr('warpCsdz', csAddress, { type: 'HEX' })

		const rwdzBig = getRwdzBigSync()
		if (!rwdzBig) throw new Error('人物地址无效（coordRunner 同步定位失败）')

		const mapIdHit = await adResolveMapIdAddr(rwdzBig)
		if (!mapIdHit) throw new Error('未能定位地图ID地址')
		const mapIdAddrHex = mapIdHit.addrHex

		const currentMapI32 = mapIdHit.value
		setAddr('mapId', mapIdAddrHex, { type: 'I32', value: currentMapI32 })

		uni.showToast({ icon: 'none', title: '当前地图ID' + currentMapI32 })

		if (currentMapI32 === targetMapI32) {
			uni.showToast({ icon: 'none', title: '已在目标地图' })
			return { success: true, reason: 'already-there' }
		}

		const wingAddr = await getPtr('gysl')
		if (wingAddr) {
			originalWing = Number(h5gg.getValue('0x' + wingAddr.toString(16), 'I32'))
		}

		writeWarpSign(csAddress, targetMapId, 32)

		if (wingAddr) writeSafe(wingAddr, 0, 'I32')
		await speedLoop(true, 10.0)

		const result = await new Promise(resolve => {
			let tries = 0
			const MAX_TRIES = 15
			const timer = setInterval(() => {
				tries++
				const cur = Number(h5gg.getValue(mapIdAddrHex, 'I32'))
				if (cur === targetMapI32) {
					clearInterval(timer)
					resolve({ success: true })
				} else if (tries >= MAX_TRIES) {
					clearInterval(timer)
					resolve({ success: false, reason: 'timeout', lastMapI32: cur })
				}
			}, 1000)
		})

		if (wingAddr) writeSafe(wingAddr, originalWing, 'I32')
		writeWarpSign(csAddress, 'CandleSpace', 32)
		stopSpeedLoop()

		return result
	} catch (e) {
		try {
			writeSafe(await findWarpCsdz(), strToHexLE('CandleSpace'), 'U32')
		} catch (_) {}
		stopSpeedLoop()
		uni.showToast({ icon: 'none', title: '传送失败' })
		return { success: false, reason: 'error', message: e.message }
	} finally {
		warping = false
	}
}

export function clearWarpAddr() {
	warpCsdz = null
}

// ================= 地图核心 =================
let mapCoreAddr = null
let currentMapIdAddr = null

export async function initMapCore() {
	if (mapCoreAddr && currentMapIdAddr) {
		try {
			const testMapId = Number(h5gg.getValue(currentMapIdAddr, 'I32'))
			if (Number.isFinite(testMapId)) return true
		} catch (e) {}
	}

	h5gg.clearResults()
	h5gg.searchNumber('3267887104', 'I64', '0x130000000', '0x180000000')
	const count = h5gg.getResultsCount()
	if (count === 0) {
		h5gg.clearResults()
		return false
	}

	const results = h5gg.getResults(count)
	let foundBlock = false

	for (const item of results) {
		const blockBaseAddr = item.address - 8
		const checkAddr = '0x' + blockBaseAddr.toString(16)
		const blockValue = Number(h5gg.getValue(checkAddr, 'I32'))

		if (blockValue === 1) {
			mapCoreAddr = blockBaseAddr - 48
			currentMapIdAddr = '0x' + (mapCoreAddr + 8849904).toString(16)
			foundBlock = true
			setAddr('mapCore', mapCoreAddr, { type: 'BASE' })
			console.log(`[地图核心] 初始化成功！核心地址: 0x${mapCoreAddr.toString(16)}, 地图ID地址: ${currentMapIdAddr}`)
			break
		}
	}

	h5gg.clearResults()

	if (!foundBlock) {
		console.error('[地图核心] 未找到有效的数据块，初始化失败。')
		mapCoreAddr = null
		currentMapIdAddr = null
		return false
	}

	return true
}

export function clearMapCore() {
	mapCoreAddr = null
	currentMapIdAddr = null
}

// ============================================================
// 任意门（AnyDoor）实现
// ============================================================
const AD_STR_OFFSET = 0x2C
const AD_FLAG1_OFFSET = 18420
const AD_FLAG2_OFFSET = 0x60
const AD_FLAG1_VALUE = 80
const AD_FLAG2_VALUE = -1
const AD_STR_CLEAR_LEN = 24
const AD_STR_MAX_LEN = 31

const AD_MAPID_FIXED_OFFSET = 25004 
const AD_MAPID_SCAN_MAX_BYTES = 1 << 20 

// 这就是你的核心对照表：地图ID -> 特征码
const AD_MAP_SIGNATURES = {
	'-768833570': '1141201306', // 遇境
	'1509719447': '-1040239821', // 云巢
	'-389882442': '1137190502', // 云巢小屋
	'1936276829': '1089213403', // 故事空间
}

const AD_MAP_NAMES = {
	'-768833570': '遇境',
	'-1040239821': '云巢',
	'1137190502': '云巢小屋',
	'1089213403': '故事空间'
}

const AD_MAP_ID_SIGNED = new Set(Object.keys(AD_MAP_NAMES).map(Number))
const AD_MAP_ID_UNSIGNED = new Set(Object.keys(AD_MAP_NAMES).map(k => Number(k) >>> 0))

function adIsMapIdValue(v) {
	if (typeof v !== 'number' || !Number.isFinite(v)) return false
	return AD_MAP_ID_SIGNED.has(v) || AD_MAP_ID_UNSIGNED.has(v >>> 0)
}

let adRymAddr = null
let adRym = null
let adLevelLoc = null
let adStrAddr = null
let adFlag1Addr = null
let adFlag2Addr = null
let adInited = false
let adCurrentMapId = null

let adMapIdOffset = null

/**
 * 第一步：从 rwdz 往后找 4 个 mapId 之一，找不到走 25004 偏移
 * 返回：{ addrHex, value, offset }
 */
function adScanMapId(rwdzBig) {
	if (typeof rwdzBig !== 'bigint') return null

	const startAddr = Number(rwdzBig)
	const startHex = '0x' + startAddr.toString(16)
	const endHex = '0x' + (startAddr + AD_MAPID_SCAN_MAX_BYTES).toString(16)
	const candidates = Object.keys(AD_MAP_SIGNATURES)

	try {
		console.log(`[任意门] 开始从 rwdz 搜索地图 ID: ${startHex} ~ ${endHex}`)
		
		// 1. 原生搜索这 4 个 mapId
		for (let i = 0; i < candidates.length; i++) {
			const val = candidates[i]
			h5gg.clearResults()
			h5gg.searchNumber(val, 'I32', startHex, endHex)
			const count = h5gg.getResultsCount()
			
			if (count > 0) {
				const results = h5gg.getResults(count)
				h5gg.clearResults()
				const addr = Number(results[0].address)
				console.log(`[任意门] ✅ 命中地图 ID: ${val} 地址: 0x${addr.toString(16)}`)
				return {
					addrHex: '0x' + addr.toString(16),
					value: Number(val),
					offset: addr - startAddr
				}
			}
		}
		h5gg.clearResults()

		// 2. 全都没搜到，强制取 25004 兜底
		console.warn(`[任意门] 区间内未找到，使用固定偏移 ${AD_MAPID_FIXED_OFFSET} 兜底`)
		const fallbackAddr = startAddr + AD_MAPID_FIXED_OFFSET
		const fallbackHex = '0x' + fallbackAddr.toString(16)
		
		let v = 0
		try {
			v = Number(h5gg.getValue(fallbackHex, 'I32'))
			console.log(`[任意门] 兜底地址 0x${fallbackAddr.toString(16)} 读出值: ${v}`)
		} catch(e) {
			console.error('[任意门] 读兜底地址异常:', e)
		}

		return {
			addrHex: fallbackHex,
			value: v, 
			offset: AD_MAPID_FIXED_OFFSET,
			isFallback: true
		}

	} catch (e) {
		console.error('[任意门] 搜索异常:', e)
		try { h5gg.clearResults() } catch(_) {}
		return null
	}
}

async function adResolveMapIdAddr(rwdzBig) {
	if (typeof rwdzBig !== 'bigint') return null
	console.log('[任意门] rwdz=0x' + rwdzBig.toString(16))

	// 1) 缓存偏移
	if (adMapIdOffset !== null && adMapIdOffset >= 0) {
		const target = rwdzBig + BigInt(adMapIdOffset)
		const addrHex = '0x' + target.toString(16)
		let v
		try {
			v = Number(h5gg.getValue(addrHex, 'I32'))
		} catch (e) {
			v = NaN
		}
		if (adIsMapIdValue(v) || adMapIdOffset === AD_MAPID_FIXED_OFFSET) {
			return { addrHex, value: v, offset: adMapIdOffset, cached: true }
		}
	}
	
	adMapIdOffset = null

	// 2) 重新找 mapId / 兜底
	const hit = adScanMapId(rwdzBig)
	if (hit) {
		adMapIdOffset = hit.offset
		return hit
	}

	return null
}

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
		const curMapId = hit.value // 这里可能是搜到的 mapId，也可能是 25004 兜底读出来的 mapId

		if (adIsMapIdValue(curMapId)) {
			setAddr('mapId', mapIdAddrHex, { type: 'I32' })
			const curMapName = mapIdToName[String(curMapId)] || ('未知(' + curMapId + ')')
			setAddr('mapName', mapIdAddrHex, {
				type: 'STRING',
				derive: (getValueFn) => {
					const id = Number(getValueFn(mapIdAddrHex, 'I32'))
					return mapIdToName[String(id)] || ('未知(' + id + ')')
				}
			})
		}

		// ★ 关键：这里用 mapId 去匹配对应的 value (sig)
		const sig = AD_MAP_SIGNATURES[String(curMapId)] || null
		return { 
			id: curMapId, 
			name: mapIdToName[String(curMapId)] || '未知', 
			sig, 
			addr: mapIdAddrHex 
		}
	} catch (e) {
		console.error('[任意门] 读当前地图异常:', e)
		return { id: null, name: '读取异常', sig: null, addr: null }
	}
}

function adWriteString(addr, str) {
	if (!addr || addr <= 0) return false
	const s = String(str || '')
	if (!s) return false
	try {
		for (let i = 0; i < AD_STR_CLEAR_LEN; i++) {
			h5gg.setValue('0x' + (addr + i).toString(16), 0, 'U8')
		}
		const limit = s.substring(0, AD_STR_MAX_LEN)
		for (let i = 0; i < limit.length; i++) {
			h5gg.setValue('0x' + (addr + i).toString(16), limit.charCodeAt(i) & 0xFF, 'U8')
		}
		h5gg.setValue('0x' + (addr + limit.length).toString(16), 0, 'U8')
		return true
	} catch (e) {
		console.error('[任意门] adWriteString 异常:', e)
		return false
	}
}

function adReadString(addr) {
	if (!addr || addr <= 0) return ''
	try {
		const raw = []
		for (let i = 0; i < AD_STR_CLEAR_LEN; i++) {
			raw.push(Number(h5gg.getValue('0x' + (addr + i).toString(16), 'U8')))
		}
		let start = -1
		for (let i = 0; i < raw.length; i++) {
			if (raw[i] >= 0x20 && raw[i] <= 0x7E) {
				start = i;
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
 * ★ 核心定位：通过特征码（sig）全局搜索，找到 baseAddr 和 rym/flag 等
 */
function adLocateBySig(searchValue) {
	if (!searchValue) return false
	try {
		h5gg.clearResults()
		console.log(`[任意门] 用特征码 ${searchValue} 全局搜索结构体...`)
		h5gg.searchNumber(searchValue, 'I32', '0x130000000', '0x200000000')
		const count = h5gg.getResultsCount()
		if (!count) {
			console.warn(`[任意门] 特征码 ${searchValue} 搜索不到`)
			h5gg.clearResults()
			return false
		}
		const results = h5gg.getResults(count) || []
		h5gg.clearResults()
		
		let chosen = null
		for (let i = 0; i < results.length; i++) {
			const baseAddr = Number(results[i].address)
			if (!baseAddr || baseAddr <= 0) continue

			const testStr = baseAddr + 4 + AD_STR_OFFSET
			let sample = ''
			try {
				const raw = []
				for (let j = 0; j < AD_STR_CLEAR_LEN; j++) {
					raw.push(Number(h5gg.getValue('0x' + (testStr + j).toString(16), 'U8')))
				}
				let start = -1
				for (let j = 0; j < raw.length; j++) {
					if (raw[j] >= 0x20 && raw[j] <= 0x7E) {
						start = j; break
					}
				}
				if (start >= 0) {
					for (let j = start; j < raw.length; j++) {
						const b = raw[j]
						if (b === 0 || b < 0x20 || b > 0x7E) break
						sample += String.fromCharCode(b)
					}
				}
			} catch (e) { continue }

			const isMapName = /^[A-Za-z0-9_]{2,31}$/.test(sample)
			if (isMapName) {
				chosen = { baseAddr, sample }
				break
			}
		}

		if (!chosen) {
			console.warn(`[任意门] 特征码 ${searchValue} 没找到有效结构体`)
			return false
		}

		adRymAddr = chosen.baseAddr
		adRym = chosen.baseAddr + 4
		adLevelLoc = adRymAddr - 128
		adStrAddr = adRym + AD_STR_OFFSET
		adFlag1Addr = adRym + AD_FLAG1_OFFSET
		adFlag2Addr = adRym + AD_FLAG2_OFFSET
		
		console.log(`[任意门] ✅ 结构体定位成功: baseAddr=0x${chosen.baseAddr.toString(16)}, str="${chosen.sample}"`)
		return true
	} catch (e) {
		console.error('[任意门] 特征码搜索异常:', e)
		try { h5gg.clearResults() } catch (_) {}
		return false
	}
}

async function adLocateAnyDoorStruct() {
	const rwdzBig = getRwdzBigSync()
	if (!rwdzBig) {
		console.warn('[任意门] 结构体定位时 coordRunner 同步定位失败')
		return false
	}

	// 1. 先找 mapId (或 25004 兜底)
	const hit = await adResolveMapIdAddr(rwdzBig)
	if (!hit) {
		console.warn('[任意门] 无法获取地图 ID')
		return false
	}

	const curMapId = hit.value
	console.log(`[任意门] 当前地图 ID: ${curMapId}`)

	// 2. 用 mapId 匹配对应的 sig
	const sig = AD_MAP_SIGNATURES[String(curMapId)]
	if (!sig) {
		console.warn(`[任意门] mapId ${curMapId} 没有对应的特征码，无法定位结构体`)
		return false
	}
	console.log(`[任意门] mapId ${curMapId} 对应的特征码: ${sig}`)

	// 3. 去全局搜这个 sig，拿到结构体基址
	return adLocateBySig(sig)
}

export async function initAnyDoor() {
	if (adInited && adRym && adStrAddr) {
		try {
			Number(h5gg.getValue('0x' + adFlag1Addr.toString(16), 'I32'))
			return true
		} catch (e) {
			console.warn('[任意门] 缓存地址失效，需要重新搜索')
			adInited = false
		}
	}

	const cur = await adGetCurrentMap()
	if (!cur.id) {
		console.warn('[任意门] 无法读取当前地图，初始化失败')
		return false
	}
	console.log('[任意门] 当前地图: ' + cur.name + ' (I32=' + cur.id + ')' + ', 地址= ' + (cur.addr || '未知'))

	const ok = await adLocateAnyDoorStruct()
	adInited = ok
	if (ok) {
		adCurrentMapId = cur?.id
		setAddr('任意门特征码', adRymAddr, { type: 'I32' })
		setAddr('任意门字符串', adStrAddr, { type: 'STR' })
		console.log('[任意门] 缓存成功，来源地图: ' + cur?.name)
		const strRaw = readMapName('0x' + (adLevelLoc).toString(16))
		setAddr('levelLoc', adLevelLoc, { type: 'STR', value: strRaw })
	}
	return ok
}

export async function goMapAnyDoor(code) {
	if (!code || typeof code !== 'string') {
		return { success: false, reason: 'bad-arg' }
	}
	if (!/^[A-Za-z0-9_]+$/.test(code)) {
		return { success: false, reason: 'bad-code' }
	}
	if (code.length > AD_STR_MAX_LEN) {
		return { success: false, reason: 'code-too-long', maxLen: AD_STR_MAX_LEN, input: code.length }
	}

	if (!await initAnyDoor()) {
		return { success: false, reason: 'init-failed' }
	}

	try {
		const before = adReadString(adStrAddr)
		console.log('[任意门] 写前字符串="' + before + '"')

		if (!adWriteString(adStrAddr, code)) {
			return { success: false, reason: 'write-string-failed' }
		}
		const afterWrite = adReadString(adStrAddr)
		console.log('[任意门] 写后立即读="' + afterWrite + '" (期望="' + code + '")')

		if (afterWrite !== code) {
			console.warn('[任意门] ⚠️ 写后读回不匹配，继续写标志...')
		}

		const addr1Hex = '0x' + adFlag1Addr.toString(16)
		const addr2Hex = '0x' + adFlag2Addr.toString(16)
		h5gg.setValue(addr2Hex, AD_FLAG2_VALUE, 'I32')
		h5gg.setValue(addr1Hex, AD_FLAG1_VALUE, 'I32')

		const f1 = Number(h5gg.getValue(addr1Hex, 'I32'))
		const f2 = Number(h5gg.getValue(addr2Hex, 'I32'))
		console.log('[任意门] 标志回读: flag1=' + f1 + ', flag2=' + f2)

		return { success: true, writtenCode: afterWrite, flag1: f1, flag2: f2 }
	} catch (e) {
		console.error('[任意门] goMapAnyDoor 异常:', e)
		return { success: false, reason: 'exception', message: e.message }
	}
}

export function writeAnyDoorCode(code) {
	if (!adInited || !adStrAddr) return false
	return adWriteString(adStrAddr, code)
}

export function triggerAnyDoor() {
	if (!adInited || !adFlag1Addr || !adFlag2Addr) return false
	try {
		h5gg.setValue('0x' + adFlag2Addr.toString(16), AD_FLAG2_VALUE, 'I32')
		h5gg.setValue('0x' + adFlag1Addr.toString(16), AD_FLAG1_VALUE, 'I32')
		return true
	} catch (e) {
		return false
	}
}

export function readCurrentAnyDoorCode() {
	if (!adInited || !adStrAddr) return ''
	return adReadString(adStrAddr)
}

export function getAnyDoorCacheStatus() {
	return {
		inited: adInited,
		hasCache: !!(adInited && adRym && adStrAddr),
		sourceMapId: adCurrentMapId,
		sourceMapName: adCurrentMapId != null ?
			(AD_MAP_NAMES[String(adCurrentMapId)] || mapIdToName[String(adCurrentMapId)] || String(adCurrentMapId)) :
			null
	}
}

export function clearAnyDoorCache() {
	adRym = null
	adStrAddr = null
	adFlag1Addr = null
	adFlag2Addr = null
	adInited = false
	adCurrentMapId = null
	adMapIdOffset = null
}

export function clearWarpCaches() {
	warpCsdz = null
	mapCoreAddr = null
	currentMapIdAddr = null
	clearAnyDoorCache()
}
