<template>
    <view class="near-app">
        <!-- ===== 顶部返回条 ===== -->
        <view class="back-bar">
            <view class="near-btn ghost small" @click="onBack">← 返回</view>
            <text class="back-title">邻近规律扫描器</text>
            <view style="flex:1"></view>
            <text class="back-total" v-if="hitCount > 0">共 {{ hitCount }} 条</text>
        </view>

        <!-- ===== 搜索面板（可折叠） ===== -->
        <view class="near-inputbar">
            <view class="panel-header" @click="inputbarOpen = !inputbarOpen">
                <text class="panel-title">🔍 搜索面板</text>
                <text class="panel-toggle">{{ inputbarOpen ? '▲ 收起' : '▼ 展开' }}</text>
            </view>
            <view class="panel-body" v-show="inputbarOpen">
                <view class="near-row">
                    <text class="near-label">地址</text>
                    <input class="near-input" v-model="inAddr" placeholder="0x102345678" spellcheck="false" />
                </view>
                <view class="near-row">
                    <text class="near-label">数值</text>
                    <input class="near-input" v-model="inValue" placeholder="例如 100 或 3.14 或 50~200"
                        spellcheck="false" />
                </view>
                <view class="near-row">
                    <text class="near-label">指数</text>
                    <input class="near-input" v-model="inShift" placeholder="20（默认2^20，最大2^32）" spellcheck="false" />
                </view>
                <view class="near-row">
                    <text class="near-label">类型</text>
                    <view class="seg">
                        <view v-for="t in ALL_TYPES" :key="t" class="seg-btn" :class="{ on: CUR_TYPE === t }"
                            @click="CUR_TYPE = t">{{ t }}</view>
                    </view>
                    <view class="opt" title="写入验证会真实写入再回滚，对代码页有崩溃风险" @click="inProbe = !inProbe">
                        <view class="mini-chk" :class="{ on: inProbe }"></view>
                        <text>精确权限探测</text>
                    </view>
                    <view class="near-btn" :class="{ disabled: scanning }" @click="onScanSafe"
                        style="margin-left:auto;">
                        {{ scanning ? '扫描中…' : '开始扫描' }}
                    </view>
                </view>
            </view>
        </view>

        <!-- ===== 状态栏 ===== -->
        <view class="status">
            <text>{{ statusText }}</text>
            <text class="toggle-link" @click="inputbarOpen = !inputbarOpen">展开/收起搜索</text>
        </view>

        <!-- ===== 工具栏（可折叠） ===== -->
        <view class="near-toolbar" v-show="toolbarOpen">
            <input class="near-input" v-model="inSetVal" placeholder="赋值数值（对勾选地址生效）" />
            <text class="sel-info">已选 {{ selectedCount }}</text>
            <view class="near-btn ghost" @click="setAllChecks(true)">全选</view>
            <view class="near-btn ghost" @click="toggleAllChecks">反选</view>
            <view class="near-btn danger" @click="applyValues">批量赋值</view>
        </view>

        <!-- ===== 结果头 ===== -->
        <view class="result-head">
            <text>命中：<text class="hit-count">{{ hitCount }}</text></text>
            <view style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <view class="near-btn ghost small" :class="{ disabled: !LAST_DATA }" @click="refreshSafe">🔄 刷新值</view>
                <text class="toggle-link" @click="toggleMultiType">{{ mtShow ? '▾ 多类型' : '▸ 多类型' }}</text>
                <text class="toggle-link" @click="toolbarOpen = !toolbarOpen">▾ 工具栏</text>
                <view class="near-btn ghost small" @click="onCopyJson">复制JSON</view>
            </view>
        </view>

        <!-- ===== 结果列表：虚拟滚动 ===== -->
        <scroll-view class="near-list" scroll-y :scroll-top="scrollTopPx" @scroll="onScroll">
            <view class="list-spacer" :style="{ height: totalHeightPx + 'px' }">
                <view v-for="item in visibleItems" :key="item._idx" class="item" :class="{ sel: item._checked }"
                    :style="{ top: item._top + 'px' }" :data-idx="item._idx">
                    <view class="chk" :class="{ on: item._checked }" @click.stop="onCheck(item)"></view>
                    <text class="idx">{{ item._idx + 1 }}</text>
                    <text class="addr">{{ item.address }}</text>
                    <text class="val">{{ item.value }}</text>
                    <text class="off">
                        Δ {{ item.offset }} <text style="opacity:.6">({{ item.offsetHex }} · {{ item.offsetSlots
                            }}槽)</text>
                    </text>
                    <text class="perm" :class="item.perm">{{ PERM_TEXT[item.perm] || '未知' }}</text>
                    <text class="cp" @click.stop="copyText(item.address)">复制</text>

                    <!-- 多类型小字 -->
                    <view class="multitype" :class="{ show: mtShow }">
                        <text v-for="t in ALL_TYPES.filter(x => x !== item.type)" :key="t" class="mt-item"
                            :class="{ bad: item.types[t] === null }">
                            <text class="t">{{ t }}</text>
                            <text class="v">{{ formatMt(item.types[t], t) }}</text>
                        </text>
                    </view>
                </view>
            </view>
            <view v-if="LAST_DATA && LAST_DATA.matches.length > MAX_RENDER" class="more-tip">
                仅渲染前 {{ MAX_RENDER }} 条（共 {{ LAST_DATA.matches.length }} 命中），完整数据走「复制JSON」
            </view>
        </scroll-view>

        <!-- ===== toast ===== -->
        <view class="toast" :class="{ show: toastVisible }">{{ toastMsg }}</view>
    </view>
