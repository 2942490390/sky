// common/features/burnBloom.js
// 自燃 / 炸花 / 吸火 / 隐藏蜡烛

import {
	customDelay,
	writeSafe
} from '../h5gg.js'
import {
	setAddr
} from '../addressRegistry.js'

// ================= 通用：遍历全部内存 region 搜索 =================
const CHUNK_MAX_BYTES = 64 * 1024 * 1024

/**
 * 在「全部内存 region」中搜索 value
 * 每个 region（超大时切 chunk）单独 searchNumber，手动合并结果
 *
 * @returns {{results, searched, totalRegions, chunks, minStart, maxEnd, totalSize,
 *            minStartHex, maxEndHex, totalSizeHex}}
 */
function searchInAllRanges(value, type, opts = {}) {
	const {
		namePattern = null,
		protPattern = null,
		maxResults = 20000,
		minStart = 0,
		maxEnd = Infinity,
		floatTolerance = null,
		chunkBytes = CHUNK_MAX_BYTES
	} = opts

	const empty = {
		results: [], searched: 0, totalRegions: 0, chunks: 0,
		minStart: 0, maxEnd: 0, totalSize: 0,
		minStartHex: '0x0', maxEndHex: '0x0', totalSizeHex: '0x0'
	}
	if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
		return empty
	}

	let ranges = []
	try { ranges = h5gg.getRangesList() || [] } catch (e) { return empty }
	if (!ranges.length) return empty

	const readField = (r, keys) => {
		for (let i = 0; i < keys.length; i++) {
			const k = keys[i]
			if (r[k] !== undefined && r[k] !== null) return r[k]
		}
		return undefined
	}

	const norm = []
	let realMinStart = Infinity
	let realMaxEnd = -Infinity
	let realTotalSize = 0

	for (let i = 0; i < ranges.length; i++) {
		const r = ranges[i]
		if (!r) continue
		const s = Number(readField(r, ['start', 'startAddr', 'addr', 'address', 'base']))
		let e = Number(readField(r, ['end', 'endAddr']))
		if (!Number.isFinite(e)) {
			const size = Number(readField(r, ['size', 'length']))
			if (Number.isFinite(s) && Number.isFinite(size) && size > 0) e = s + size
		}
		if (!Number.isFinite(s) || !Number.isFinite(e) || s <= 0 || e <= s) continue
		if (s < minStart || e > maxEnd) continue

		if (s < realMinStart) realMinStart = s
		if (e > realMaxEnd) realMaxEnd = e
		realTotalSize += (e - s)

		norm.push({
			start: s,
			end: e,
			name: String(readField(r, ['name', 'moduleName']) || ''),
			protection: String(readField(r, ['protection', 'prot', 'perm']) || '')
		})
	}
	norm.sort((a, b) => a.start - b.start)

	const meta = {
		minStart: Number.isFinite(realMinStart) ? realMinStart : 0,
		maxEnd: Number.isFinite(realMaxEnd) ? realMaxEnd : 0,
		totalSize: realTotalSize,
		minStartHex: Number.isFinite(realMinStart) ? '0x' + realMinStart.toString(16) : '0x0',
		maxEndHex: Number.isFinite(realMaxEnd) ? '0x' + realMaxEnd.toString(16) : '0x0',
		totalSizeHex: realTotalSize > 0 ? '0x' + realTotalSize.toString(16) : '0x0'
	}

	if (floatTolerance !== null) {
		try { h5gg.setFloatTolerance(String(floatTolerance)) } catch (e) {}
	}

	const allResults = []
	let searched = 0
	let chunks = 0

	try {
		for (let i = 0; i < norm.length; i++) {
			const r = norm[i]
			if (namePattern && !namePattern.test(r.name)) continue
			if (protPattern && r.protection && !protPattern.test(r.protection)) continue

			const size = r.end - r.start
			const parts = Math.max(1, Math.ceil(size / chunkBytes))

			for (let p = 0; p < parts; p++) {
				const cs = r.start + p * chunkBytes
				let ce = cs + chunkBytes
				if (ce > r.end) ce = r.end

				try {
					h5gg.clearResults()
					h5gg.searchNumber(
						String(value), type,
						'0x' + cs.toString(16),
						'0x' + (ce + 4).toString(16)
					)
					searched++
					chunks++

					const cnt = h5gg.getResultsCount()
					if (cnt > 0) {
						const BATCH = 5000
						for (let off = 0; off < cnt; off += BATCH) {
							const res = h5gg.getResults(Math.min(BATCH, cnt - off), off) || []
							for (let k = 0; k < res.length; k++) {
								const item = res[k]
								if (item && item.address) allResults.push(item)
								if (allResults.length >= maxResults) {
									return Object.assign(
										{ results: allResults, searched, totalRegions: norm.length, chunks },
										meta
									)
								}
							}
						}
					}
				} catch (e) {
					continue
				}
			}
		}
	} finally {
		if (floatTolerance !== null) {
			try { h5gg.setFloatTolerance('0') } catch (e) {}
		}
		try { h5gg.clearResults() } catch (e) {}
	}

	return Object.assign(
		{ results: allResults, searched, totalRegions: norm.length, chunks },
		meta
	)
}

