// common/features/energy.js
// 无限能量 / 无限烟花 / 全局加速

import { writeSafe, getPtr } from '../h5gg.js'
import { setAddr } from '../addressRegistry.js'

// ================= 无限能量 =================
let energyTimer = null
let energyAddr = null

// 搜索参数（与"能量地址.html"保持一致）
const ENERGY_FEATURE_A = '1810006427'    // 第一步特征值
const ENERGY_FEATURE_B = '65537'         // 邻近特征值
const ENERGY_FEATURE_C = 367             // 第二校验值
const ENERGY_SEARCH_MIN = '0x130000000'
const ENERGY_SEARCH_MAX = '0x160000000'
const ENERGY_NEARBY_RANGE = '0x100'
const ENERGY_OFFSET_A = 16               // base + 16 == 1810006427
const ENERGY_OFFSET_B = 20               // base + 20 == 367
const ENERGY_RESULT_OFFSET = 8           // 能量地址 = base + 8
const ENERGY_MAX_CHECK = 3000            // 最多校验数量，防卡顿

// ---------- 内部：校验候选列表 ----------
function validateEnergyCandidates(results) {
	if (!results || results.length === 0) return null
	for (let i = 0; i < results.length; i++) {
		const base = Number(results[i].address)
		if (!base || base <= 0) continue
		try {
			const vA = Number(h5gg.getValue('0x' + (base + ENERGY_OFFSET_A).toString(16), 'I32'))
			const vB = Number(h5gg.getValue('0x' + (base + ENERGY_OFFSET_B).toString(16), 'I32'))
			if (vA === 1810006427 && vB === ENERGY_FEATURE_C) {
				return base + ENERGY_RESULT_OFFSET
			}
		} catch (e) { continue }
	}
	return null
}

/**
 * 搜索能量地址（与 HTML 一致的三步逻辑 + 邻近优先）：
 *   ① 全范围搜 I32 1810006427
 *   ② 结果 ±0x100 内搜 I32 65537
 *   ③ 校验候选：[+16]==1810006427 且 [+20]==367 → 取 [+8]
 *   ④ ②无结果时，全范围搜 I32 65537 兜底再校验
 */
export async function findEnergyAddr() {
	// 缓存验证
	if (energyAddr && energyAddr > 0) {
		try {
			const v = Number(h5gg.getValue('0x' + energyAddr.toString(16), 'F32'))
			if (Number.isFinite(v)) return energyAddr
		} catch (e) {}
		energyAddr = null
	}

	if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
		return null
	}

	try {
		// ① 全范围搜 1810006427
		h5gg.clearResults()
		h5gg.searchNumber(ENERGY_FEATURE_A, 'I32', ENERGY_SEARCH_MIN, ENERGY_SEARCH_MAX)
		if (h5gg.getResultsCount() === 0) {
			h5gg.clearResults()
			console.warn('[能量] 未搜到特征值 ' + ENERGY_FEATURE_A)
			return null
		}

		// ② 结果 ±0x100 内搜 65537
		h5gg.searchNearby(ENERGY_FEATURE_B, 'I32', ENERGY_NEARBY_RANGE)
		let cnt = h5gg.getResultsCount()
		let results = []
		if (cnt > 0) {
			results = h5gg.getResults(Math.min(cnt, ENERGY_MAX_CHECK)) || []
			console.log('[能量] 邻近搜索命中 ' + cnt + ' 个候选')
		}
		h5gg.clearResults()

		let found = validateEnergyCandidates(results)
		if (found) {
			energyAddr = found
			setAddr('energy', energyAddr, { type: 'F32' })
			console.log('[能量] ✅ 搜索命中(邻近): 0x' + found.toString(16))
			return found
		}

		// ③ 全范围搜 65537 兜底
		h5gg.searchNumber(ENERGY_FEATURE_B, 'I32', ENERGY_SEARCH_MIN, ENERGY_SEARCH_MAX)
		cnt = h5gg.getResultsCount()
		if (cnt > 0) {
			results = h5gg.getResults(Math.min(cnt, ENERGY_MAX_CHECK)) || []
			console.log('[能量] 全范围兜底命中 ' + cnt + ' 个候选')
		}
		h5gg.clearResults()

		found = validateEnergyCandidates(results)
		if (found) {
			energyAddr = found
			setAddr('energy', energyAddr, { type: 'F32' })
			console.log('[能量] ✅ 搜索命中(全范围): 0x' + found.toString(16))
			return found
		}

		console.warn('[能量] 所有候选均未通过校验')
		return null
	} catch (e) {
		console.error('[能量] 搜索异常:', e)
		try { h5gg.clearResults() } catch (_) {}
		return null
	}
}

