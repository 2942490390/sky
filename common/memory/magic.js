/**
 * @file 特征魔法模块。
 * @description
 * 搜索 9 个魔法槽位与卡槽数量地址，按槽位写入魔法 ID、时间与开关，并同步到地址注册表。
 * 参数来自 `config/magic.config.js`，魔法条目来自 `config/magicData.config.js`。
 */

import { setAddr } from '../core/addressRegistry.js'
import { writeSafe } from '../core/h5gg.js'
import { MAGIC_ITEMS_Length } from '../../config/magicData.config.js'
import { MAGIC_CONFIG } from '../../config/magic.config.js'

/** @type {Object<number, {id: number, time: number, switchAddr: number}>} 各槽位地址表 */
let Magic = {}
/** @type {?number} 卡槽数量地址 */
let magicCountAddr = null
/** @type {boolean} 是否已初始化 */
let inited = false

/** 每槽状态：null 或当前魔法 item.id */
let slotState = {
  1: null, 2: null, 3: null, 4: null,
  5: null, 6: null, 7: null, 8: null,
  9: null
}

/**
 * 初始化特征魔法地址（搜索槽位基准与卡槽数量）。
 * @returns {boolean} 是否初始化成功。
 */
export function initMagic() {
  try {
    if (typeof h5gg === 'undefined' || typeof h5gg.searchNumber !== 'function') {
      return false
    }

    resetMagic()

    // 1. 搜索槽位基准
    h5gg.clearResults()
    h5gg.searchNumber(MAGIC_CONFIG.searchFeatureI32, MAGIC_CONFIG.searchType, MAGIC_CONFIG.searchFrom, MAGIC_CONFIG.searchTo)
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }

    h5gg.searchNearby(MAGIC_CONFIG.searchNearbyFirst, MAGIC_CONFIG.searchNearbyType, MAGIC_CONFIG.searchNearbyRange)
    h5gg.searchNearby(MAGIC_CONFIG.searchNearbySecond, MAGIC_CONFIG.searchNearbyType, MAGIC_CONFIG.searchNearbyRange)
    if (h5gg.getResultsCount() === 0) {
      h5gg.clearResults()
      return false
    }

    h5gg.searchNumber(MAGIC_CONFIG.slotBaseFeature, MAGIC_CONFIG.searchNearbyType, MAGIC_CONFIG.searchFrom, MAGIC_CONFIG.searchTo)
    const c3 = h5gg.getResultsCount()
    if (c3 === 0) {
      h5gg.clearResults()
      return false
    }
    let sw1 = 0
    const cnt65536res = h5gg.getResults(c3)

    for (let i = 0; i < cnt65536res.length; i++) {
      const addr65536 = Number(cnt65536res[i].address)
      const verifyAddr = addr65536 + MAGIC_CONFIG.verifyOffset144
      const res = Number('0x' + verifyAddr.toString(16))
      const resup28 = res - MAGIC_CONFIG.verifyOffset28
      const resup68 = res - MAGIC_CONFIG.verifyOffset68

      if (Number(h5gg.getValue('0x' + resup28.toString(16), 'F64')) === MAGIC_CONFIG.verifyF64 &&
        Number(h5gg.getValue('0x' + resup68.toString(16), 'F64')) === MAGIC_CONFIG.verifyF64
      ) {
        sw1 = res + MAGIC_CONFIG.verifyOffset40
        break
      }
    }

    if (!sw1 || !Number.isFinite(sw1)) return false

    const id1 = sw1 - MAGIC_CONFIG.offsetId
    const time1 = sw1 - MAGIC_CONFIG.offsetTime

    Magic = {}
    for (let i = 1; i <= MAGIC_ITEMS_Length; i++) {
      const off = (i - 1) * MAGIC_CONFIG.slotStep
      Magic[i] = {
        id: id1 + off,
        time: time1 + off,
        switchAddr: sw1 + off
      }
    }

    // 2. 搜索卡槽数量地址
    h5gg.clearResults()
    h5gg.searchNumber(MAGIC_CONFIG.countFeatureF64, 'F64', MAGIC_CONFIG.searchFrom, MAGIC_CONFIG.searchTo)
    h5gg.searchNearby(MAGIC_CONFIG.countNearby, 'I64', MAGIC_CONFIG.searchNearbyRange)
    h5gg.searchNumber(MAGIC_CONFIG.countNearby, 'I64', MAGIC_CONFIG.searchFrom, MAGIC_CONFIG.searchTo)

    const cnt = h5gg.getResultsCount()
    if (cnt === 0) {
      h5gg.clearResults()
      return false
    }
    if (cnt > 0) {
      const res = h5gg.getResults(cnt)
      for (let j = 0; j < res.length; j++) {
        const addr307 = Number(res[j].address)
        const verifyAddr = addr307 - MAGIC_CONFIG.countOffset
        const resAddrup24 = addr307 - MAGIC_CONFIG.countVerifyOffset24
        const resAddr28 = addr307 - MAGIC_CONFIG.countVerifyOffset28
        const resAddr4 = addr307 - MAGIC_CONFIG.countVerifyOffset4
        try {
          if (Number(h5gg.getValue('0x' + resAddrup24.toString(16), 'I32')) === MAGIC_CONFIG.countVerifyValue24 &&
            Number(h5gg.getValue('0x' + resAddr28.toString(16), 'F64')) === MAGIC_CONFIG.countVerifyValue28 &&
            Number(h5gg.getValue('0x' + resAddr4.toString(16), 'I64')) === MAGIC_CONFIG.countVerifyValue4
          ) {
            magicCountAddr = verifyAddr
            setAddr('magicCount', magicCountAddr, { type: 'I32' })
            for (let i = 1; i <= MAGIC_ITEMS_Length; i++) {
              const m = Magic[i]
              setAddr('magicId' + i, m.id, { type: 'I32', note: 'sw - 0x28' })
              setAddr('magicTime' + i, m.time, { type: 'I32', note: 'sw - 0x14' })
              setAddr('magicSwitch' + i, m.switchAddr, { type: 'I32', note: 'sw' })
            }
            break
          }
        } catch (e) {
          h5gg.clearResults()
          return false
        }
      }
    }
    h5gg.clearResults()
    inited = true
    return true
  } catch (e) {
    return false
  }
}