</template>

<script setup>
/**
 * @file 邻近规律扫描器（NearbyScan）。
 * @description
 * 以指定地址为中心，在 ±2^指数 范围内扫描匹配目标值的槽位，
 * 支持区间匹配、多类型读取、权限探测、虚拟滚动、批量赋值与结果刷新。
 * 参数来自 `config/nearbyScan.config.js`。
 */

import { computed, onMounted, ref, shallowRef, triggerRef } from 'vue'
import { NEARBY_SCAN_CONFIG as CFG, NEARBY_SCAN_TEXT as TEXT } from '@/config/nearbyScan.config.js'

/* ========== 常量 ========== */
const TYPE_SIZE = CFG.typeSize
const ALL_TYPES = CFG.allTypes
const MAX_SHIFT = CFG.maxShift
const MAX_RENDER = CFG.maxRender
const PERM_TEXT = CFG.permText
const ITEM_BASE_HEIGHT = CFG.itemBaseHeight
const ITEM_MT_EXTRA = CFG.itemMtExtra
const OVERSCAN = CFG.overscan

/* ========== 响应式状态 ========== */
/** 中心地址输入 */
const inAddr = ref('')
/** 目标值输入 */
const inValue = ref('')
/** 指数输入（2^shift） */
const inShift = ref(CFG.defaultShift)
/** 是否开启权限探测 */
const inProbe = ref(false)
/** 当前读取类型 */
const CUR_TYPE = ref(CFG.defaultType)

/** 搜索面板是否展开 */
const inputbarOpen = ref(true)
/** 工具栏是否展开 */
const toolbarOpen = ref(false)
/** 是否展示多类型列 */
const mtShow = ref(false)
/** 状态栏文本 */
const statusText = ref(CFG.defaultStatus)
/** 命中数量 */
const hitCount = ref(0)

/** 批量赋值输入 */
const inSetVal = ref('')
/** 最近一次扫描结果 */
const LAST_DATA = shallowRef(null)
/** 是否正在扫描 */
const scanning = ref(false)

/** 内置 toast 是否可见 */
const toastVisible = ref(false)
/** 内置 toast 文案 */
const toastMsg = ref('')

/* ========== 虚拟滚动状态 ========== */
/** 当前滚动位置 */
const scrollTop = ref(0)
/** 受控滚动位置（固定 0） */
const scrollTopPx = ref(0)
/** 可视区高度 */
const viewportHeight = ref(CFG.defaultViewportHeight)

/** 全量行数据 */
const allItems = shallowRef([])
/** 勾选索引集合 */
const checkedSet = new Set()
/** 已选数量（响应式） */
const selectedCount = ref(0)

/** 行高（多类型展开时更高） */
const itemHeight = computed(() => ITEM_BASE_HEIGHT + (mtShow.value ? ITEM_MT_EXTRA : 0))

/** 列表总高度 */
const totalHeightPx = computed(() => allItems.value.length * itemHeight.value)

/** 可见行（虚拟滚动核心） */
const visibleItems = computed(() => {
  const total = allItems.value.length
  if (total === 0) return []
  const h = itemHeight.value
  const start = Math.max(0, Math.floor(scrollTop.value / h) - OVERSCAN)
  const end = Math.min(total, Math.ceil((scrollTop.value + viewportHeight.value) / h) + OVERSCAN)
  const out = []
  for (let i = start; i < end; i++) out.push(allItems.value[i])
  return out
})

/* ========== toast ========== */
/** @type {?ReturnType<typeof setTimeout>} toast 定时器 */
let toastTimer = null

/**
 * 显示内置 toast。
 * @param {string} msg 文案。
 * @returns {void}
 */
function toast(msg) {
  toastMsg.value = msg
  toastVisible.value = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toastVisible.value = false), CFG.toastDurationMs)
}

/* ========== 工具函数 ========== */
/**
 * 解析十六进制或十进制地址为 BigInt。
 * @param {string} s 地址文本。
 * @returns {bigint} 地址数值。
 * @throws {Error} 地址为空或非法时抛出。
 */
