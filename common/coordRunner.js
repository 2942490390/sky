// common/coordRunner.js
import {
	getPtr,
	readHexU32
} from './h5gg.js'
import {
	AUTO_RUN_POINTS
} from './autoRunPoints.js'
import {
	setAddr,
	invalidateAddr
} from './addressRegistry.js'

// ================= 缓存状态 =================
let coordTimer = null
let coordCallback = null
let coordLoopRunning = false // 循环运行标志

let cachedXAddr = 0 // x 的地址（z = +4, y = +8）
let cachedFlagAddr = 0 // 特征值地址
let cachedKey35Addr = 0 // 特征值 -188 处必须是 35
const CHECK_35 = 35

export function invalidateRwdzCache() {
	cachedXAddr = 0
	cachedFlagAddr = 0
	cachedKey35Addr = 0
	invalidateAddr('coordX');
	invalidateAddr('coordZ');
	invalidateAddr('coordY')
}
/**
 * 注册坐标地址的函数
 * @param {number} xAddr - X坐标的地址
 * @param {number} flagAddr - 标志地址
 */
function registerCoordAddrs(xAddr, flagAddr) {
	// 设置X坐标地址，类型为32位浮点数
	setAddr('coordX', xAddr, {
		type: 'F32'
	})
	// 设置Z坐标地址，类型为32位浮点数，偏移量为4字节
	setAddr('coordZ', xAddr + 4, {
		type: 'F32'
	})
	// 设置Y坐标地址，类型为32位浮点数，偏移量为8字节
	setAddr('coordY', xAddr + 8, {
		type: 'F32'
	})
	// 设置标志地址，类型为十六进制，并读取其值
	setAddr('flagAddr', flagAddr, {
		type: 'HEX',
		value: readHexU32(flagAddr)
	})
}
// ================= 缓存有效性校验 =================
// 用缓存的地址读一次，校验特征值是否还对，对就返回坐标，否则返回 null
function readFromCache() {
	if (!cachedXAddr) return null
	try {
		const hexStr = readHexU32(cachedFlagAddr)
		if (hexStr !== '0xC0BC5A1E') return null

		const c35 = Number(h5gg.getValue('0x' + cachedKey35Addr.toString(16), 'I32'))
		if (c35 !== CHECK_35) return null

		const x = Number(h5gg.getValue('0x' + cachedXAddr.toString(16), 'F32'))
		const z = Number(h5gg.getValue('0x' + (cachedXAddr + 4).toString(16), 'F32'))
		const y = Number(h5gg.getValue('0x' + (cachedXAddr + 8).toString(16), 'F32'))


		if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return null

		registerCoordAddrs(cachedXAddr, cachedFlagAddr)
		return {
			x,
			z,
			y
		}
	} catch (e) {
		return null
	}
}
// 人物地址（保留原全局变量，记录最后一次命中的 x 地址）
let playerAddr = 0

/**
 * 搜索玩家坐标地址（特征码定位）
 * 命中条件：flag 地址 -212 处 == 5 且 -188 处 == 35
 * 命中后 x 地址 = flag 地址 - 148（与 getPtr('rwdz') 返回的 x 地址一致）
 *
 * @returns {number} 命中返回 x 地址（>0）；未命中/异常返回 0
 */
function searchPlayerAddr() {
	try {
		h5gg.clearResults()
		h5gg.searchNumber('-1061397986', 'I32', '0x130000000', '0x170000000')
		// h5gg.searchNearby('35', 'I32', '0x60')
		//h5gg.searchNearby('3779', 'I32', '0x60')
		// h5gg.searchNumber('3779', 'I32', '0x130000000', '0x170000000')
		const cnt = h5gg.getResultsCount()
		if (cnt === 0) {
			h5gg.clearResults()
			return 0
		}
		const results = h5gg.getResults(cnt)
		if (!results || results.length === 0) {
			h5gg.clearResults()
			return 0
		}

		let foundXAddr = 0
		for (let i = 0; i < results.length; i++) {
			const addr = Number(results[i].address)
			if (!addr || addr <= 0) continue
			const add212 = addr - 212
			const add188 = addr - 188
			const v5 = Number(h5gg.getValue(add212, 'I32'))
			const v35 = Number(h5gg.getValue(add188, 'I32'))
			if (v5 === 5 && v35 === 35) {
				// flag 地址 = addr；x 地址 = flag - 148
				foundXAddr = addr - 148
				playerAddr = foundXAddr
			}
		}
		h5gg.clearResults()
		return foundXAddr
	} catch (e) {
		h5gg.clearResults()
		return 0
	}
}

