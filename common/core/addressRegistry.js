/**
 * @file 全局地址注册表。
 * @description
 * 所有模块拿到内存地址后通过 {@link setAddr} 注册到这里，
 * 开发监控页通过响应式分组与刷新方法实时读取地址和值。
 */

import { reactive, computed } from 'vue'
import {
  GROUPS,
  ADDR_META as ADDR_META_BASE,
  SHIELD_PLAYER_COUNT,
  MAGIC_SLOT_COUNT_FOR_META,
  MAGIC_SLOT_TITLES_FOR_META,
  DYNAMIC_ADDR_CONFIG
} from '../../config/addressRegistry.config.js'

// ============ 分组与元信息 ============
export { GROUPS }

/**
 * 地址元信息表（可变副本，初始化时补充动态条目）。
 * key 到 { label, group, type, desc } 的映射。
 * @type {Record<string, {label: string, group: string, type: string, desc?: string, noRefresh?: boolean}>}
 */
export const ADDR_META = { ...ADDR_META_BASE }

// ============ 动态补充 meta（能量盾玩家 + 魔法槽）============
// 能量盾：每名玩家 3 类地址
for (let i = 0; i < SHIELD_PLAYER_COUNT; i++) {
  const tag = i === 0
    ? DYNAMIC_ADDR_CONFIG.shieldTagSelf
    : DYNAMIC_ADDR_CONFIG.shieldTagOther + (i + 1)
  ADDR_META['nldMain' + i] = { label: tag + DYNAMIC_ADDR_CONFIG.shieldDescSuffix, group: 'shield', type: 'F32', desc: 'player' + (i + 1) + ' - 0xE8' }
  ADDR_META['nldOther' + i] = { label: tag + DYNAMIC_ADDR_CONFIG.otherDescSuffix, group: 'shield', type: 'F32', desc: 'player' + (i + 1) + ' - 0x120' }
  ADDR_META['nldSelf' + i] = { label: tag + DYNAMIC_ADDR_CONFIG.selfDescSuffix, group: 'shield', type: 'F32', desc: 'player' + (i + 1) + ' - 0x114' }
}

// 魔法：9 槽 × 3 类
for (let i = 1; i <= MAGIC_SLOT_COUNT_FOR_META; i++) {
  const t = MAGIC_SLOT_TITLES_FOR_META[i - 1] || ('槽' + i)
  ADDR_META['magicId' + i] = { label: t + '·魔法ID', group: 'energy', type: 'I32', desc: 'sw - 0x28' }
  ADDR_META['magicTime' + i] = { label: t + '·时间', group: 'energy', type: 'I32', desc: 'sw - 0x14' }
  ADDR_META['magicSwitch' + i] = { label: t + '·开关', group: 'energy', type: 'I32', desc: 'sw' }
}

// ============ 响应式地址表 ============
const state = reactive({
  entries: {}
})

/**
 * 地址条目类型。
 * @typedef {Object} AddrEntry
 * @property {string} key 地址标识。
 * @property {string} hex 十六进制地址。
 * @property {number} num 数字地址。
 * @property {string} type 读取类型。
 * @property {*} value 最近一次读取的值。
 * @property {string} note 备注。
 * @property {boolean} ok 地址是否有效。
 * @property {boolean} noRefresh 是否禁用自动刷新。
 * @property {\Function|null} derive 派生值计算函数。
 * @property {number} ts 更新时间戳。
 * @property {Array<{hex: string, ts: number}>} history 历史地址记录。
 */

/**
 * 设置或更新内存地址信息。
 * @param {string} key 地址标识符。
 * @param {number|string} addr 内存地址（数字或 `0x` 十六进制字符串）。
 * @param {Object} [opts={}] 可选配置。
 * @param {string} [opts.type] 地址类型。
 * @param {*} [opts.value] 地址值。
 * @param {string} [opts.note] 地址备注。
 * @param {boolean} [opts.ok] 地址是否有效。
 * @param {boolean} [opts.noRefresh] 是否禁用自动刷新。
 * @param {Function|null} [opts.derive] 派生值计算函数。
 * @returns {void}
 */
export function setAddr(key, addr, opts = {}) {
  if (!ADDR_META[key]) {
    ADDR_META[key] = {
      label: key,
      group: 'other',
      type: opts.type || 'BASE',
      desc: ''
    }
  }

  let num = 0
  let hex = ''

  if (typeof addr === 'number' && Number.isFinite(addr) && addr > 0) {
    num = addr
    hex = '0x' + addr.toString(16)
  } else if (typeof addr === 'string' && /^0x[0-9a-fA-F]+$/.test(addr)) {
    hex = addr.toLowerCase()
    try {
      num = parseInt(addr, 16)
    } catch (e) {
      num = 0
    }
  }

  const prev = state.entries[key]
  const sameAddr = prev && prev.num === num && num > 0

  state.entries[key] = {
    key,
    hex: hex || '',
    num,
    type: opts.type || (prev && prev.type) || ADDR_META[key].type || 'BASE',

    // 传入 value 时使用新值，否则保留旧值，避免刷新前被清空
    value: opts.value !== undefined ? opts.value : (prev ? prev.value : ''),
    note: opts.note !== undefined ? opts.note : (prev ? prev.note : ''),
    ok: opts.ok !== undefined ? opts.ok : (num > 0),
    noRefresh: opts.noRefresh !== undefined ? opts.noRefresh : (prev ? prev.noRefresh : false),
    derive: opts.derive !== undefined ? opts.derive : (prev ? prev.derive : null),
    ts: sameAddr ? prev.ts : Date.now(),
    history: sameAddr
      ? (prev.history || [])
      : (prev ? [...(prev.history || []).slice(-4), { hex: prev.hex, ts: prev.ts }].filter(x => x.hex && x.hex !== '0x0') : [])
  }
}