function parseHexAddr(s) {
  s = (s || '').trim().toLowerCase()
  if (!s) throw new Error(TEXT.emptyAddr)
  if (s.startsWith('0x')) s = s.slice(2)
  if (/^\d+$/.test(s)) return BigInt(s)
  const h = s.replace(/[^0-9a-f]/g, '')
  if (!h) throw new Error(TEXT.invalidAddr)
  return BigInt('0x' + h)
}

/**
 * 将 BigInt 地址格式化为大写十六进制。
 * @param {bigint} bn 地址。
 * @returns {string} 地址文本。
 */
function fmtAddr(bn) {
  return '0x' + bn.toString(16).toUpperCase()
}

/**
 * 计算相对中心地址的偏移。
 * @param {bigint} c 中心地址。
 * @param {bigint} a 目标地址。
 * @returns {bigint} 偏移。
 */
function signedOffset(c, a) {
  return a - c
}

/**
 * 格式化偏移的十进制、十六进制与槽位表示。
 * @param {bigint} diff 偏移。
 * @param {bigint} step 槽位步长。
 * @returns {{dec: string, hex: string, slots: string}} 偏移信息。
 */
function fmtOffset(diff, step) {
  const sign = diff < 0n ? '-' : '+'
  const abs = diff < 0n ? -diff : diff
  return { dec: sign + abs.toString(), hex: sign + '0x' + abs.toString(16).toUpperCase(), slots: (diff / step).toString() }
}

/**
 * 安全读取指定类型值。
 * @param {bigint} addrBN 地址。
 * @param {string} type 类型。
 * @returns {{ok: boolean, value?: *}} 读取结果。
 */
function safeRead(addrBN, type) {
  try {
    const v = h5gg.getValue(fmtAddr(addrBN), type)
    if (v === null || v === undefined || v === '') return { ok: false }
    return { ok: true, value: v }
  } catch (e) {
    return { ok: false }
  }
}

/**
 * 安全写入指定类型值。
 * @param {bigint} addrBN 地址。
 * @param {string} valStr 值。
 * @param {string} type 类型。
 * @returns {boolean} 是否写入成功。
 */
function safeWrite(addrBN, valStr, type) {
  try {
    return h5gg.setValue(fmtAddr(addrBN), valStr, type) === true
  } catch (e) {
    return false
  }
}

/**
 * 读取同一地址的全部类型值。
 * @param {bigint} addrBN 地址。
 * @param {string} primaryType 主类型。
 * @returns {{primary: number|null, types: Record<string, number|null>}} 多类型结果。
 */
function readAllTypes(addrBN, primaryType) {
  const out = { primary: null, types: {} }
  const prim = safeRead(addrBN, primaryType)
  if (prim.ok) {
    out.primary = primaryType === 'F32' || primaryType === 'F64'
      ? parseFloat(Number(prim.value).toFixed(CFG.floatFixedDigits))
      : Number(prim.value)
  }
  ALL_TYPES.forEach(t => {
    if (t === primaryType) {
      out.types[t] = out.primary
      return
    }
    const r = safeRead(addrBN, t)
    if (!r.ok) {
      out.types[t] = null
      return
    }
    const n = Number(r.value)
    out.types[t] = (t === 'F32' || t === 'F64') ? parseFloat(n.toFixed(CFG.floatFixedDigits)) : n
  })
  return out
}

/**
 * 获取当前浮点容差。
 * @returns {number} 容差。
 */
function h5gg_getTolerance() {
  return window.__floatTol || CFG.defaultTol
}

/**
 * 根据输入构建数值匹配器（支持 `a~b` 区间与浮点容差）。
 * @param {string} rawValue 目标值文本。
 * @param {string} type 值类型。
 * @returns {(v: number) => boolean} 匹配函数。
 */
function buildMatcher(rawValue, type) {
  const isFloat = (type === 'F32' || type === 'F64')
  if (rawValue.indexOf('~') > -1) {
    const p = rawValue.split('~').map(s => Number(s.trim()))
    const lo = p[0]
    const hi = p[1]
    if (isFloat) {
      const eps = Number(h5gg_getTolerance())
      return v => (v >= lo - eps) && (v <= hi + eps)
    }
    return v => v >= lo && v <= hi
  }
  const target = Number(rawValue)
  if (isFloat) {
    const eps = Number(h5gg_getTolerance())
    return v => Math.abs(v - target) <= eps
  }
  return v => v === target
}

/**
 * 格式化多类型列的值。
 * @param {number|null} v 值。
 * @param {string} t 类型。
 * @returns {string|number} 显示值。
 */
function formatMt(v, t) {
  if (v === null) return TEXT.readFail
  if (typeof v === 'number' && (t === 'F32' || t === 'F64')) return v.toFixed(CFG.floatFixedDigits)
  return v
}