// 首次定位：
// 1) 先 searchPlayerAddr() 特征码定位，命中直接回灌缓存；
// 2) 未命中才回退 getPtr('rwdz')，回灌缓存；
// 两条路径的缓存布局完全一致（flag = x+148, key35 = x-40）。
async function readByPtrAndCache() {
	// ---- 1) 优先特征码搜索 ----
	let xAddr = searchPlayerAddr()

	if (xAddr) {
		console.log('[coordRunner] 特征码命中 xAddr = 0x' + xAddr.toString(16))
	}

	// ---- 2) 特征码失败才走 getPtr('rwdz') ----
	if (!xAddr) {
		try {
			const raw = await getPtr('rwdz')
			if (raw) {
				// getPtr 可能返回 bigint 或 number，统一成 number，
				// 保证后续 cachedXAddr + 4 / +8 计算一致
				xAddr = typeof raw === 'bigint' ? Number(raw) : Number(raw)
			}
		} catch {
			return null
		}
		if (!xAddr) return null
		console.log('[coordRunner] 特征码未命中，回退 getPtr rwdz = 0x' + xAddr.toString(16))
	}

	try {
		const x = Number(h5gg.getValue('0x' + xAddr.toString(16), 'F32'))
		const z = Number(h5gg.getValue('0x' + (xAddr + 4).toString(16), 'F32'))
		const y = Number(h5gg.getValue('0x' + (xAddr + 8).toString(16), 'F32'))

		if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return null

		// ★ 回灌缓存，后续直接用 cachedXAddr
		cachedXAddr = xAddr
		cachedFlagAddr = xAddr + 148
		cachedKey35Addr = xAddr - 40
		registerCoordAddrs(cachedXAddr, cachedFlagAddr)
		return {
			x,
			z,
			y
		}
	} catch {
		return null
	}
}

// ================= 坐标读取 =================
/**
 * 读一次坐标：
 * 1. 有缓存 → 校验缓存，有效直接用
 * 2. 无缓存/缓存失效 → 特征码定位优先，失败回退 getPtr('rwdz')，回灌缓存
 */
export async function readCoordOnce() {
	const cached = readFromCache()
	if (cached) return cached

	const fresh = await readByPtrAndCache() // 首次 / 缓存失效才走这里
	if (fresh) return fresh

	// 都失败，清缓存，下次重新来
	invalidateRwdzCache()
	return null
}

/**
 * 确保地址已缓存（不返回坐标，只保证 cachedXAddr 有值）
 * 供 setCoordAxis / teleportTo 首次调用时用
 */
export async function ensureCoordAddrCached() {
	if (cachedXAddr) {
		// 验证一下缓存还有效
		if (readFromCache()) return true
		invalidateRwdzCache()
	}
	const fresh = await readByPtrAndCache()
	return !!fresh
}

// ================= 启动 / 停止坐标轮询 =================
/**
 * ★ 改：不立即 tick，延迟首次执行；加 running 标志
 * @param {Function} cb 回调 (coord) => void
 * @param {number} interval 轮询间隔 ms
 * @param {number} firstDelay 首次延迟 ms（避免 mounted 瞬间读内存）
 */
export function startCoordLoop(cb, interval = 500, firstDelay = 300) {
	stopCoordLoop()
	coordCallback = cb
	coordLoopRunning = true

	const tick = async () => {
		if (!coordLoopRunning || !coordCallback) return

		try {
			const c = await readCoordOnce()
			if (c && coordCallback && coordLoopRunning) coordCallback(c)
		} catch (e) {
			console.warn('[coordRunner] readCoordOnce 异常:', e)
		}

		if (coordLoopRunning && coordCallback) {
			coordTimer = setTimeout(tick, interval)
		}
	}

	// ★ 关键：首次延迟，避免 mounted 瞬间读内存
	coordTimer = setTimeout(tick, firstDelay)
}

export function stopCoordLoop() {
	coordLoopRunning = false
	if (coordTimer) {
		clearTimeout(coordTimer)
		coordTimer = null
	}
	coordCallback = null
}

// ================= 单轴 / 整体瞬移 =================
export async function setCoordAxis(axis, value) {
	const v = Number(value)
	if (!Number.isFinite(v)) return false

	const ok = await ensureCoordAddrCached()
	if (!ok || !cachedXAddr) return false

	const offset = axis === 'x' ? 0 : axis === 'z' ? 4 : 8
	h5gg.setValue('0x' + (cachedXAddr + offset).toString(16), v, 'F32')
	return true
}

