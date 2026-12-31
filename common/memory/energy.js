/**
 * @file 无限能量 / 无限氧气 / 无限烟花 / 全局加速。
 * @description
 * 所有搜索参数、写入周期与文案来自 `config/energy.config.js`。
 * 统一通过 `getPtr` / `writeSafe` 读写内存，并向地址注册表上报地址。
 */

import { writeSafe, getPtr } from '../core/h5gg.js'
import { setAddr } from '../core/addressRegistry.js'
import {
  ENERGY_SEARCH_CONFIG,
  ENERGY_LOOP_CONFIG,
  OXYGEN_LOOP_CONFIG,
  FIREWORK_LOOP_CONFIG,
  SPEED_SEARCH_CONFIG,
  SPEED_LOOP_CONFIG,
  ENERGY_TEXT
} from '../../config/energy.config.js'

// ================= 无限能量 =================
/** @type {?ReturnType<typeof setTimeout>} 能量循环定时器 */
let energyTimer = null
/** @type {?number} 能量地址缓存 */
let energyAddr = null

/**
 * 校验候选地址列表并返回能量地址。
 * @private
 * @param {Array<{address: string|number}>} results 搜索候选列表。
 * @returns {number|null} 命中返回能量地址，否则返回 null。
 */
function validateEnergyCandidates(results) {
  if (!results || results.length === 0) return null
  for (let i = 0; i < results.length; i++) {
    const base = Number(results[i].address)
    if (!base || base <= 0) continue
    try {
      const vA = Number(h5gg.getValue('0x' + (base + ENERGY_SEARCH_CONFIG.offsetA).toString(16), 'I32'))
      const vB = Number(h5gg.getValue('0x' + (base + ENERGY_SEARCH_CONFIG.offsetB).toString(16), 'I32'))
      if (vA === Number(ENERGY_SEARCH_CONFIG.featureA) && vB === ENERGY_SEARCH_CONFIG.featureC) {
        return base + ENERGY_SEARCH_CONFIG.resultOffset
      }
    } catch (e) {
      continue
    }
  }
  return null
}

/**
 * 搜索能量地址（特征值三步逻辑 + 邻近优先）。
 * @returns {Promise<number|null>} 能量地址。
 */
export async function findEnergyAddr() {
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
    h5gg.clearResults()
    h5gg.searchNumber(
      ENERGY_SEARCH_CONFIG.featureA,
      ENERGY_SEARCH_CONFIG.searchType,
      ENERGY_SEARCH_CONFIG.searchFrom,
      ENERGY_SEARCH_CONFIG.searchTo
    )
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      console.warn(ENERGY_TEXT.featureNotFound + ENERGY_SEARCH_CONFIG.featureA)
      return null
    }

    h5gg.searchNearby(ENERGY_SEARCH_CONFIG.featureB, ENERGY_SEARCH_CONFIG.searchType, ENERGY_SEARCH_CONFIG.nearbyRange)
    let cnt = h5gg.getResultsCount()
    let results = []
    if (cnt > 0) {
      results = h5gg.getResults(Math.min(cnt, ENERGY_SEARCH_CONFIG.maxCheck)) || []
      console.log(ENERGY_TEXT.nearbyHit + cnt + ENERGY_TEXT.nearbyHitSuffix)
    }
    h5gg.clearResults()

    let found = validateEnergyCandidates(results)
    if (found) {
      energyAddr = found
      setAddr(ENERGY_SEARCH_CONFIG.addrKey, energyAddr, { type: ENERGY_SEARCH_CONFIG.readType })
      console.log(ENERGY_TEXT.nearbySuccess + found.toString(16))
      return found
    }

    h5gg.searchNumber(
      ENERGY_SEARCH_CONFIG.featureB,
      ENERGY_SEARCH_CONFIG.searchType,
      ENERGY_SEARCH_CONFIG.searchFrom,
      ENERGY_SEARCH_CONFIG.searchTo
    )
    cnt = h5gg.getResultsCount()
    if (cnt > 0) {
      results = h5gg.getResults(Math.min(cnt, ENERGY_SEARCH_CONFIG.maxCheck)) || []
      console.log(ENERGY_TEXT.fallbackHit + cnt + ENERGY_TEXT.nearbyHitSuffix)
    }
    h5gg.clearResults()

    found = validateEnergyCandidates(results)
    if (found) {
      energyAddr = found
      setAddr(ENERGY_SEARCH_CONFIG.addrKey, energyAddr, { type: ENERGY_SEARCH_CONFIG.readType })
      console.log(ENERGY_TEXT.fallbackSuccess + found.toString(16))
      return found
    }

    console.warn(ENERGY_TEXT.allCandidatesFailed)
    return null
  } catch (e) {
    console.error(ENERGY_TEXT.searchError, e)
    try { h5gg.clearResults() } catch (_) {}
    return null
  }
}

/**
 * 获取能量地址（缓存优先 → 搜索 → 指针兜底）。
 * @returns {Promise<number|null>} 能量地址。
 */