/* ========== 滚动处理（rAF 节流） ========== */
/** @type {?number} 滚动 rAF 句柄 */
let scrollRaf = null
/** 待应用的滚动位置 */
let pendingScrollTop = 0

/**
 * 滚动事件处理。
 * @param {{detail: {scrollTop: number}}} e 滚动事件。
 * @returns {void}
 */
function onScroll(e) {
  pendingScrollTop = e.detail.scrollTop
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = null
    scrollTop.value = pendingScrollTop
  })
}

/* ========== 核心扫描 ========== */
/**
 * 在中心地址附近扫描匹配目标值的槽位（分块异步执行）。
 * @param {bigint} centerBN 中心地址。
 * @param {string} type 数据类型。
 * @param {number} shift 指数（范围为 ±2^shift）。
 * @param {Object} opts 选项。
 * @param {number} [opts.chunkSize] 每块槽位数。
 * @param {number} [opts.yieldEvery] 每块让出间隔。
 * @param {(v: number) => boolean} opts.matcher 匹配函数。
 * @param {boolean} [opts.probe] 是否写入探测权限。
 * @param {Function} [opts.onProgress] 进度回调。
 * @returns {Promise<{matches: Array<Object>, stats: Object}>} 扫描结果。
 */
function scanNearby(centerBN, type, shift, opts) {
  const size = TYPE_SIZE[type]
  const step = BigInt(size)
  const radius = 1n << BigInt(shift)
  const start = centerBN - radius
  const span = radius * 2n
  const totalSlots = Number(span / step)
  const chunkSize = opts.chunkSize || CFG.chunkSize
  const yieldEvery = opts.yieldEvery || CFG.yieldEvery
  const matcher = opts.matcher
  const doProbe = !!opts.probe
  const onProgress = opts.onProgress || null
  const matches = []

  return new Promise((resolve) => {
    let slotIdx = 0
    let scanned = 0
    let errors = 0
    let hitProbe = 0
    const t0 = performance.now()

    /**
     * 执行下一块扫描。
     * @returns {void}
     */
    function runChunk() {
      const lo = slotIdx
      const hi = Math.min(lo + chunkSize, totalSlots)
      for (let i = lo; i < hi; i++) {
        const addr = start + BigInt(i) * step
        const all = readAllTypes(addr, type)
        scanned++
        if (all.primary === null && all.types[type] === undefined) {
          errors++
          continue
        }
        const num = all.types[type]
        if (num === null || Number.isNaN(Number(num))) {
          errors++
          continue
        }
        if (matcher(Number(num))) {
          const off = signedOffset(centerBN, addr)
          const foff = fmtOffset(off, step)
          let permInfo = { perm: 'unknown' }
          if (doProbe) {
            const r = safeRead(addr, type)
            if (r.ok) {
              const orig = r.value
              const backup = Number(orig)
              const probeVal = (type === 'F32' || type === 'F64')
                ? (backup + CFG.probeFloatDelta).toString()
                : (backup + CFG.probeIntDelta).toString()
              let writable = false
              if (safeWrite(addr, probeVal, type)) {
                const after = safeRead(addr, type)
                if (after.ok && Number(after.value) === Number(probeVal)) writable = true
              }
              safeWrite(addr, orig, type)
              permInfo = { perm: writable ? 'rw' : 'ro', writable }
              if (writable) hitProbe++
            } else {
              permInfo = { perm: 'na', writable: false }
            }
          } else {
            permInfo = { perm: 'ro', writable: false }
          }
          matches.push({
            address: fmtAddr(addr),
            value: Number(num),
            type,
            offset: foff.dec,
            offsetHex: foff.hex,
            offsetSlots: foff.slots,
            perm: permInfo.perm,
            writable: permInfo.writable,
            types: all.types
          })
        }
      }
      slotIdx = hi
      if (slotIdx < totalSlots) {
        if (onProgress && (slotIdx / chunkSize) % yieldEvery === 0) {
          onProgress(slotIdx / totalSlots, scanned, matches.length, errors, hitProbe)
        }
        setTimeout(runChunk, 0)
      } else {
        const ms = performance.now() - t0
        resolve({
          matches,
          stats: { scanned, totalSlots, errors, hitProbe, ms, opsPerSec: Math.round(scanned / (ms / 1000)), shift }
        })
      }
    }
    runChunk()
  })
}

/* ========== 渲染逻辑 ========== */
/**
 * 将扫描结果写入虚拟列表状态。
 * @param {{matches: Array<Object>, stats: Object}} data 扫描结果。
 * @returns {void}
 */