// ================= 自燃 / 炸花 =================
const SLICE_PER_LOOP = 4
const LOOP_DELAY = 0
const BURN_MAX = 512
const BURN_STEP = 464
const BLOOM_MAX = 1592
const BLOOM_STEP = 8

let burnTimer = null
let bloomTimer = null
let burnAddr = null
let bloomAddr = null

let burnState = { index: 0, coolDown: 0 }
let bloomState = { index: 0, coolDown: 0 }

export function burnLoop(enabled) {
	if (burnTimer) {
		clearTimeout(burnTimer)
		burnTimer = null
	}
	if (!enabled) {
		burnState = { index: 0, coolDown: 0 }
		return
	}

	if (!burnAddr) {
		const ok = searchBurnAddr()
		if (!ok) {
			uni.showToast({ icon: 'none', title: '自燃未找到地址' })
			return
		}
		burnState.index = 0
		setAddr('burnAddr', burnAddr, { type: 'BASE' })
	} else {
		try {
			const test = h5gg.getValue('0x' + burnAddr.toString(16), 'F32')
			if (test === undefined || test === null) {
				burnAddr = null
				const ok = searchBurnAddr()
				if (!ok) {
					uni.showToast({ icon: 'none', title: '自燃地址失效，未找到新地址' })
					return
				}
				burnState.index = 0
				setAddr('burnAddr', burnAddr, { type: 'BASE' })
			}
		} catch (e) {
			burnAddr = null
			const ok = searchBurnAddr()
			if (!ok) {
				uni.showToast({ icon: 'none', title: '自燃地址失效，未找到新地址' })
				return
			}
			burnState.index = 0
			setAddr('burnAddr', burnAddr, { type: 'BASE' })
		}
	}

	if (burnAddr > 0) {
		const start = burnState.index
		const end = Math.min(start + SLICE_PER_LOOP, BURN_MAX)
		for (let j = start; j < end; j++) {
			try {
				h5gg.setValue(burnAddr + BURN_STEP * j, 1, 'F32')
			} catch (e) {}
		}
		burnState.index = (end >= BURN_MAX) ? 0 : end
	}

	burnTimer = setTimeout(() => burnLoop(true), LOOP_DELAY)
}

