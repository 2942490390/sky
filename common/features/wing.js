// common/features/wing.js
// 光翼 / 无翼 / 人物发光 / 炸翼 / 大跳

import {
	getPtr,
	writeSafe
} from '../h5gg.js'
import {
	setAddr
} from '../addressRegistry.js'

// 与 HTML 保持一致的扫描参数
const SCAN_LO = '0x100000000'
const SCAN_HI = '0x1600000000'
const NEAR_RANGE = '0x100'

// ================= 设置光翼数量 =================
export async function setWingCount(value) {
	const v = Number(value)
	if (!Number.isFinite(v)) return false
	const addr = await getPtr('gysl')
	if (!addr || addr <= 0) return false
	setAddr('wingCount', addr, {
		type: 'I32'
	})
	return writeSafe(addr, v, 'I32')
}

// ================= 变成无翼 =================
export async function setWY(value) {
	const addr = await getPtr('energy')
	if (!addr || addr <= 0) return false
	const wyAddr = addr + 0x98
	setAddr('wyAddr', wyAddr, {
		type: 'F32'
	})
	return writeSafe(wyAddr, value ? -1.0 : 1.0, 'F32')
}

// ================= 一飞冲天 =================
// 特征：I32 1050396998 (≈0.43f 的整数表示) 附近 0x100 内存在 F32=1，
//       命中记录 addr-64 处 F32 == 0.43 → 该 addr 即目标
let flyAddr = 0
let flyBackup = null

export async function setFly(value) {
	// 缓存有效则直接写
	if (flyAddr > 0) {
		try {
			const cur = Number(h5gg.getValue('0x' + flyAddr.toString(16), 'F32'))
			if (Number.isFinite(cur)) {
				return writeSafe(flyAddr, value ? 5.0 : (flyBackup !== null ? flyBackup : 0.43), 'F32')
			}
		} catch (e) {}
		flyAddr = 0
		flyBackup = null
	}

	try {
		h5gg.clearResults()
		h5gg.searchNumber('1050396998', 'I32', SCAN_LO, SCAN_HI)
		if (h5gg.getResultsCount() === 0) return false
		h5gg.searchNearby('1', 'F32', NEAR_RANGE)
		if (h5gg.getResultsCount() === 0) return false
		h5gg.searchNumber('1', 'F32', SCAN_LO, SCAN_HI)
		const cnt = h5gg.getResultsCount()
		if (cnt === 0) return false
		const results = h5gg.getResults(cnt)

		let found = 0
		for (let i = 0; i < cnt; i++) {
			const addr = Number(results[i].address)
			if (!addr || addr <= 0) continue
			const checkAddr = addr - 64
			if (checkAddr <= 0) continue
			const check = Number(h5gg.getValue('0x' + checkAddr.toString(16), 'F32'))
			if (Math.abs(check - 0.43) < 0.001) {
				found = addr
				break
			}
		}
		if (!found) return false

		flyAddr = found
		try {
			flyBackup = Number(h5gg.getValue('0x' + flyAddr.toString(16), 'F32'))
			if (!Number.isFinite(flyBackup)) flyBackup = 0.43
		} catch (e) {
			flyBackup = 0.43
		}

		setAddr('flyAddr', flyAddr, {
			type: 'F32'
		})
		return writeSafe(flyAddr, value ? 5.0 : flyBackup, 'F32')
	} catch (e) {
		return false
	} finally {
		try {
			h5gg.clearResults()
		} catch (e2) {}
	}
}

export function clearFlyAddr() {
	flyAddr = 0
	flyBackup = null
}

// ================= 设置高度 =================
export async function setGoldF32(value) {
	const v = parseFloat(value)
	if (!Number.isFinite(v)) return false
	const addr = await getPtr('goldF32')
	if (!addr || addr <= 0) return false
	return writeSafe(addr, v, 'F32')
}

// ================= 人物发光 =================
export async function setPlayerGlow(value = 1.0) {
	const v = parseFloat(value)
	if (!Number.isFinite(v)) return false
	const energyAddr = await getPtr('energy')
	if (!energyAddr || energyAddr <= 0) return false
	const glowAddr = energyAddr + 0x19AC
	if (!glowAddr || glowAddr <= 0) return false
	setAddr('glowAddr', glowAddr, {
		type: 'F32'
	})
	return writeSafe(glowAddr, v, 'F32')
}

// ================= 高危炸翼 =================
let wingBurstAddr = null

export async function setWingBurst(value) {
	const v = Number(value)
	if (!Number.isFinite(v)) return false

	if (!wingBurstAddr) {
		wingBurstAddr = await getPtr('zy')
		if (wingBurstAddr) setAddr('wingBurst', wingBurstAddr, {
			type: 'I32'
		})
	}
	if (!wingBurstAddr) return false
	return writeSafe(wingBurstAddr, v, 'I32')
}

export function clearWingBurstAddr() {
	wingBurstAddr = null
}

// ================= 大跳 =================
// 特征：I32 1064514355 (1.0f 整数表示) 附近 0x100 内存在 F32=1.275，
//       命中记录 addr-20 处 F32 == 1.0 → 该 addr-20 即目标（跳跃值地址）
let bigJumpAddr = null
let bigJumpAnchorAddr = 0 // 锚点 = bigJumpAddr + 20，F32 应 ≈ 1.275
let bigJumpTimer = null
let currentBigJump = 0
let bigJumpBackup = null

const BIG_JUMP_ANCHOR_OFFSET = 20
const BIG_JUMP_ANCHOR_F32 = 1.275
const BIG_JUMP_FLOAT_EPS = 0.001