function renderResults(data) {
  const { matches, stats } = data
  hitCount.value = matches.length
  checkedSet.clear()
  selectedCount.value = 0

  if (matches.length === 0) {
    allItems.value = []
    triggerRef(allItems)
    statusText.value = `未命中 · 扫描 ${stats.scanned} 槽 · 异常 ${stats.errors} · ${stats.ms.toFixed(0)}ms`
    return
  }

  const h = itemHeight.value
  const show = matches.slice(0, MAX_RENDER)
  const arr = show.map((m, i) => ({
    ...m,
    _idx: i,
    _checked: false,
    _top: i * h
  }))
  allItems.value = arr
  triggerRef(allItems)
  scrollTop.value = 0
  scrollTopPx.value = 0
  statusText.value = `完成 · 2^${stats.shift} · ${stats.scanned}槽 · 命中${matches.length} · ${stats.ms.toFixed(0)}ms · ${stats.opsPerSec}/s`
}

/* ========== 勾选（O(1)，只影响 1 行） ========== */
/**
 * 切换单行勾选状态。
 * @param {Object} item 行数据。
 * @returns {void}
 */
function onCheck(item) {
  const idx = item._idx
  if (checkedSet.has(idx)) {
    checkedSet.delete(idx)
    item._checked = false
  } else {
    checkedSet.add(idx)
    item._checked = true
  }
  triggerRef(allItems)
  selectedCount.value = checkedSet.size
}

/* ========== 全选 / 反选 / 清空 ========== */
/**
 * 设置全部行勾选状态。
 * @param {boolean} v 是否勾选。
 * @returns {void}
 */
function setAllChecks(v) {
  const arr = allItems.value
  for (let i = 0; i < arr.length; i++) {
    arr[i]._checked = v
    if (v) checkedSet.add(i)
    else checkedSet.delete(i)
  }
  triggerRef(allItems)
  selectedCount.value = checkedSet.size
}

/**
 * 反选全部行。
 * @returns {void}
 */
function toggleAllChecks() {
  const arr = allItems.value
  for (let i = 0; i < arr.length; i++) {
    const newVal = !arr[i]._checked
    arr[i]._checked = newVal
    if (newVal) checkedSet.add(i)
    else checkedSet.delete(i)
  }
  triggerRef(allItems)
  selectedCount.value = checkedSet.size
}

/* ========== 多类型切换：重算 _top ========== */
/**
 * 切换多类型显示列并重算行位置。
 * @returns {void}
 */
function toggleMultiType() {
  mtShow.value = !mtShow.value
  const h = itemHeight.value
  const arr = allItems.value
  for (let i = 0; i < arr.length; i++) arr[i]._top = i * h
  triggerRef(allItems)
}

/* ========== 刷新值 ========== */
/**
 * 重新读取所有命中地址的当前值。
 * @returns {Promise<void>} 无返回值。
 */
async function refreshAll() {
  if (!LAST_DATA.value || LAST_DATA.value.matches.length === 0) {
    toast(TEXT.noRefresh)
    return
  }
  const mArr = LAST_DATA.value.matches
  const total = mArr.length
  const t0 = performance.now()
  await new Promise(resolve => {
    let i = 0
    const CHUNK = CFG.refreshChunk
    /**
     * 分块刷新。
     * @returns {void}
     */
    function step() {
      const end = Math.min(i + CHUNK, total)
      for (; i < end; i++) {
        const m = mArr[i]
        const all = readAllTypes(parseHexAddr(m.address), m.type)
        m.value = all.primary !== null ? all.primary : Number(m.types[m.type] || 0)
        m.types = all.types
      }
      if (i < total) setTimeout(step, 0)
      else resolve()
    }
    step()
  })
  renderResults(LAST_DATA.value)
  toast(`${TEXT.refreshedPrefix}${total}${TEXT.refreshedMiddle}${(performance.now() - t0).toFixed(0)}ms`)
}

/**
 * 安全刷新（有结果时才刷新）。
 * @returns {void}
 */
function refreshSafe() {
  if (LAST_DATA.value) refreshAll()
}

/* ========== 复制 ========== */
/**
 * 复制文本并提示。
 * @param {string} t 文本。
 * @returns {void}
 */
function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(() => toast(TEXT.copied)).catch(() => fallbackCopy(t))
  } else fallbackCopy(t)
}

/**
 * 复制失败时的降级方案。
 * @param {string} t 文本。
 * @returns {void}
 */
function fallbackCopy(t) {
  const ta = document.createElement('textarea')
  ta.value = t
  ta.style.cssText = 'position:fixed;opacity:0'
  document.body.appendChild(ta)
  ta.select()
  try {
    document.execCommand('copy')
    toast(TEXT.copied)
  } catch (e) {
    toast(TEXT.copyFailed)
  }
  document.body.removeChild(ta)
}

/**
 * 复制完整扫描结果 JSON。
 * @returns {void}
 */
function onCopyJson() {
  if (!LAST_DATA.value || LAST_DATA.value.matches.length === 0) {
    toast(TEXT.noCopyData)
    return
  }
  copyText(JSON.stringify(LAST_DATA.value, null, 2))
}