/**
 * 获取能量地址（统一入口）：
 *   1. 缓存有效 → 直接返回
 *   2. 搜索命中 → 缓存并返回
 *   3. getPtr('energy') 指针兜底
 */
export async function getEnergyAddr() {
	// 1. 缓存
	if (energyAddr && energyAddr > 0) {
		try {
			const v = Number(h5gg.getValue('0x' + energyAddr.toString(16), 'F32'))
			if (Number.isFinite(v)) return energyAddr
		} catch (e) {}
		energyAddr = null
	}

	// 2. 搜索
	const found = await findEnergyAddr()
	if (found) return found

	// 3. 指针兜底
	try {
		const ptr = await getPtr('energy')
		if (ptr && ptr > 0) {
			energyAddr = ptr
			setAddr('energy', energyAddr, { type: 'F32' })
			console.log('[能量] 搜索失败，使用指针兜底: 0x' + ptr.toString(16))
			return ptr
		}
	} catch (e) {
		console.error('[能量] 指针兜底异常:', e)
	}

	return null
}

export async function energyLoop(checked, num = 99) {
	if (energyTimer) {
		clearTimeout(energyTimer)
		energyTimer = null
	}
	if (!checked) return

	const addr = await getEnergyAddr()
	if (!addr) return

	writeSafe(addr, num, 'F32')
	energyTimer = setTimeout(() => energyLoop(true, num), 100)
}

export function stopEnergyLoop() {
	if (energyTimer) {
		clearTimeout(energyTimer)
		energyTimer = null
	}
	// 注意：不清 energyAddr，让其他功能仍能命中缓存
}

export function clearEnergyAddr() {
	energyAddr = null
}

// ================= 无限氧气 =================
let oxygenTimer = null
let oxygenAddr = null

export async function oxygenLoop(checked, num = 1) {
	if (oxygenTimer) {
		clearTimeout(oxygenTimer)
		oxygenTimer = null
	}
	if (!checked) return

	const energyAddrLocal = await getEnergyAddr()
	if (!energyAddrLocal) return
	oxygenAddr = energyAddrLocal + 88

	writeSafe(oxygenAddr, num, 'F32')
	oxygenTimer = setTimeout(() => oxygenLoop(true, num), 1000)
}

export function stopOxygenLoop() {
	if (oxygenTimer) {
		clearTimeout(oxygenTimer)
		oxygenTimer = null
	}
	oxygenAddr = null
}

// ================= 无限烟花 =================
let fireworkTimer = null
let fireworkAddr = null

export async function fireworkLoop(checked, num = 5) {
	if (fireworkTimer) {
		clearTimeout(fireworkTimer)
		fireworkTimer = null
	}
	if (!checked) return

	if (!fireworkAddr) {
		fireworkAddr = await getPtr('wxyh')
		uni.showToast({
			icon: 'none',
			title: fireworkAddr ? '0x' + fireworkAddr.toString(16) : '未找到'
		})
	}
	if (!fireworkAddr) return

	writeSafe(fireworkAddr, num, 'I32')
	fireworkTimer = setTimeout(() => fireworkLoop(true, num), 50)
}

export function stopFireworkLoop() {
	if (fireworkTimer) {
		clearTimeout(fireworkTimer)
		fireworkTimer = null
	}
	fireworkAddr = null
}