/**
 * 校验缓存地址：
 * 1. bigJumpAddr + 20 处 F32 ≈ 1.275（锚点）
 * 2. bigJumpAddr 处可读且有限
 */
function validateBigJumpAddr() {
	if (!bigJumpAddr) return false
	try {
		const anchorAddr = bigJumpAddr + BIG_JUMP_ANCHOR_OFFSET
		const anchorVal = Number(h5gg.getValue('0x' + anchorAddr.toString(16), 'F32'))
		if (!Number.isFinite(anchorVal)) return false
		if (Math.abs(anchorVal - BIG_JUMP_ANCHOR_F32) > BIG_JUMP_FLOAT_EPS) return false
		const cur = Number(h5gg.getValue('0x' + bigJumpAddr.toString(16), 'F32'))
		return Number.isFinite(cur)
	} catch (e) {
		return false
	}
}

export async function setBigJump(value) {
	const v = Number(value)
	if (!Number.isFinite(v)) return false

	// 1) 缓存有效 → 直接写
	if (bigJumpAddr && validateBigJumpAddr()) {
		return writeSafe(bigJumpAddr, v, 'F32')
	}

	// 2) 重新搜索
	bigJumpAddr = null
	bigJumpAnchorAddr = 0

	try {
		h5gg.clearResults()
		h5gg.searchNumber('1064514355', 'I32', SCAN_LO, SCAN_HI)
		if (h5gg.getResultsCount() === 0) return false
		h5gg.searchNearby('1.275', 'F32', NEAR_RANGE)
		if (h5gg.getResultsCount() === 0) return false
		h5gg.searchNumber('1.275', 'F32', SCAN_LO, SCAN_HI)
		const cnt = h5gg.getResultsCount()
		if (cnt === 0) return false

		const results = h5gg.getResults(cnt)
		let foundAddr = 0
		let foundAnchor = 0
		for (let i = 0; i < cnt; i++) {
			const addr = Number(results[i].address)
			if (!addr || addr <= 0) continue
			const candidateAddr = addr - BIG_JUMP_ANCHOR_OFFSET
			if (candidateAddr <= 0) continue
			const check = Number(h5gg.getValue('0x' + candidateAddr.toString(16), 'F32'))
			if (Math.abs(check - 1.0) < 0.001) {
				foundAddr = candidateAddr
				foundAnchor = addr
				break
			}
		}
		if (!foundAddr) {
			console.warn('[大跳] 未找到有效地址')
			return false
		}

		bigJumpAddr = foundAddr
		bigJumpAnchorAddr = foundAnchor
		try {
			bigJumpBackup = Number(h5gg.getValue('0x' + bigJumpAddr.toString(16), 'F32'))
			if (!Number.isFinite(bigJumpBackup)) bigJumpBackup = 1.0
		} catch (e) {
			bigJumpBackup = 1.0
		}

		setAddr('bigjump', bigJumpAddr, {
			type: 'F32'
		})
		console.log('[大跳] 首次定位成功: bigJumpAddr=0x' + bigJumpAddr.toString(16) +
			', 锚点=0x' + bigJumpAnchorAddr.toString(16) + '，后续直接写入不再搜索')

		return writeSafe(bigJumpAddr, v, 'F32')
	} catch (e) {
		return false
	} finally {
		try {
			h5gg.clearResults()
		} catch (e2) {}
	}
}

export async function bigJumpLoop(enabled, value) {
	if (bigJumpTimer) {
		clearTimeout(bigJumpTimer)
		bigJumpTimer = null
	}
	if (!enabled) return

	const v = Number(value)
	if (Number.isFinite(v)) currentBigJump = v

	if (bigJumpAddr && !validateBigJumpAddr()) {
		bigJumpAddr = null
		bigJumpAnchorAddr = 0
	}

	if (!bigJumpAddr) {
		bigJumpAddr = await getPtr('bigjump')
		if (bigJumpAddr) setAddr('bigjump', bigJumpAddr, {
			type: 'F32'
		})
	}
	if (!bigJumpAddr) return

	writeSafe(bigJumpAddr, currentBigJump, 'F32')
	bigJumpTimer = setTimeout(() => bigJumpLoop(true, currentBigJump), 100)
}

export function stopBigJumpLoop() {
	if (bigJumpTimer) {
		clearTimeout(bigJumpTimer)
		bigJumpTimer = null
	}
	currentBigJump = 0
}

export function clearBigJumpAddr() {
	bigJumpAddr = null
	bigJumpAnchorAddr = 0
	bigJumpBackup = null
}

// 调试用
export function getBigJumpCacheStatus() {
	return {
		hasCache: !!bigJumpAddr,
		addr: bigJumpAddr,
		addrHex: bigJumpAddr ? '0x' + bigJumpAddr.toString(16) : null,
		anchorAddr: bigJumpAnchorAddr,
		anchorAddrHex: bigJumpAnchorAddr ? '0x' + bigJumpAnchorAddr.toString(16) : null,
		valid: validateBigJumpAddr(),
		currentValue: bigJumpAddr ?
			Number(h5gg.getValue('0x' + bigJumpAddr.toString(16), 'F32')) : null,
		anchorValue: bigJumpAddr ?
			Number(h5gg.getValue('0x' + (bigJumpAddr + BIG_JUMP_ANCHOR_OFFSET).toString(16), 'F32')) : null
	}
}

// ================= 供 index.js 统一清理 =================
export function clearWingCaches() {
	wingBurstAddr = null
	bigJumpAddr = null
	bigJumpAnchorAddr = 0
	bigJumpBackup = null
	flyAddr = 0
	flyBackup = null
}