/* ========== 批量赋值 ========== */
/**
 * 向所有勾选地址批量写入输入值。
 * @returns {void}
 */
function applyValues() {
  const valRaw = String(inSetVal.value || '').trim()
  if (!valRaw) {
    toast(TEXT.noAssignValue)
    return
  }
  if (checkedSet.size === 0) {
    toast(TEXT.noChecked)
    return
  }
  const type = CUR_TYPE.value
  const isFloat = (type === 'F32' || type === 'F64')
  let writeVal = valRaw
  if (isFloat) {
    const f = parseFloat(valRaw)
    if (Number.isNaN(f)) {
      toast(TEXT.floatInvalid)
      return
    }
    writeVal = f.toString()
  } else {
    const n = Number(valRaw)
    if (!Number.isInteger(n)) {
      toast(TEXT.intRequired)
      return
    }
    writeVal = n.toString()
  }
  let ok = 0
  let fail = 0
  checkedSet.forEach(i => {
    const m = LAST_DATA.value.matches[i]
    if (safeWrite(parseHexAddr(m.address), writeVal, type)) ok++
    else fail++
  })
  toast(`${TEXT.assignDone}${ok}${TEXT.assignFail}${fail}`)
  refreshAll()
}

/* ========== 扫描入口 ========== */
/**
 * 校验参数并开始邻近扫描。
 * @returns {Promise<void>} 无返回值。
 */
async function onScan() {
  const aRaw = String(inAddr.value || '').trim()
  const vRaw = String(inValue.value || '').trim()
  const sRaw = String(inShift.value || CFG.defaultShift).trim() || CFG.defaultShift
  const doProbe = !!inProbe.value
  if (!aRaw) {
    toast(TEXT.noMemoryAddr)
    return
  }
  if (!vRaw) {
    toast(TEXT.noTargetValue)
    return
  }

  let center
  let shift
  try {
    center = parseHexAddr(aRaw)
  } catch (e) {
    toast(TEXT.badAddrFormat)
    return
  }
  shift = parseInt(sRaw, 10)
  if (!(shift >= 0 && shift <= MAX_SHIFT)) {
    toast(TEXT.shiftRangePrefix + MAX_SHIFT)
    return
  }

  const type = CUR_TYPE.value
  const matcher = buildMatcher(vRaw, type)
  if (doProbe && Number((2n << BigInt(shift)) / BigInt(TYPE_SIZE[type])) > CFG.probeTimeThreshold) {
    if (!confirm(TEXT.probeConfirm)) return
  }

  scanning.value = true
  statusText.value = TEXT.scanning
  try {
    const data = await scanNearby(center, type, shift, {
      matcher,
      probe: doProbe,
      chunkSize: CFG.chunkSize,
      yieldEvery: CFG.yieldEvery,
      onProgress: (p, scanned, hits, err, hitProbe) => {
        statusText.value = `扫描中 · ${(p * 100).toFixed(1)}% · 已读${scanned}·命中${hits}` + (hitProbe ? `·可写${hitProbe}` : '')
      }
    })
    LAST_DATA.value = data
    triggerRef(LAST_DATA)
    renderResults(data)
    toast(`${TEXT.hitToastPrefix}${data.matches.length}${TEXT.hitToastSuffix}`)
    if (inputbarOpen.value) inputbarOpen.value = false
  } catch (e) {
    statusText.value = TEXT.scanErrorPrefix + e.message
  } finally {
    scanning.value = false
  }
}

/**
 * 扫描中时忽略重复触发。
 * @returns {void}
 */
function onScanSafe() {
  if (!scanning.value) onScan()
}

/* ========== 返回 ========== */
const emit = defineEmits(['back'])

/**
 * 返回上一级。
 * @returns {void}
 */
function onBack() {
  emit('back')
}

/* ========== 挂载 ========== */
onMounted(() => {
  try {
    h5gg.setFloatTolerance(CFG.floatTolerance)
  } catch (e) {}
  setTimeout(() => {
    try {
      const q = uni.createSelectorQuery()
      q.select('.near-list').boundingClientRect(rect => {
        if (rect && rect.height) viewportHeight.value = rect.height
      }).exec()
    } catch (e) {}
  }, CFG.viewportMeasureDelayMs)
})
</script>

<style scoped>
/* ==========================================================
   基础层
   ========================================================== */
.near-app {
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    background: #0b0e14;
    color: #e6edf3;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro", Arial, sans-serif;
    font-size: 13px;
    line-height: 1.5;
    overflow: hidden;
    position: relative;
    box-sizing: border-box;
}

.near-app *,
.near-app *::before,
.near-app *::after {
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
}

/* ==========================================================
   返回条
   ========================================================== */