export async function getEnergyAddr() {
  if (energyAddr && energyAddr > 0) {
    try {
      const v = Number(h5gg.getValue('0x' + energyAddr.toString(16), 'F32'))
      if (Number.isFinite(v)) return energyAddr
    } catch (e) {}
    energyAddr = null
  }

  const found = await findEnergyAddr()
  if (found) return found

  try {
    const ptr = await getPtr(ENERGY_SEARCH_CONFIG.pointerKey)
    if (ptr && ptr > 0) {
      energyAddr = ptr
      setAddr(ENERGY_SEARCH_CONFIG.addrKey, energyAddr, { type: ENERGY_SEARCH_CONFIG.readType })
      console.log(ENERGY_TEXT.pointerFallback + ptr.toString(16))
      return ptr
    }
  } catch (e) {
    console.error(ENERGY_TEXT.pointerError, e)
  }

  return null
}

/**
 * 无限能量循环写入。
 * @param {boolean} checked 是否开启。
 * @param {number} [num=99] 写入值。
 * @returns {Promise<void>} 无返回值。
 */
export async function energyLoop(checked, num = ENERGY_LOOP_CONFIG.defaultValue) {
  if (energyTimer) {
    clearTimeout(energyTimer)
    energyTimer = null
  }
  if (!checked) return

  const addr = await getEnergyAddr()
  if (!addr) return

  writeSafe(addr, num, ENERGY_LOOP_CONFIG.writeType)
  energyTimer = setTimeout(() => energyLoop(true, num), ENERGY_LOOP_CONFIG.intervalMs)
}

/**
 * 停止无限能量循环（保留地址缓存）。
 * @returns {void}
 */
export function stopEnergyLoop() {
  if (energyTimer) {
    clearTimeout(energyTimer)
    energyTimer = null
  }
}

/**
 * 清除能量地址缓存。
 * @returns {void}
 */
export function clearEnergyAddr() {
  energyAddr = null
}

// ================= 无限氧气 =================
/** @type {?ReturnType<typeof setTimeout>} 氧气循环定时器 */
let oxygenTimer = null
/** @type {?number} 氧气地址（能量地址 + 偏移） */
let oxygenAddr = null

/**
 * 无限氧气循环写入。
 * @param {boolean} checked 是否开启。
 * @param {number} [num=1] 写入值。
 * @returns {Promise<void>} 无返回值。
 */
export async function oxygenLoop(checked, num = OXYGEN_LOOP_CONFIG.defaultValue) {
  if (oxygenTimer) {
    clearTimeout(oxygenTimer)
    oxygenTimer = null
  }
  if (!checked) return

  const energyAddrLocal = await getEnergyAddr()
  if (!energyAddrLocal) return
  oxygenAddr = energyAddrLocal + OXYGEN_LOOP_CONFIG.energyOffset

  writeSafe(oxygenAddr, num, OXYGEN_LOOP_CONFIG.writeType)
  oxygenTimer = setTimeout(() => oxygenLoop(true, num), OXYGEN_LOOP_CONFIG.intervalMs)
}

/**
 * 停止无限氧气循环并清除地址。
 * @returns {void}
 */
export function stopOxygenLoop() {
  if (oxygenTimer) {
    clearTimeout(oxygenTimer)
    oxygenTimer = null
  }
  oxygenAddr = null
}

// ================= 无限烟花 =================
/** @type {?ReturnType<typeof setTimeout>} 烟花循环定时器 */
let fireworkTimer = null
/** @type {?number} 烟花地址缓存 */
let fireworkAddr = null

/**
 * 无限烟花循环写入。
 * @param {boolean} checked 是否开启。
 * @param {number} [num=5] 写入值。
 * @returns {Promise<void>} 无返回值。
 */
export async function fireworkLoop(checked, num = FIREWORK_LOOP_CONFIG.defaultValue) {
  if (fireworkTimer) {
    clearTimeout(fireworkTimer)
    fireworkTimer = null
  }
  if (!checked) return

  if (!fireworkAddr) {
    fireworkAddr = await getPtr(FIREWORK_LOOP_CONFIG.pointerKey)
    uni.showToast({
      icon: 'none',
      title: fireworkAddr
        ? FIREWORK_LOOP_CONFIG.toastPrefix + fireworkAddr.toString(16)
        : FIREWORK_LOOP_CONFIG.notFoundText
    })
  }
  if (!fireworkAddr) return

  writeSafe(fireworkAddr, num, FIREWORK_LOOP_CONFIG.writeType)
  fireworkTimer = setTimeout(() => fireworkLoop(true, num), FIREWORK_LOOP_CONFIG.intervalMs)
}

/**
 * 停止无限烟花循环并清除地址。
 * @returns {void}
 */
export function stopFireworkLoop() {
  if (fireworkTimer) {
    clearTimeout(fireworkTimer)
    fireworkTimer = null
  }
  fireworkAddr = null
}

// ================= 全局加速 =================
/** @type {?ReturnType<typeof setTimeout>} 加速循环定时器 */
let speedTimer = null
/** @type {?number} 加速地址缓存 */
let speedAddr = null
/** @type {number} 当前加速倍率 */
let currentSpeed = SPEED_LOOP_CONFIG.defaultSpeed