// ================= 全局加速 =================
const SPEED_FEATURE_I32 = '1023969417'
const SPEED_SEARCH_FROM = '0x130000000'
const SPEED_SEARCH_TO = '0x170000000'
const SPEED_NEARBY_VALUE = '1.000000'
const SPEED_NEARBY_RANGE = '0x64'
const SPEED_OFFSET_NEXT = 24

let speedTimer = null
let speedAddr = null
let currentSpeed = 1.0

export async function findSpeedAddr() {
	try {
		if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
			return null
		}

		if (speedAddr) {
			try {
				const test = h5gg.getValue('0x' + speedAddr.toString(16), 'F32')
				if (test !== undefined && test !== null) {
					console.log('[加速] 使用缓存 B = 0x' + speedAddr.toString(16))
					return speedAddr
				}
			} catch (e) {
				speedAddr = null
			}
		}

		h5gg.clearResults()
		h5gg.searchNumber(SPEED_FEATURE_I32, 'I32', SPEED_SEARCH_FROM, SPEED_SEARCH_TO)
		h5gg.searchNearby(SPEED_NEARBY_VALUE, 'F32', SPEED_NEARBY_RANGE)

		const count = h5gg.getResultsCount()
		if (!count) {
			h5gg.clearResults()
			return null
		}

		const raw = h5gg.getResults(count) || []
		console.log('[加速] 搜索结果', ...raw.map(r => r.address))

		const results = []
		for (let i = 0; i < raw.length; i++) results.push(raw[i])

		const addrSet = new Set()
		for (let i = 0; i < results.length; i++) {
			const item = results[i]
			if (!item || !item.address) continue
			const n = Number(item.address)
			if (Number.isFinite(n) && n > 0) addrSet.add(n)
		}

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
			if (v0 !== 1023969417) continue

			const bAddr = addrNum + SPEED_OFFSET_NEXT
			if (!addrSet.has(bAddr)) continue

			const bAddrHex = '0x' + bAddr.toString(16)
			console.log('[加速] 校验 B 地址：', bAddrHex)
			let v1
			try {
				v1 = Number(h5gg.getValue(bAddrHex, 'F32'))
			} catch (e) {
				continue
			}
			if (Math.abs(v1 - 1) > 0.0001) continue

			h5gg.clearResults()
			speedAddr = bAddr
			return bAddr
		}

		h5gg.clearResults()
		return null
	} catch (e) {
		return null
	}
}

export async function speedLoop(enabled, value) {
	if (speedTimer) {
		clearTimeout(speedTimer)
		speedTimer = null
	}

	if (!enabled) {
		if (speedAddr) {
			writeSafe(speedAddr, 1.0, 'F32')
		}
		currentSpeed = 1.0
		return
	}

	if (typeof value === 'number' && !isNaN(value)) currentSpeed = value

	if (!speedAddr) {
		speedAddr = await findSpeedAddr()
		setAddr('speedAddr', speedAddr, { type: 'F32' })
	}
	if (!speedAddr) return

	writeSafe(speedAddr, currentSpeed, 'F32')
	speedTimer = setTimeout(() => speedLoop(true), 100)
}

export function setSpeed(value) {
	if (typeof value !== 'number' || isNaN(value)) return
	currentSpeed = value
	if (speedAddr) {
		writeSafe(speedAddr, currentSpeed, 'F32')
		setAddr('speedAddr', speedAddr, { type: 'F32', value: currentSpeed })
	}
}

export function stopSpeedLoop() {
	if (speedTimer) {
		clearTimeout(speedTimer)
		speedTimer = null
	}
	if (speedAddr) {
		writeSafe(speedAddr, 1.0, 'F32')
	}
	currentSpeed = 1.0
}

export function clearSpeedAddr() {
	speedAddr = null
}

// ================= 供 index.js 统一清理 =================
export function clearEnergyCaches() {
	energyAddr = null
	oxygenAddr = null
	fireworkAddr = null
	speedAddr = null
}