.back-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-bottom: 1px solid rgba(255, 255, 255, .08);
    background: rgba(20, 24, 33, .72);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    flex-shrink: 0;
}

.back-title {
    color: #8b98a9;
    font-size: 12px;
    font-weight: 600;
}

.back-total {
    color: #7CFFB2;
    font-size: 11px;
    font-weight: 600;
}

/* ==========================================================
   折叠面板（无 max-height 过渡，v-show 直接显隐）
   ========================================================== */
.near-inputbar {
    background: rgba(20, 24, 33, .72);
    border-bottom: 1px solid rgba(255, 255, 255, .08);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    overflow: hidden;
    flex-shrink: 0;
}

.panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    cursor: pointer;
    user-select: none;
    min-height: 36px;
}

.panel-header:active {
    background: rgba(255, 255, 255, .04);
}

.panel-title {
    font-size: 12px;
    color: #8b98a9;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 6px;
}

.panel-toggle {
    font-size: 11px;
    color: #5ad1ff;
    padding: 2px 8px;
    border: 1px solid rgba(255, 255, 255, .08);
    border-radius: 6px;
}

.panel-body {
    padding: 0 12px 10px 12px;
}

/* ==========================================================
   行
   ========================================================== */
.near-row {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
    align-items: center;
    flex-wrap: wrap;
}

.near-row:last-child {
    margin-bottom: 0;
}

.near-label {
    color: #8b98a9;
    font-size: 11px;
    min-width: 48px;
    flex: none;
}

/* ==========================================================
   input
   ========================================================== */
.near-input {
    flex: 1;
    min-width: 110px;
    height: 32px;
    background: rgba(0, 0, 0, .35);
    border: 1px solid rgba(255, 255, 255, .08);
    border-radius: 9px;
    padding: 0 9px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    overflow: hidden;
}

:deep(.near-input input) {
    background: transparent !important;
    border: none !important;
    outline: none !important;
    color: #e6edf3 !important;
    font-size: 13px !important;
    font-family: ui-monospace, Menlo, monospace !important;
    padding: 0 !important;
    height: 100% !important;
    width: 100% !important;
    line-height: normal !important;
}

:deep(.near-input .uni-input-wrapper) {
    height: 100%;
    width: 100%;
    display: flex;
    align-items: center;
    background: transparent;
    border: none;
}

:deep(.near-input .uni-input-input) {
    background: transparent !important;
    border: none !important;
    outline: none !important;
    color: #e6edf3 !important;
    font-size: 13px !important;
    font-family: ui-monospace, Menlo, monospace !important;
    padding: 0 !important;
    height: 100% !important;
    width: 100% !important;
}

:deep(.near-input .uni-input-placeholder) {
    color: #5a6472 !important;
    font-size: 13px !important;
}

/* ==========================================================
   类型段按钮
   ========================================================== */
.seg {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
}

.seg-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, .05);
    border: 1px solid rgba(255, 255, 255, .08);
    color: #8b98a9;
    border-radius: 8px;
    padding: 6px 9px;
    font-size: 12px;
    line-height: 1;
    box-sizing: border-box;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}

.seg-btn.on {
    background: #5ad1ff;
    color: #001018;
    border-color: transparent;
    font-weight: 600;
}

/* ==========================================================
   主按钮
   ========================================================== */
.near-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #39b7ff, #5ad1ff);
    color: #001018;
    border-radius: 10px;
    padding: 9px 14px;
    font-weight: 700;
    font-size: 13px;
    line-height: 1;
    box-sizing: border-box;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    flex: none;
}

.near-btn.ghost {
    background: rgba(255, 255, 255, .06);
    color: #e6edf3;
}