export async function teleportTo(x, z, y) {
	const ok = await ensureCoordAddrCached()
	if (!ok || !cachedXAddr) return false
	h5gg.setValue('0x' + cachedXAddr.toString(16), x, 'F32')
	h5gg.setValue('0x' + (cachedXAddr + 4).toString(16), z, 'F32')
	h5gg.setValue('0x' + (cachedXAddr + 8).toString(16), y, 'F32')
	return true
}

// ================= 自动跑图（保持原逻辑） =================
let autoRunTimer = null
let autoRunRunning = false
let autoRunIndex = 0
let autoRunIntervalSec = 3.0
let autoRunStarting = false

export async function startAutoRun(opts = {}) {
	if (autoRunStarting) return
	autoRunStarting = true
	try {
		const {
			intervalSec = 3.0, reset = false, onStep, onFinish
		} = opts
		if (autoRunTimer) {
			clearTimeout(autoRunTimer)
			autoRunTimer = null
		}
		if (reset) autoRunIndex = 0
		autoRunIntervalSec = Number.isFinite(intervalSec) && intervalSec >= 0 ? intervalSec : 3.0
		autoRunRunning = true

		const step = async () => {
			if (!autoRunRunning) return
			try {
				if (autoRunIndex >= AUTO_RUN_POINTS.length) {
					stopAutoRun()
					try {
						onFinish && onFinish()
					} catch (e) {}
					return
				}
				const p = AUTO_RUN_POINTS[autoRunIndex]
				await teleportTo(p[0], p[1], p[2])
				if (!autoRunRunning) return
				try {
					onStep && onStep(autoRunIndex, AUTO_RUN_POINTS.length)
				} catch (e) {}
				autoRunIndex++
			} catch (e) {
				console.error('[coordRunner] step 异常:', e)
			} finally {
				if (autoRunRunning) autoRunTimer = setTimeout(step, autoRunIntervalSec * 1000)
			}
		}
		step()
	} finally {
		autoRunStarting = false
	}
}

export function stopAutoRun() {
	autoRunRunning = false
	if (autoRunTimer) {
		clearTimeout(autoRunTimer)
		autoRunTimer = null
	}
}
export function resetAutoRunIndex() {
	autoRunIndex = 0
}
export function isAutoRunRunning() {
	return autoRunRunning
}
export function getAutoRunProgress() {
	return {
		current: autoRunIndex,
		total: AUTO_RUN_POINTS.length
	}
}
export function resetAutoRunModule() {
	stopAutoRun()
	autoRunIndex = 0
	autoRunStarting = false
}

/**
 * ★ 同步获取人物 x 地址（不依赖异步 getPtr）
 * 1. 缓存有效 → 直接返回 cachedXAddr
 * 2. 否则同步特征码 searchPlayerAddr() → 命中回灌缓存并返回
 * 3. 都失败返回 0
 * @returns {number} x 地址（>0），失败 0
 */
export function getPlayerXAddrSync() {
	// 1) 缓存有效
	if (cachedXAddr) {
		try {
			const hexStr = readHexU32(cachedFlagAddr)
			if (hexStr === '0xC0BC5A1E') {
				const c35 = Number(h5gg.getValue('0x' + cachedKey35Addr.toString(16), 'I32'))
				if (c35 === CHECK_35) {
					const x = Number(h5gg.getValue('0x' + cachedXAddr.toString(16), 'F32'))
					const z = Number(h5gg.getValue('0x' + (cachedXAddr + 4).toString(16), 'F32'))
					const y = Number(h5gg.getValue('0x' + (cachedXAddr + 8).toString(16), 'F32'))
					if (Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(y)) {
						return cachedXAddr
					}
				}
			}
		} catch (e) {}
		invalidateRwdzCache()
	}

	// 2) 同步特征码
	const xAddr = searchPlayerAddr()
	if (xAddr) {
		// 回灌缓存
		cachedXAddr = xAddr
		cachedFlagAddr = xAddr + 148
		cachedKey35Addr = xAddr - 40
		try {
			registerCoordAddrs(cachedXAddr, cachedFlagAddr)
		} catch (e) {}
		console.log('[coordRunner] getPlayerXAddrSync 特征码命中 xAddr=0x' + xAddr.toString(16))
		return xAddr
	}

	// 3) 失败
	return 0
}