/**
 * 标记地址失效。
 * @param {string} key 地址标识符。
 * @param {string} [note='已失效'] 失效备注。
 * @returns {void}
 */
export function invalidateAddr(key, note = '已失效') {
  const prev = state.entries[key]
  if (!prev) return
  state.entries[key] = { ...prev, ok: false, note, ts: Date.now() }
}

/**
 * 清空所有已注册地址。
 * @returns {void}
 */
export function clearAllAddrs() {
  Object.keys(state.entries).forEach(k => delete state.entries[k])
}

/**
 * 按 key 查询单个地址条目。
 * @param {string} key 地址标识符。
 * @returns {AddrEntry|null} 地址条目或 null。
 */
export function getAddr(key) {
  return state.entries[key] || null
}

/**
 * 获取全部地址条目（响应式对象）。
 * @returns {Record<string, AddrEntry>} 地址表。
 */
export function getAllEntries() {
  return state.entries
}

/** 按分组聚合后的地址列表（响应式）。 */
export const groupedEntries = computed(() => {
  const result = {}
  for (const g in GROUPS) result[g] = []
  for (const key in state.entries) {
    const e = state.entries[key]
    const meta = ADDR_META[key] || { group: 'other' }
    const g = meta.group
    if (!result[g]) result[g] = []
    result[g].push({
      ...e,
      label: meta.label || key,
      metaType: meta.type || 'BASE',
      desc: meta.desc || ''
    })
  }
  for (const g in result) {
    result[g].sort((a, b) => (a.label || '').localeCompare(b.label || ''))
  }
  return result
})

/** 有效地址数量统计（响应式）。 */
export const stats = computed(() => {
  let total = 0
  let ok = 0
  for (const k in state.entries) {
    total++
    if (state.entries[k].ok) ok++
  }
  return { total, ok, bad: total - ok }
})

/**
 * 批量刷新内存值并写回条目的 value 字段（供开发监控页使用）。
 * - BASE 类型用 U64 读指针值并格式化为 `0x...`
 * - HEX 类型用 U32 读并格式化为 8 位大写十六进制
 * - 其它类型按各自类型读取，F32 保留 6 位小数
 * @param {(addrHex: string, type: string) => any} getValueFn 读取函数。
 * @returns {void}
 */
export function refreshValues(getValueFn) {
  if (typeof getValueFn !== 'function') return

  for (const key in state.entries) {
    const e = state.entries[key]
    if (!e.hex) continue
    if (e.noRefresh) continue

    if (typeof e.derive === 'function') {
      try {
        const v = e.derive(getValueFn)
        const sv = v == null ? '' : String(v)
        if (e.value !== sv) e.value = sv
      } catch (err) {}
      continue
    }

    try {
      let v = null

      if (e.type === 'BASE') {
        const raw = getValueFn(e.hex, 'U64')
        if (raw === null || raw === undefined) continue

        let n
        if (typeof raw === 'bigint') {
          n = raw
        } else if (typeof raw === 'string') {
          try {
            n = BigInt(raw)
          } catch (e) {
            n = BigInt(Math.trunc(Number(raw)))
          }
        } else {
          n = BigInt(Math.trunc(Number(raw)))
        }

        if (n <= 0n) {
          if (e.value !== '') e.value = ''
          continue
        }
        v = '0x' + n.toString(16)
      } else if (e.type === 'HEX') {
        const raw = getValueFn(e.hex, 'U32')
        if (raw === null || raw === undefined) continue
        const n = Number(raw)
        if (!Number.isFinite(n)) continue
        v = '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0')
      } else if (e.type === 'F32') {
        const raw = getValueFn(e.hex, 'F32')
        if (raw === null || raw === undefined) continue
        const n = Number(raw)
        if (!Number.isFinite(n)) continue
        v = parseFloat(n.toFixed(6))
      } else if (e.type === 'I64' || e.type === 'U64') {
        const raw = getValueFn(e.hex, e.type)
        if (raw === null || raw === undefined) continue
        v = String(raw)
      } else if (e.type === 'STR' || e.type === 'STRING') {
        const raw = getValueFn(e.hex, 'STR')
        if (raw === null || raw === undefined) continue
        v = String(raw)
      } else {
        const raw = getValueFn(e.hex, e.type)
        if (raw === null || raw === undefined) continue
        const n = Number(raw)
        if (!Number.isFinite(n)) continue
        v = n
      }

      // 只在值变化时写回，避免触发无意义重渲染
      if (e.value !== v) e.value = v
    } catch (err) {
      // 单个地址读失败不影响其他地址
    }
  }
}