.near-btn.danger {
    background: linear-gradient(135deg, #ff9f7a, #ff7a7a);
}

.near-btn.small {
    padding: 5px 10px;
    font-size: 11px;
}

.near-btn:active {
    transform: scale(.97);
}

.near-btn.disabled {
    opacity: .5;
    pointer-events: none;
}

/* ==========================================================
   精确权限探测开关
   ========================================================== */
.opt {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: #8b98a9;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}

.mini-chk {
    width: 16px;
    height: 16px;
    border-radius: 3px;
    border: 1px solid rgba(255, 255, 255, .3);
    background: rgba(0, 0, 0, .35);
    position: relative;
    flex: none;
    box-sizing: border-box;
}

.mini-chk.on {
    background: #5ad1ff;
    border-color: #5ad1ff;
}

.mini-chk.on::after {
    content: '';
    position: absolute;
    left: 4px;
    top: 1px;
    width: 5px;
    height: 9px;
    border: solid #001018;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    box-sizing: border-box;
}

/* ==========================================================
   状态栏
   ========================================================== */
.status {
    padding: 6px 12px;
    font-size: 11px;
    color: #8b98a9;
    border-bottom: 1px solid rgba(255, 255, 255, .08);
    min-height: 26px;
    font-family: ui-monospace, monospace;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
}

.toggle-link {
    color: #5ad1ff;
    cursor: pointer;
    font-size: 11px;
    user-select: none;
}

/* ==========================================================
   工具栏
   ========================================================== */
.near-toolbar {
    padding: 8px 12px;
    border-bottom: 1px solid rgba(255, 255, 255, .08);
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    overflow: hidden;
    flex-shrink: 0;
}

.near-toolbar .near-input {
    min-width: 140px;
    flex: 1;
}

.sel-info {
    font-size: 11px;
    color: #5ad1ff;
    flex: none;
}

/* ==========================================================
   结果头
   ========================================================== */
.result-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    font-size: 12px;
    color: #8b98a9;
    border-bottom: 1px solid rgba(255, 255, 255, .08);
    flex-shrink: 0;
}

.hit-count {
    color: #7CFFB2;
    font-weight: 700;
    font-size: 14px;
}

/* ==========================================================
   结果列表（虚拟滚动）
   ========================================================== */
.near-list {
    flex: 1;
    height: 0;
    overflow: auto;
    -webkit-overflow-scrolling: touch;
    padding: 4px 0;
    position: relative;
}

.list-spacer {
    position: relative;
    width: 100%;
}

.empty {
    padding: 40px 12px;
    text-align: center;
    color: #8b98a9;
    font-size: 13px;
}

.more-tip {
    padding: 14px;
    text-align: center;
    color: #8b98a9;
    font-size: 12px;
}

/* 行：绝对定位，虚拟滚动用 */
.item {
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 12px;
    border-bottom: 1px solid rgba(255, 255, 255, .04);
    font-family: ui-monospace, Menlo, monospace;
    flex-wrap: wrap;
    height: 30px;
    min-height: 30px;
}

.item.sel {
    background: rgba(90, 209, 255, .10);
}

/* 行内勾选（自绘） */
.item .chk {
    flex: none;
    width: 18px;
    height: 18px;
    border-radius: 4px;
    border: 1px solid rgba(255, 255, 255, .3);
    background: rgba(0, 0, 0, .35);
    position: relative;
    cursor: pointer;
    box-sizing: border-box;
}

.item .chk.on {
    background: #5ad1ff;
    border-color: #5ad1ff;
}

.item .chk.on::after {
    content: '';
    position: absolute;
    left: 5px;
    top: 2px;
    width: 5px;
    height: 10px;
    border: solid #001018;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    box-sizing: border-box;
}

.item .idx {
    color: #8b98a9;
    width: 46px;
    flex: none;
    font-size: 11px;
}

.item .addr {
    flex: 1;
    min-width: 160px;
    color: #5ad1ff;
    word-break: break-all;
    font-size: 13px;
}

.item .val {
    color: #7CFFB2;
    font-weight: 600;
    min-width: 80px;
    font-size: 13px;
}

.item .off {
    color: #c9a0ff;
    font-size: 11px;
    min-width: 190px;
}

.item .perm {
    flex: none;
    font-size: 10px;
    padding: 2px 7px;
    border-radius: 6px;
    font-weight: 700;
    line-height: 1.4;
}

.item .perm.rw {
    background: rgba(124, 255, 178, .15);
    color: #7CFFB2;
}

.item .perm.ro {
    background: rgba(255, 209, 102, .15);
    color: #ffd166;
}

.item .perm.na {
    background: rgba(255, 122, 122, .15);
    color: #ff7a7a;
}

.item .cp {
    color: #8b98a9;
    font-size: 11px;
    padding: 3px 7px;
    border: 1px solid rgba(255, 255, 255, .08);
    border-radius: 7px;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}

.item .cp:active {
    background: rgba(255, 255, 255, .06);
}

/* ==========================================================
   多类型小字
   ========================================================== */
.multitype {
    flex-basis: 100%;
    padding: 3px 0 3px 78px;
    display: none;
    flex-wrap: wrap;
    gap: 6px 14px;
}

.multitype.show {
    display: flex;
}

.mt-item {
    font-size: 8px;
    color: #8b98a9;
    line-height: 1.4;
}

.mt-item .t {
    color: #5ad1ff;
    font-weight: 600;
    margin-right: 2px;
}

.mt-item.bad .v {
    color: #ff7a7a;
}

.mt-item .v {
    color: #e6edf3;
}

/* ==========================================================
   toast
   ========================================================== */
.toast {
    position: fixed;
    left: 50%;
    bottom: 30px;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, .82);
    color: #fff;
    padding: 9px 16px;
    border-radius: 20px;
    font-size: 12px;
    opacity: 0;
    transition: opacity .25s;
    pointer-events: none;
    z-index: 99;
    max-width: 80%;
}

.toast.show {
    opacity: 1;
}
</style>