function searchBurnAddr() {
	try {
		h5gg.clearResults()
		h5gg.searchNumber('1026180643', 'I32', '0x130000000', '0x170000000')
		const cnt = h5gg.getResultsCount()
		if (cnt === 0) {
			h5gg.clearResults()
			return false
		}
		const results = h5gg.getResults(cnt)
		if (!results || results.length === 0) {
			h5gg.clearResults()
			return false
		}
		for (let i = 0; i < results.length; i++) {
			const addrNum = Number(results[i].address)
			const v20 = Number(h5gg.getValue(addrNum + 20, 'I16'))
			const v72 = Number(h5gg.getValue(addrNum + 72, 'F32'))
			if (v20 === -13107 && v72 === -100) {
				burnAddr = addrNum + 8
				h5gg.clearResults()
				return true
			}
		}
		h5gg.clearResults()
		return false
	} catch (e) {
		try { h5gg.clearResults() } catch (_) {}
		return false
	}
}

let zrzhBaseAddr = 0

function searchOneZhahua() {
	try {
		h5gg.clearResults()
		h5gg.searchNumber('1133903872', 'I32', '0x130000000', '0x170000000')
		if (h5gg.getResultsCount() === 0) {
			h5gg.clearResults()
			return false
		}
		h5gg.searchNearby('12884901888', 'I64', '0x8')
		if (h5gg.getResultsCount() === 0) {
			h5gg.clearResults()
			return false
		}
		h5gg.searchNumber('12884901888', 'I64', '0x130000000', '0x170000000')
		const cnt = h5gg.getResultsCount()
		if (cnt === 0) {
			h5gg.clearResults()
			return false
		}
		const results = h5gg.getResults(cnt)
		if (!results || results.length === 0) {
			h5gg.clearResults()
			return false
		}
		for (let i = 0; i < results.length; i++) {
			const addrNum = Number(results[i].address)
			const v4 = Number(h5gg.getValue(addrNum + 4, 'I32'))
			const v8 = Number(h5gg.getValue(addrNum + 8, 'I64'))
			const v1420 = Number(h5gg.getValue(addrNum + 1420, 'F64'))
			if (v4 === 3 && v8 === 1133903872 && v1420 === 0.0078125) {
				zrzhBaseAddr = addrNum + 16
				return zrzhBaseAddr
			}
		}
		h5gg.clearResults()
		return true
	} catch (e) {
		return false
	}
}

let bloomGen = 0

export function bloomLoop(enabled) {
	const gen = ++bloomGen
	if (bloomTimer) {
		clearTimeout(bloomTimer)
		bloomTimer = null
	}
	if (!enabled) {
		bloomState = { index: 0, coolDown: 0 }
		return
	}

	if (!bloomAddr) {
		const addr = searchOneZhahua()
		if (gen !== bloomGen) return
		if (!(addr > 0)) {
			uni.showToast({ icon: 'none', title: '炸花未找到地址' })
			return
		}
		bloomAddr = addr
		bloomState.index = 0
		setAddr('bloomAddr', bloomAddr, { type: 'BASE' })
	} else {
		let valid = false
		try {
			const test = h5gg.getValue('0x' + bloomAddr.toString(16), 'F32')
			if (test !== undefined && test !== null) valid = true
		} catch (e) {}

		if (!valid) {
			bloomAddr = null
			const addr = searchOneZhahua()
			if (gen !== bloomGen) return
			if (!(addr > 0)) {
				uni.showToast({ icon: 'none', title: '炸花地址失效，未找到新地址' })
				return
			}
			bloomAddr = addr
			bloomState.index = 0
			setAddr('bloomAddr', bloomAddr, { type: 'BASE' })
			uni.showToast({ icon: 'none', title: '0x' + addr.toString(16) })
		}
	}

	if (bloomAddr > 0) {
		const start = bloomState.index
		const end = Math.min(start + SLICE_PER_LOOP, BLOOM_MAX)
		for (let j = start; j < end; j++) {
			try {
				h5gg.setValue(bloomAddr + BLOOM_STEP * j, 0, 'F32')
			} catch (e) {}
		}
		bloomState.index = (end >= BLOOM_MAX) ? 0 : end
	}

	if (gen !== bloomGen) return
	bloomTimer = setTimeout(() => bloomLoop(true), LOOP_DELAY)
}