/**
 * 搜索全局加速地址。
 * @returns {Promise<number|null>} 加速地址。
 */
export async function findSpeedAddr() {
  try {
    if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
      return null
    }

    if (speedAddr) {
      try {
        const test = h5gg.getValue('0x' + speedAddr.toString(16), SPEED_SEARCH_CONFIG.readType)
        if (test !== undefined && test !== null) {
          console.log(ENERGY_TEXT.speedCacheLog + speedAddr.toString(16))
          return speedAddr
        }
      } catch (e) {
        speedAddr = null
      }
    }

    h5gg.clearResults()
    h5gg.searchNumber(
      SPEED_SEARCH_CONFIG.featureI32,
      SPEED_SEARCH_CONFIG.searchType,
      SPEED_SEARCH_CONFIG.searchFrom,
      SPEED_SEARCH_CONFIG.searchTo
    )
    h5gg.searchNearby(SPEED_SEARCH_CONFIG.nearbyValue, SPEED_SEARCH_CONFIG.readType, SPEED_SEARCH_CONFIG.nearbyRange)

    const count = h5gg.getResultsCount()
    if (!count) {
      h5gg.clearResults()
      return null
    }

    const raw = h5gg.getResults(count) || []
    console.log(ENERGY_TEXT.speedSearchLog, ...raw.map(r => r.address))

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
      if (item.type !== SPEED_SEARCH_CONFIG.searchType) continue

      const addrNum = Number(item.address)
      if (!Number.isFinite(addrNum) || addrNum <= 0) continue

      let v0
      if (item.value !== undefined && item.value !== null) {
        v0 = Number(item.value)
      } else {
        try {
          v0 = Number(h5gg.getValue(item.address, SPEED_SEARCH_CONFIG.searchType))
        } catch (e) {
          continue
        }
      }
      if (v0 !== SPEED_SEARCH_CONFIG.featureValue) continue

      const bAddr = addrNum + SPEED_SEARCH_CONFIG.offsetNext
      if (!addrSet.has(bAddr)) continue

      const bAddrHex = '0x' + bAddr.toString(16)
      console.log(ENERGY_TEXT.speedValidateLog, bAddrHex)
      let v1
      try {
        v1 = Number(h5gg.getValue(bAddrHex, SPEED_SEARCH_CONFIG.readType))
      } catch (e) {
        continue
      }
      if (Math.abs(v1 - SPEED_SEARCH_CONFIG.validateValue) > SPEED_SEARCH_CONFIG.validateEpsilon) continue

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

/**
 * 全局加速循环写入。
 * @param {boolean} enabled 是否开启。
 * @param {number} [value] 加速倍率。
 * @returns {Promise<void>} 无返回值。
 */
export async function speedLoop(enabled, value) {
  if (speedTimer) {
    clearTimeout(speedTimer)
    speedTimer = null
  }

  if (!enabled) {
    if (speedAddr) {
      writeSafe(speedAddr, SPEED_LOOP_CONFIG.resetSpeed, SPEED_LOOP_CONFIG.writeType)
    }
    currentSpeed = SPEED_LOOP_CONFIG.resetSpeed
    return
  }

  if (typeof value === 'number' && !isNaN(value)) currentSpeed = value

  if (!speedAddr) {
    speedAddr = await findSpeedAddr()
    setAddr(SPEED_SEARCH_CONFIG.addrKey, speedAddr, { type: SPEED_SEARCH_CONFIG.readType })
  }
  if (!speedAddr) return

  writeSafe(speedAddr, currentSpeed, SPEED_LOOP_CONFIG.writeType)
  speedTimer = setTimeout(() => speedLoop(true), SPEED_LOOP_CONFIG.intervalMs)
}

/**
 * 设置当前加速倍率并立即写入。
 * @param {number} value 加速倍率。
 * @returns {void}
 */
export function setSpeed(value) {
  if (typeof value !== 'number' || isNaN(value)) return
  currentSpeed = value
  if (speedAddr) {
    writeSafe(speedAddr, currentSpeed, SPEED_LOOP_CONFIG.writeType)
    setAddr(SPEED_SEARCH_CONFIG.addrKey, speedAddr, { type: SPEED_SEARCH_CONFIG.readType, value: currentSpeed })
  }
}

/**
 * 停止全局加速循环并恢复默认速度。
 * @returns {void}
 */
export function stopSpeedLoop() {
  if (speedTimer) {
    clearTimeout(speedTimer)
    speedTimer = null
  }
  if (speedAddr) {
    writeSafe(speedAddr, SPEED_LOOP_CONFIG.resetSpeed, SPEED_LOOP_CONFIG.writeType)
  }
  currentSpeed = SPEED_LOOP_CONFIG.resetSpeed
}

/**
 * 清除加速地址缓存。
 * @returns {void}
 */
export function clearSpeedAddr() {
  speedAddr = null
}

/**
 * 清理能量模块的全部地址缓存（供统一缓存清理入口调用）。
 * @returns {void}
 */
export function clearEnergyCaches() {
  energyAddr = null
  oxygenAddr = null
  fireworkAddr = null
  speedAddr = null
}