/**
 * 是否已初始化完成。
 * @returns {boolean} 初始化状态。
 */
export function isMagicInitialized() {
  return inited
}

/**
 * 切换某个槽位的魔法（相同则关闭，不同则开启）。
 * @param {number} slot 槽位 1~9。
 * @param {{name: string, id: number}} item 魔法条目。
 * @returns {boolean} 操作是否成功。
 */
export function toggleMagic(slot, item) {
  if (!inited || !Magic[slot]) return false
  if (!item || item.id === undefined) return false

  const m = Magic[slot]
  const isSame = slotState[slot] === item.id

  if (isSame) {
    slotState[slot] = null
    writeSafe(m.id, 0, MAGIC_CONFIG.writeType)
    writeSafe(m.time, MAGIC_CONFIG.timeOff, MAGIC_CONFIG.writeType)
    writeSafe(m.switchAddr, MAGIC_CONFIG.switchOff, MAGIC_CONFIG.writeType)
  } else {
    slotState[slot] = item.id
    writeSafe(m.id, item.id, MAGIC_CONFIG.writeType)
    writeSafe(m.time, MAGIC_CONFIG.timeOn, MAGIC_CONFIG.writeType)
    writeSafe(m.switchAddr, MAGIC_CONFIG.switchOn, MAGIC_CONFIG.writeType)
  }

  if (magicCountAddr) {
    let anyOn = false
    for (let s = 1; s <= MAGIC_ITEMS_Length; s++) {
      if (slotState[s] !== null) {
        anyOn = true
        break
      }
    }
    writeSafe(magicCountAddr, anyOn ? MAGIC_CONFIG.countAnyOn : MAGIC_CONFIG.countAllOff, MAGIC_CONFIG.writeType)
  }

  return true
}

/**
 * 关闭所有魔法槽位。
 * @returns {void}
 */
export function closeAllMagic() {
  if (!inited) return
  for (let s = 1; s <= MAGIC_ITEMS_Length; s++) {
    if (!Magic[s]) continue
    writeSafe(Magic[s].id, 0, MAGIC_CONFIG.writeType)
    writeSafe(Magic[s].time, MAGIC_CONFIG.timeOff, MAGIC_CONFIG.writeType)
    writeSafe(Magic[s].switchAddr, MAGIC_CONFIG.switchOff, MAGIC_CONFIG.writeType)
    slotState[s] = null
  }
  if (magicCountAddr) {
    writeSafe(magicCountAddr, MAGIC_CONFIG.countAllOff, MAGIC_CONFIG.writeType)
  }
}

/**
 * 获取全部槽位当前状态快照。
 * @returns {Object<number, number|null>} 槽位状态。
 */
export function getSlotState() {
  return { ...slotState }
}

/**
 * 判断某槽位是否开启了指定魔法。
 * @param {number} slot 槽位。
 * @param {number} itemId 魔法 ID。
 * @returns {boolean} 是否开启。
 */
export function isSlotOn(slot, itemId) {
  return slotState[slot] === itemId
}

/**
 * 获取全部魔法槽位的地址列表（供开发者面板使用）。
 * @returns {Array<{slot: number, id: number|null, time: number|null, switchAddr: number|null}>} 地址列表。
 */
export function getMagicAddrList() {
  const list = []
  for (let i = 1; i <= MAGIC_ITEMS_Length; i++) {
    if (Magic[i]) {
      list.push({
        slot: i,
        id: Magic[i].id,
        time: Magic[i].time,
        switchAddr: Magic[i].switchAddr
      })
    } else {
      list.push({ slot: i, id: null, time: null, switchAddr: null })
    }
  }
  return list
}

/**
 * 获取魔法卡槽数量地址。
 * @returns {number|null} 卡槽数量地址。
 */
export function getMagicCountAddr() {
  return magicCountAddr
}

/**
 * 将数字地址格式化为十六进制字符串。
 * @param {number|string|null} addr 地址。
 * @returns {string} `0x...` 或 `-`。
 */
export function fmtAddr(addr) {
  if (addr === null || addr === undefined) return '-'
  const n = Number(addr)
  if (!Number.isFinite(n) || n <= 0) return '-'
  try {
    return '0x' + n.toString(16)
  } catch (e) {
    return '-'
  }
}

/**
 * 重置魔法模块的地址缓存与槽位状态。
 * @returns {void}
 */
export function resetMagic() {
  Magic = {}
  magicCountAddr = null
  inited = false
  for (let s = 1; s <= MAGIC_ITEMS_Length; s++) slotState[s] = null
}