export function stopBurnLoop() {
	if (burnTimer) {
		clearTimeout(burnTimer)
		burnTimer = null
	}
	burnState = { index: 0, coolDown: 0 }
}

export function stopBloomLoop() {
	if (bloomTimer) {
		clearTimeout(bloomTimer)
		bloomTimer = null
	}
	bloomState = { index: 0, coolDown: 0 }
}

// ================= 诊断工具：统计全部 region 的总量 =================
function getRangListInfo() {
	try {
		const ranges = h5gg.getRangesList()
		if (!ranges || ranges.length === 0) {
			return { minAddr: 0, maxAddr: 0, totalSize: 0, totalSizeHex: '0x0', regions: 0, names: [] }
		}
		let minAddr = Infinity
		let maxAddr = -Infinity
		let totalSize = 0
		const names = []

		for (let k = 0; k < ranges.length; k++) {
			const r = ranges[k]
			if (!r) continue
			const s = Number(r.start)
			const e = Number(r.end)
			if (!Number.isFinite(s) || !Number.isFinite(e)) continue
			if (s <= 0 || e <= s) continue
			if (s < minAddr) minAddr = s
			if (e > maxAddr) maxAddr = e
			totalSize += (e - s)
			if (r.name) names.push(String(r.name))
		}

		if (!Number.isFinite(minAddr) || !Number.isFinite(maxAddr)) {
			return { minAddr: 0, maxAddr: 0, totalSize: 0, totalSizeHex: '0x0', regions: 0, names: [] }
		}

		return {
			minAddr,
			maxAddr,
			totalSize,
			totalSizeHex: totalSize > 0 ? '0x' + totalSize.toString(16) : '0x0',
			regions: ranges.length,
			names
		}
	} catch (e) {
		return { minAddr: 0, maxAddr: 0, totalSize: 0, totalSizeHex: '0x0', regions: 0, names: [] }
	}
}

// ================= 吸火 =================
let xihuoRestoreTimer = null

/**
 * 执行一次吸火（全部内存区间版本）
 */
export async function xihuoOnce() {
	if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
		return false
	}

	// ===== 探针：全部 region 加总 + 十六进制 =====
	const info = getRangListInfo()
	const totalMB = (info.totalSize / 1024 / 1024).toFixed(0)
	const maxEndHex = info.maxAddr > 0 ? '0x' + info.maxAddr.toString(16) : '0x0'

	uni.showToast({
		icon: 'none',
		title: `${info.regions}块 共${totalMB}MB (${info.totalSizeHex})`,
		duration: 4000
	})
	console.log('[吸火] 探针:', {
		regions: info.regions,
		totalSize: info.totalSize,
		totalSizeHex: info.totalSizeHex,
		totalMB: totalMB + ' MB',
		minStart: '0x' + info.minAddr.toString(16),
		maxEnd: maxEndHex
	})

	// ===== 1) 全部内存搜 3.5 =====
	const r1 = searchInAllRanges('3.5', 'F32', {
		floatTolerance: 0.001,
		maxResults: 20000
	})

	const searchedMB = (r1.totalSize / 1024 / 1024).toFixed(0)
	console.log('[吸火] 全部内存搜 3.5:', {
		hits: r1.results.length,
		searched: r1.searched,
		chunks: r1.chunks,
		totalRegions: r1.totalRegions,
		totalSize: r1.totalSize,
		totalSizeHex: r1.totalSizeHex,
		totalMB: searchedMB + ' MB'
	})

	if (r1.results.length === 0) return false

	// ===== 2) 手动 nearby：±0x60 内是否有 -1 =====
	const filtered = []
	for (let i = 0; i < r1.results.length; i++) {
		const addr = Number(r1.results[i].address)
		if (!addr || addr <= 0) continue

		let hasNeg1 = false
		for (let off = -0x60; off <= 0x60; off += 4) {
			try {
				const v = Number(h5gg.getValue('0x' + (addr + off).toString(16), 'F32'))
				if (v === -1) {
					hasNeg1 = true
					break
				}
			} catch (e) {}
		}
		if (hasNeg1) filtered.push(addr)
	}

	console.log('[吸火] 附近有 -1 的候选数:', filtered.length)
	if (filtered.length === 0) return false

	// ===== 3) 写入 =====
	let written = 0
	for (let i = 0; i < filtered.length; i++) {
		try {
			h5gg.setValue('0x' + filtered[i].toString(16), 1000000000, 'F32')
			written++
		} catch (e) {}
	}

	console.log('[吸火] 已写入:', written)
	return written > 0
}

export function clearXihuoTimer() {
	if (xihuoRestoreTimer) {
		clearTimeout(xihuoRestoreTimer)
		xihuoRestoreTimer = null
	}
}

// ================= 隐藏蜡烛 =================
const STEP = 0x80
const TOTAL = 320
const BATCH_SIZE = 8

let candleBaseAddrCache = null

async function findCandleBaseAddrs() {
	if (candleBaseAddrCache) {
		try {
			const v = Number(h5gg.getValue(candleBaseAddrCache, 'I32'))
			if (Number.isFinite(v)) return candleBaseAddrCache
		} catch (e) {}
		candleBaseAddrCache = null
	}

	if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
		return null
	}

	try { h5gg.clearResults() } catch (e) {}
	try {
		h5gg.searchNumber('1808480955', 'I32', '0x130000000', '0x180000000')
	} catch (e) {
		return null
	}

	await new Promise(r => setTimeout(r, 0))

	let results = []
	try {
		const count = h5gg.getResultsCount()
		if (!count) return null
		const raw = h5gg.getResults(count) || []
		for (let i = 0; i < raw.length; i++) results.push(raw[i])
	} catch (e) {
		return null
	}

	for (let i = 0; i < results.length; i++) {
		const item = results[i]
		if (!item || !item.address || item.type !== 'I32') continue

		let valAtAddr
		try {
			valAtAddr = Number(h5gg.getValue(item.address, 'I32'))
		} catch (e) {
			continue
		}
		if (valAtAddr !== 1808480955) continue

		const nextAddrNum = Number(item.address)
		if (!Number.isFinite(nextAddrNum) || nextAddrNum <= 0) continue

		const nextAddrHex = '0x' + (nextAddrNum + 4).toString(16)

		let nextVal
		try {
			nextVal = Number(h5gg.getValue(nextAddrHex, 'I32'))
		} catch (e) {
			continue
		}

		if (nextVal === 25088 || nextVal === 27136 ||
			nextVal === 25608 || nextVal === 28673) {
			candleBaseAddrCache = nextAddrHex
			setAddr('candleAddr', nextAddrHex, { type: 'BASE' })
			return nextAddrHex
		}
	}

	return null
}

export async function setCandleVisibility(visible) {
	try {
		const yclzaddr = await findCandleBaseAddrs()
		if (!yclzaddr) return false

		const base = Number(yclzaddr)
		if (!Number.isFinite(base) || base <= 0) {
			candleBaseAddrCache = null
			return false
		}

		const value = visible ? 25608 : 28673
		for (let batch = 0; batch < Math.ceil(TOTAL / BATCH_SIZE); batch++) {
			const start = batch * BATCH_SIZE
			const end = Math.min(start + BATCH_SIZE, TOTAL)
			for (let i = start; i < end; i++) {
				const addr = '0x' + (base - STEP * i).toString(16)
				h5gg.setValue(addr, value, 'I32')
			}
			if (batch % 4 === 0) {
				let d = 0
				while (d < 1000) d++
			}
		}
		return true
	} catch (err) {
		candleBaseAddrCache = null
		return false
	}
}

export function clearCandleAddr() {
	candleBaseAddrCache = null
}

// ================= 供 index.js 统一清理 =================
export function clearBurnBloomCaches() {
	burnAddr = null
	bloomAddr = null
	candleBaseAddrCache = null
}