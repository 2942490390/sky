<template>
	<view class="wrapper">
		<!-- ========== 顶部参数面板 ========== -->
		<view class="panel">
			<view id="paramContainer" v-show="paramVisible">
				<view class="row">
					<label>十六进制地址：</label>
					<input id="dataAddr" v-model="dataAddr" placeholder="0xxxxxxx" />
				</view>
				<view class="row">
					<label>最大搜索偏移：</label>
					<input id="maxOffset" v-model="maxOffset" placeholder="0x7000" />
				</view>
				<view class="row">
					<label>最大搜索层数：</label>
					<input id="maxLevel" v-model="maxLevel" placeholder="4" />
				</view>
				<view class="row">
					<label>搜索范围模块：</label>
					<select id="moduleSelect" class="native-select" :value="moduleIndex" @change="onModuleChange">
						<option v-for="(opt, i) in moduleOptions" :key="i" :value="i">{{ opt.label }}</option>
					</select>
				</view>

				<!-- 主模块过滤开关 -->
				<view class="row filter-row">
					<view class="filter-switch" :class="{ on: mainModuleFilter }" @click="toggleMainFilter">
						<view class="switch-knob"></view>
					</view>
					<text class="filter-label">仅显示主模块指针链</text>
				</view>

				<!-- 保存到本地 -->
				<view class="row save-row" v-if="mainModuleFilter">
					<button id="saveLocal" :disabled="filteredChains.length === 0" @click="onSaveToLocal"
						@touchstart="preventTouch">
						💾 保存到本地 ({{ filteredChains.length }})
					</button>
					<button id="openLocal" @click="openLocalModal" @touchstart="preventTouch">
						📁 本地标识 ({{ savedTagsCount }})
					</button>
				</view>
			</view>
			<view class="btn-bar">
				<button id="start" :disabled="isRunning" @click="onStart" @touchstart="preventTouch">开始搜索</button>
				<button id="pause" :disabled="!isRunning" :style="{ 'display': isRunning ? 'block' : 'none' }"
					@click="onPause" @touchstart="preventTouch">{{ pauseFlag ?
						'恢复' : '暂停' }}</button>
				<button id="stop" :disabled="!isRunning" @click="onStop" @touchstart="preventTouch">停止</button>
				<button id="clear" @click="onClear" @touchstart="preventTouch">清空日志</button>
				<!-- 解析过滤结果 -->
				<button v-if="mainModuleFilter && filteredChains.length > 0" id="parseBtn" @click="onParseFiltered"
					@touchstart="preventTouch">
					🔍 解析结果 ({{ filteredChains.length }})
				</button>
				<!-- 打开本地标识管理 -->
				<button id="localMgrBtn" @click="openLocalModal" @touchstart="preventTouch">📁 本地</button>
				<a id="gotoWeb" @click="location.href='/static/桶.html'" target="_blank" rel="noopener" class="goto-link" @touchstart="preventTouch">🧰 特征</a>
				<button id="near" @click="nearByScan" @touchstart="preventTouch">🔬 邻近</button>
				<button id="togglePanel" @click="onTogglePanel" @touchstart="preventTouch">{{ paramVisible ? '关闭' : '打开'
				}}</button>
			</view>
			<view id="logTip">
				<text id="tipText">{{ tipText }}</text>
				<text class="count" id="chainCount">{{ chainCount }}</text>
			</view>
		</view>

		<!-- ========== 底部虚拟滚动日志 ========== -->
		<view class="panel log-panel">
			<scroll-view class="log-scroll" scroll-y :scroll-top="scrollTopPx" :scroll-with-animation="false"
				@scroll="onScroll" :style="{ height: '100%' }">
				<view class="log-spacer" :style="{ height: totalHeight + 'px' }">
					<view class="log-line" v-for="idx in visibleIndexes" :key="idx"
						:style="{ top: (idx * LINE_HEIGHT) + 'px' }">
						{{ allResults[idx] }}
					</view>
				</view>
			</scroll-view>
		</view>
		<!-- 本地标识管理弹窗 -->
		<view v-if="localModalVisible" class="modal-mask" @click="closeLocalModal">
			<view class="parse-modal local-modal" @click.stop>
				<view class="parse-head">
					<view class="parse-title">
						<text class="title-main">📁 本地标识管理</text>
						<text class="title-sub">共 {{ savedTagList.length }} 个标识</text>
					</view>
					<view class="parse-actions">
						<button class="mini-btn" @click="closeLocalModal">关闭</button>
					</view>
				</view>
				<scroll-view class="parse-body" scroll-y>
					<view v-if="savedTagList.length === 0" class="empty-tip">
						<text>暂无保存的标识，请先搜索并开启主模块过滤后保存</text>
					</view>
					<view v-for="(tag, i) in savedTagList" :key="tag.key" class="tag-item">
						<view class="tag-head">
							<text class="tag-index">#{{ i + 1 }}</text>
							<text class="tag-key">{{ tag.key }}</text>
							<text class="tag-count">{{ tag.chains.length }} 条链</text>
							<view class="item-spacer"></view>
							<button class="copy-btn" @click.stop="openVerifyModal(tag)">✅ 校验</button>
							<button class="copy-btn danger" @click.stop="deleteTag(tag.key)">🗑 删除</button>
						</view>
						<view class="tag-alias-row">
							<text class="alias-label">别名：</text>
							<input class="alias-input" :value="tag.alias" placeholder="点击设置别名"
								@input="(e) => setAlias(tag.key, e)" />
						</view>
						<view class="tag-meta">
							<text class="tag-time">保存于 {{ formatTime(tag.time) }}</text>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 校验结果弹窗 -->
		<view v-if="verifyModalVisible" class="modal-mask" @click="closeVerifyModal">
			<view class="parse-modal verify-modal" @click.stop>
				<view class="parse-head verify-head">
					<view class="parse-title">
						<text class="title-main">🔎 校验结果 · {{ verifyTagAlias }}</text>
						<text class="title-sub">
							类型 {{ verifyType }} · 一致 {{ verifyOkCount }} / 共 {{ verifyResults.length }}
						</text>
					</view>
					<view class="parse-actions">
						<button class="mini-btn" @click="closeVerifyModal">关闭</button>
					</view>
				</view>

				<!-- 类型选择行 -->
				<view class="verify-type-bar">
					<text class="type-label">数据类型：</text>
					<view v-for="t in dataTypes" :key="t" class="type-chip" :class="{ active: verifyType === t }"
						@click="changeVerifyType(t)">
						{{ t }}
					</view>
					<view class="item-spacer"></view>
					<button class="mini-btn primary" @click="runVerify">重新校验</button>
				</view>

				<!-- 基准值输入 + 开始校验按钮 -->
				<view class="verify-base-bar">
					<text class="type-label">基准值（必填）：</text>
					<input class="base-input" v-model="verifyBaseValue" placeholder="输入要校验的数值" confirm-type="done"
						@confirm="runVerify" />
					<button class="verify-run-btn" @click="runVerify">开始校验</button>
				</view>

				<scroll-view class="parse-body" scroll-y>
					<view v-for="(r, i) in verifyResults" :key="i" class="parse-item"
						:class="{ 'is-broken': !r.ok, 'is-match': r.ok }">
						<view class="item-head">
							<text class="item-index">#{{ i + 1 }}</text>
							<text class="item-status" :class="r.ok ? 'status-ok' : 'status-broken'">
								{{ r.broken ? '❌ 断裂' : (r.ok ? '✅ 一致' : '⚠️ 不一致') }}
							</text>
							<view class="item-spacer"></view>
							<button class="copy-btn" @click.stop="copyToClipboard(r.chainStr)">📋 复制链</button>
						</view>
						<view class="chain-row">
							<text class="chain-label">链：</text>
							<text class="chain-text">{{ r.chainStr }}</text>
						</view>
						<template v-if="!r.broken">
							<view class="addr-row">
								<text class="addr-label">最终地址：</text>
								<text class="addr-text">0x{{ r.finalAddr }}</text>
							</view>
							<view class="verify-val-row">
								<text class="addr-label">{{ verifyType }} 值：</text>
								<text class="addr-text">{{ r.value }}</text>
								<text v-if="r.diff !== undefined && !r.ok" class="diff-text">
									(与基准差 {{ r.diff }})
								</text>
							</view>
						</template>
						<view v-else class="broken-tip">
							<text class="broken-text">⚠️ 第 {{ r.brokenLevel }} 层断裂</text>
							<text class="broken-addr">地址 0x{{ r.brokenAddr }}</text>
						</view>
					</view>
				</scroll-view>
			</view>
		</view>

		<!-- 指针链解析结果弹窗 -->
		<view v-if="parseModalVisible" class="modal-mask" @click="closeParseModal">
			<view class="parse-modal" @click.stop>
				<view class="parse-head">
					<view class="parse-title">
						<text class="title-main">🔗 指针链解析结果</text>
						<text class="title-sub">主模块 {{ mainModuleName }} · 共 {{ parseResults.length }} 条</text>
					</view>
					<view class="parse-actions">
						<button class="mini-btn primary" @click="copyAllChains">复制全部</button>
						<button class="mini-btn" @click="closeParseModal">关闭</button>
					</view>
				</view>
				<scroll-view class="parse-body" scroll-y>
					<view v-for="(item, i) in parseResults" :key="i" class="parse-item"
						:class="{ 'is-broken': item.broken }">
						<view class="item-head">
							<text class="item-index">#{{ i + 1 }}</text>
							<text class="item-status" :class="item.broken ? 'status-broken' : 'status-ok'">
								{{ item.broken ? '❌ 断裂' : '✅ 成功' }}
							</text>
							<view class="item-spacer"></view>
							<button class="copy-btn" @click.stop="copyOneChain(item)">📋 复制链</button>
						</view>
						<view v-if="item.broken" class="broken-tip">
							<text class="broken-text">⚠️ 第 {{ item.brokenLevel }} 层断裂</text>
							<text class="broken-addr">地址 0x{{ item.brokenAddr }}</text>
						</view>
						<view class="chain-row">
							<text class="chain-label">链：</text>
							<text class="chain-text">{{ item.chainStr }}</text>
						</view>
						<template v-if="!item.broken">
							<view class="addr-row">
								<text class="addr-label">最终地址：</text>
								<text class="addr-text">0x{{ item.finalAddr }}</text>
							</view>
							<view class="values-grid">
								<view class="val-cell"><text class="val-key">I8</text><text class="val-v">{{
									item.vals.I8 }}</text></view>
								<view class="val-cell"><text class="val-key">I16</text><text class="val-v">{{
									item.vals.I16 }}</text></view>
								<view class="val-cell"><text class="val-key">I32</text><text class="val-v">{{
									item.vals.I32 }}</text></view>
								<view class="val-cell"><text class="val-key">I64</text><text class="val-v">{{
									item.vals.I64 }}</text></view>
								<view class="val-cell"><text class="val-key">F32</text><text class="val-v">{{
									item.vals.F32 }}</text></view>
								<view class="val-cell"><text class="val-key">HEX</text><text class="val-v hex">{{
									item.vals.HEX }}</text></view>
							</view>
						</template>
					</view>
				</scroll-view>
			</view>
		</view>
		<!-- 邻近扫描覆盖层 -->
		<view v-if="nearVisible" class="near-mask">
			<NearbyScan @back="nearVisible = false" />
		</view>
	</view>
</template>

<script setup>
/**
 * @file 指针链搜索页（PointerChainSearch）。
 * @description
 * 从指定数据地址出发，按最大偏移与最大层级反向搜索指针链；
 * 支持模块过滤、主模块过滤、虚拟滚动日志、本地标识保存、基准值校验、
 * 过滤结果解析与邻近扫描器入口。参数来自 `config/pointerSearch.config.js`。
 */

import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, triggerRef, defineAsyncComponent } from 'vue'
import { copyText } from '@/utils/clipboard.js'
import { POINTER_SEARCH_CONFIG as CFG, POINTER_SEARCH_TEXT as TEXT } from '@/config/pointerSearch.config.js'

const NearbyScan = defineAsyncComponent(() => import('./NearbyScan.vue'))

// ============ 覆盖层开关 ============
/** 邻近扫描器是否可见 */
const nearVisible = ref(false)

/**
 * 打开邻近扫描器。
 * @returns {void}
 */
function nearByScan() {
  nearVisible.value = true
}

// ============ 响应式 UI 状态 ============
/** 数据地址输入 */
const dataAddr = ref(CFG.defaults.dataAddr)
/** 最大搜索偏移输入 */
const maxOffset = ref(CFG.defaults.maxOffset)
/** 最大搜索层数输入 */
const maxLevel = ref(CFG.defaults.maxLevel)
/** 当前选中的模块索引 */
const moduleIndex = ref(CFG.defaults.moduleIndex)
/** 模块下拉选项 */
const moduleOptions = ref([{ label: CFG.allModuleLabel, value: CFG.moduleWildcard }])
/** 参数面板是否可见 */
const paramVisible = ref(CFG.defaults.paramVisible)
/** 顶部提示文本 */
const tipText = ref(TEXT.ready)
/** 找到的指针链数量文本 */
const chainCount = ref('')
/** 搜索是否运行中 */
const isRunning = ref(false)
/** 是否暂停 */
const pauseFlag = ref(false)

// 本地标识 & 校验状态
/** 本地标识存储 key */
const LOCAL_STORAGE_KEY = CFG.localStorageKey
/** 本地标识弹窗是否可见 */
const localModalVisible = ref(false)
/** 本地保存的标识列表 */
const savedTagList = ref([])
/** 已保存标识数量 */
const savedTagsCount = computed(() => savedTagList.value.length)

/** 校验类型列表 */
const dataTypes = CFG.verifyTypes
/** 校验弹窗是否可见 */
const verifyModalVisible = ref(false)
/** 当前校验的标识 key */
const verifyTagKey = ref('')
/** 当前校验的标识显示名 */
const verifyTagAlias = ref('')
/** 当前校验类型 */
const verifyType = ref(CFG.defaultVerifyType)
/** 用户输入的基准值 */
const verifyBaseValue = ref('')
/** 校验结果列表 */
const verifyResults = ref([])
/** 校验通过数量 */
const verifyOkCount = computed(() => verifyResults.value.filter(r => r.ok).length)

// 主模块过滤 & 解析
/** 是否只显示主模块指针链 */
const mainModuleFilter = ref(CFG.defaults.mainModuleFilter)
/** 主模块名称 */
const mainModuleName = ref(CFG.defaults.mainModuleName)
/** 过滤后的指针链（响应式） */
const filteredChains = ref([])
/** 解析结果弹窗是否可见 */
const parseModalVisible = ref(false)
/** 解析结果列表 */
const parseResults = ref([])

// ============ 虚拟滚动状态 ============
const LINE_HEIGHT = CFG.lineHeight
const BUFFER_LINES = CFG.bufferLines

/** 全量日志（shallowRef，批量手动触发更新） */
const allResults = shallowRef([])
/** 受控滚动位置 */
const scrollTopPx = ref(0)
/** 当前滚动位置 */
const currentScrollTop = ref(0)
/** 日志可视高度 */
const viewportHeight = ref(CFG.defaultViewportHeight)

/** 日志总高度 */
const totalHeight = computed(() => allResults.value.length * LINE_HEIGHT + 20)

/** 可见区间索引 */
const visibleIndexes = computed(() => {
  const total = allResults.value.length
  if (total === 0) return []
  const start = Math.max(0, Math.floor(currentScrollTop.value / LINE_HEIGHT) - BUFFER_LINES)
  const end = Math.min(total, Math.ceil((currentScrollTop.value + viewportHeight.value) / LINE_HEIGHT) + BUFFER_LINES)
  const arr = []
  for (let i = start; i < end; i++) arr.push(i)
  return arr
})

// ============ 非响应式运行时状态 ============
let stopFlag = false
let FoundChains = []
let SearchModule = null
let modulesCache = null
let modulesLoaded = false
let isPopulating = false
let chainCache = new Set()
let schedulerTimer = null
let sliceState = null
let filteredChainsRaw = []

// UI 同步器专用非响应式缓冲
let logBuf = []
let lastSyncedCount = 0
let pendingChainCount = 0
let pendingTip = ''
let syncRaf = null

const SYNC_BATCH_PER_FRAME = CFG.syncBatchPerFrame
const CANDIDATES_PER_SLICE = CFG.candidatesPerSlice
const RESULTS_PER_SLICE = CFG.resultsPerSlice
const TIME_SLICE_MS = CFG.timeSliceMs
const GET_RESULTS_BATCH = CFG.getResultsBatch

// ============ 工具函数 ============
/**
 * 十六进制字符串转数字。
 * @param {string} s 十六进制文本。
 * @returns {number} 数值。
 */
const hexToNum = s => parseInt(String(s).trim(), 16) || 0

/** MessageChannel 让出主线程的实现（不支持时退回 setTimeout） */
const yieldChannel = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null
let yieldResolve = null
if (yieldChannel) {
  yieldChannel.port1.onmessage = () => {
    const r = yieldResolve
    yieldResolve = null
    if (r) r()
  }
}

/**
 * 让出主线程，等待下一轮调度。
 * @returns {Promise<void>} 让出完成。
 */
function yieldToMain() {
  return new Promise(resolve => {
    if (yieldChannel) {
      yieldResolve = resolve
      yieldChannel.port2.postMessage(null)
    } else {
      setTimeout(resolve, 0)
    }
  })
}

// ============ 滚动处理（rAF 节流） ============
let scrollRaf = null
let pendingScrollTop = 0

/**
 * 日志滚动事件处理。
 * @param {{detail: {scrollTop: number}}} e 滚动事件。
 * @returns {void}
 */
function onScroll(e) {
  pendingScrollTop = e.detail.scrollTop
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = null
    currentScrollTop.value = pendingScrollTop
  })
}

// ============ UI 同步器（独立于搜索节奏） ============
/**
 * 调度一次 UI 同步帧。
 * @returns {void}
 */
function scheduleSync() {
  if (syncRaf) return
  syncRaf = requestAnimationFrame(syncFrame)
}

/**
 * UI 同步帧：增量搬运日志、同步过滤结果、更新计数与提示。
 * @returns {void}
 */
function syncFrame() {
  syncRaf = null

  const total = logBuf.length
  if (lastSyncedCount < total) {
    const arr = allResults.value
    const end = Math.min(total, lastSyncedCount + SYNC_BATCH_PER_FRAME)
    for (let i = lastSyncedCount; i < end; i++) arr.push(logBuf[i])
    lastSyncedCount = end
    triggerRef(allResults)
  }

  if (filteredChains.value.length !== filteredChainsRaw.length) {
    filteredChains.value = filteredChainsRaw.slice()
  }

  if (pendingChainCount > 0) {
    const txt = '已找到: ' + pendingChainCount + ' 条'
    if (chainCount.value !== txt) chainCount.value = txt
  }

  if (pendingTip && tipText.value !== pendingTip) {
    tipText.value = pendingTip
  }

  if (lastSyncedCount < logBuf.length) scheduleSync()
}

/**
 * 清空日志、过滤结果与计数（运行中不可清空）。
 * @returns {void}
 */
function clearLog() {
  if (syncRaf) {
    cancelAnimationFrame(syncRaf)
    syncRaf = null
  }
  logBuf = []
  lastSyncedCount = 0
  pendingChainCount = 0
  pendingTip = ''
  allResults.value = []
  triggerRef(allResults)
  currentScrollTop.value = 0
  scrollTopPx.value = 0
  chainCount.value = ''
  filteredChains.value = []
  filteredChainsRaw = []
}

// ============ 模块加载 ============
/**
 * 显示提示文本（经 UI 同步器）。
 * @param {string} msg 提示文案。
 * @returns {void}
 */
function showTip(msg) {
  pendingTip = msg
  scheduleSync()
}

/**
 * 设置搜索运行状态。
 * @param {boolean} r 是否运行。
 * @returns {void}
 */
function setRunState(r) {
  isRunning.value = r
}

/**
 * 加载并缓存全部内存模块（按短名合并区间）。
 * @returns {Array<Object>} 模块列表。
 */
function loadAllModules() {
  if (modulesLoaded && modulesCache) return modulesCache
  const all = h5gg.getRangesList()
  const map = {}
  for (let i = 0; i < all.length; i++) {
    const m = all[i]
    const s = Number(m.start)
    const e = Number(m.end)
    if (!s || !e || e <= s) continue
    const full = m.name || 'unknown'
    let short = full
    const ix = full.lastIndexOf('/')
    if (ix >= 0) short = full.substring(ix + 1)
    if (!map[short]) {
      map[short] = { name: short, fullName: full, ranges: [], startNum: s, endNum: e }
    }
    map[short].ranges.push({ startNum: s, endNum: e, name: full })
    if (s < map[short].startNum) map[short].startNum = s
    if (e > map[short].endNum) map[short].endNum = e
  }
  const list = []
  for (const k in map) list.push(map[k])
  list.sort((a, b) => a.name.localeCompare(b.name))
  modulesCache = list
  modulesLoaded = true
  return list
}

/**
 * 填充模块选择下拉选项。
 * @returns {void}
 */
function populateModuleSelect() {
  if (isPopulating) return
  isPopulating = true
  try {
    const list = loadAllModules()
    const opts = [{ label: CFG.allModuleLabel, value: CFG.moduleWildcard }]
    for (let i = 0; i < list.length; i++) {
      const m = list[i]
      opts.push({
        label: m.name + ' [0x' + m.startNum.toString(16) + '~0x' + m.endNum.toString(16) + ']',
        value: String(i)
      })
    }
    moduleOptions.value = opts
    moduleIndex.value = CFG.defaults.moduleIndex
  } finally {
    isPopulating = false
  }
}

/**
 * 解析当前选中的搜索模块。
 * @returns {Object|null} 模块对象；全部模块时返回 null。
 */
function resolveSearchModule() {
  const v = moduleOptions.value[moduleIndex.value]?.value
  if (v === CFG.moduleWildcard || v === undefined) return null
  const idx = parseInt(v, 10)
  return (modulesCache && idx >= 0 && idx < modulesCache.length) ? modulesCache[idx] : null
}

/**
 * 判断地址是否落在模块的任意区间内。
 * @param {Object} mod 模块。
 * @param {number} address 地址。
 * @returns {Object|null} 命中区间。
 */
function addrInAnyRange(mod, address) {
  if (mod.ranges) {
    for (let i = 0; i < mod.ranges.length; i++) {
      if (address >= mod.ranges[i].startNum && address <= mod.ranges[i].endNum) return mod.ranges[i]
    }
  }
  if (address >= mod.startNum && address <= mod.endNum) return { startNum: mod.startNum }
  return null
}

/**
 * 记录一条命中的指针链（去重）。
 * @private
 * @param {string} info 展示文本。
 * @param {Object|null} rawItem 过滤结果条目（主模块过滤时记录）。
 * @returns {void}
 */
function recordChainHit(info, rawItem) {
  if (chainCache.has(info)) return
  chainCache.add(info)
  FoundChains.push(info)
  pendingChainCount++
  logBuf.push('[' + pendingChainCount + '] ' + info)
  if (rawItem) filteredChainsRaw.push(rawItem)
  scheduleSync()
}

/**
 * 检查地址是否属于目标模块，命中时记录指针链。
 * @param {number} address 地址。
 * @param {Array<string>} chain 偏移链（新偏移在前）。
 * @returns {boolean} 是否命中。
 */
function checkInModule(address, chain) {
  if (mainModuleFilter.value) {
    const mainMod = findMainModule()
    if (mainMod) {
      const hit = addrInAnyRange(mainMod, address)
      if (hit) {
        const info = mainMod.name + ':0x' + (address - hit.startNum).toString(16) + (chain.length
          ? ' -> ' + chain.join(' -> ') : '')
        recordChainHit(info, {
          module: mainMod.name,
          baseOffset: address - hit.startNum,
          chain: chain.slice()
        })
        return true
      }
    }
    return false
  }
  if (SearchModule) {
    const hit = addrInAnyRange(SearchModule, address)
    if (!hit) return false
    const info = SearchModule.name + ':0x' + (address - hit.startNum).toString(16) + (chain.length
      ? ' -> ' + chain.join(' -> ') : '')
    recordChainHit(info, null)
    return true
  }
  const list = modulesCache || []
  for (let i = 0; i < list.length; i++) {
    const hit = addrInAnyRange(list[i], address)
    if (hit) {
      const info = list[i].name + ':0x' + (address - hit.startNum).toString(16) + (chain.length
        ? ' -> ' + chain.join(' -> ') : '')
      recordChainHit(info, null)
      return true
    }
  }
  return false
}

/**
 * 查找主模块。
 * @returns {Object|null} 主模块对象。
 */
function findMainModule() {
  const list = modulesCache || loadAllModules()
  for (let i = 0; i < list.length; i++) {
    if (list[i].name === mainModuleName.value) return list[i]
  }
  for (let i = 0; i < list.length; i++) {
    if (list[i].name.indexOf(CFG.defaultMainModuleKeyword) >= 0) {
      mainModuleName.value = list[i].name
      return list[i]
    }
  }
  return null
}

/**
 * 读取 64 位指针值。
 * @param {number} addrNum 地址。
 * @returns {number} 指针数值，失败返回 0。
 */
function readPtr(addrNum) {
  try {
    const v = h5gg.getValue(toHexAddr(addrNum), 'I64')
    return Number(v) || 0
  } catch (e) {
    return 0
  }
}

/**
 * 构建可复制的指针链字符串。
 * @param {{module: string, baseOffset: number, chain: Array<string>}} item 指针链条目。
 * @returns {string} 例如 `Sky-iOS-Gold+0x529E8D0+0x1300+0x6C44`。
 */
function buildChainStr(item) {
  const parts = [item.module, '0x' + item.baseOffset.toString(16).toUpperCase()]
  for (let i = 0; i < item.chain.length; i++) {
    const val = item.chain[i].replace(/^0x/i, '')
    parts.push('0x' + val.toUpperCase())
  }
  return parts.join('+')
}

/**
 * 格式化整数值。
 * @param {*} v 原始值。
 * @returns {string} 数值文本或 NaN。
 */
function formatVal(v) {
  const n = Number(v)
  return isFinite(n) ? String(n) : 'NaN'
}

/**
 * 格式化浮点值（保留 6 位有效小数）。
 * @param {*} v 原始值。
 * @returns {string} 浮点文本或 NaN。
 */
function formatFloat(v) {
  const n = Number(v)
  return isFinite(n) ? parseFloat(n.toFixed(CFG.toFixedFloatDigits)).toString() : 'NaN'
}

/**
 * 格式化十六进制值。
 * @param {*} v 原始值。
 * @returns {string} 大写十六进制文本。
 */
function formatHex(v) {
  const n = Number(v)
  return isFinite(n) ? '0x' + (n >>> 0).toString(16).toUpperCase().padStart(CFG.outputHexPadLength, '0') : '-'
}

// ============ 本地标识管理 ============
/**
 * 从 localStorage 加载本地标识列表。
 * @returns {void}
 */
function loadTagList() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) {
      savedTagList.value = []
      return
    }
    const arr = JSON.parse(raw)
    savedTagList.value = Array.isArray(arr) ? arr : []
  } catch (e) {
    console.error('loadTagList', e)
    savedTagList.value = []
  }
}

/**
 * 将本地标识列表持久化到 localStorage。
 * @returns {void}
 */
function persistTagList() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedTagList.value))
  } catch (e) {
    console.error('persistTagList', e)
    uni.showToast({ title: TEXT.saveFailed, icon: 'none' })
  }
}

/**
 * 打开本地标识弹窗。
 * @returns {void}
 */
function openLocalModal() {
  persistTagList()
  loadTagList()
  localModalVisible.value = true
}

/**
 * 关闭本地标识弹窗。
 * @returns {void}
 */
function closeLocalModal() {
  localModalVisible.value = false
}

/**
 * 设置标识别名。
 * @param {string} key 标识 key。
 * @param {string|Event} e 输入值或事件。
 * @returns {void}
 */
function setAlias(key, e) {
  let val = ''
  if (e) {
    if (typeof e === 'string') val = e
    else if (e.target && e.target.value !== undefined) val = e.target.value
    else if (e.detail && e.detail.value !== undefined) val = e.detail.value
    else if (e.value !== undefined) val = e.value
  }
  const tag = savedTagList.value.find(t => t.key === key)
  if (tag) {
    tag.alias = String(val || '').trim()
    persistTagList()
  }
}

/**
 * 删除本地标识（二次确认）。
 * @param {string} key 标识 key。
 * @returns {void}
 */
function deleteTag(key) {
  uni.showModal({
    title: TEXT.deleteTitle,
    content: TEXT.deleteContent,
    success: (res) => {
      if (!res.confirm) return
      savedTagList.value = savedTagList.value.filter(t => t.key !== key)
      persistTagList()
      uni.showToast({ title: TEXT.deleted, icon: 'success', duration: 1000 })
    }
  })
}

/**
 * 格式化时间戳为 `YYYY-MM-DD HH:mm`。
 * @param {number} ts 时间戳。
 * @returns {string} 时间文本。
 */
function formatTime(ts) {
  if (!ts) return '-'
  const d = new Date(ts)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * 将当前过滤结果保存为本地标识（以输入地址为 key）。
 * @returns {void}
 */
function onSaveToLocal() {
  const list = filteredChainsRaw.length > filteredChains.value.length
    ? filteredChainsRaw
    : filteredChains.value

  if (list.length === 0) {
    uni.showToast({ title: TEXT.saveNoChains, icon: 'none' })
    return
  }
  let key = String(dataAddr.value || '').trim().toLowerCase()
  if (!key) {
    uni.showToast({ title: TEXT.saveEmpty, icon: 'none' })
    return
  }
  key = key.startsWith('0x') ? key : '0x' + key

  const chainsCopy = list.map(c => ({
    module: c.module,
    baseOffset: c.baseOffset,
    chain: Array.isArray(c.chain) ? c.chain.slice() : []
  }))

  loadTagList()
  const existing = savedTagList.value.find(t => t.key === key)

  if (existing) {
    uni.showModal({
      title: TEXT.saveOverwriteTitle,
      content: `${TEXT.saveOverwritePrefix}${key}${TEXT.saveOverwriteMiddle}${existing.alias || TEXT.saveOverwriteNone}${TEXT.saveOverwriteSuffix}`,
      success: (res) => {
        if (!res.confirm) return
        existing.chains = chainsCopy
        existing.time = Date.now()
        persistTagList()
        uni.showToast({ title: TEXT.saveOverwritten, icon: 'success' })
      }
    })
  } else {
    savedTagList.value.push({
      key,
      alias: '',
      time: Date.now(),
      chains: chainsCopy
    })
    persistTagList()
    uni.showToast({ title: `${TEXT.saveSuccessPrefix}${chainsCopy.length}${TEXT.saveSuccessSuffix}`, icon: 'success' })
  }
}

// ============ 校验 ============
/**
 * 打开校验弹窗。
 * @param {{key: string, alias: string}} tag 标识。
 * @returns {void}
 */
function openVerifyModal(tag) {
  verifyTagKey.value = tag.key
  verifyTagAlias.value = tag.alias ? `${tag.alias} (${tag.key})` : tag.key
  verifyBaseValue.value = ''
  verifyResults.value = []
  verifyModalVisible.value = true
}

/**
 * 关闭校验弹窗。
 * @returns {void}
 */
function closeVerifyModal() {
  verifyModalVisible.value = false
}

/**
 * 切换校验类型。
 * @param {string} t 类型。
 * @returns {void}
 */
function changeVerifyType(t) {
  verifyType.value = t
}

/**
 * 按类型读取并格式化地址值。
 * @param {string} addrStr 地址。
 * @param {string} type 类型。
 * @returns {string} 值文本或 ERR。
 */
function readValueByType(addrStr, type) {
  try {
    const v = h5gg.getValue(addrStr, type)
    if (type === 'F32') {
      const n = Number(v)
      return isFinite(n) ? parseFloat(n.toFixed(CFG.toFixedFloatDigits)).toString() : 'NaN'
    }
    return String(v)
  } catch (e) {
    return 'ERR'
  }
}

/**
 * 沿指针链解析到最终地址（只解析不读值）。
 * @param {{chain: Array<string>, baseOffset: number}} item 指针链条目。
 * @returns {{broken: boolean, brokenLevel: number, brokenAddr: string, finalAddr: number}} 解析结果。
 */
function resolveChainFinalAddr(item) {
  const mainMod = findMainModule()
  if (!mainMod) return { broken: true, brokenLevel: 0, brokenAddr: TEXT.notInMainModule }
  const soBase = mainMod.startNum
  const chain = item.chain.map(s => hexToNum(s))
  let addr = soBase + item.baseOffset

  for (let i = 0; i < chain.length - 1; i++) {
    const ptr = readPtr(addr)
    if (ptr === 0) {
      return { broken: true, brokenLevel: i + 1, brokenAddr: toHexAddr(addr).substring(2).toUpperCase() }
    }
    addr = ptr + chain[i]
  }
  const finalPtr = readPtr(addr)
  if (finalPtr === 0) {
    return { broken: true, brokenLevel: chain.length, brokenAddr: toHexAddr(addr).substring(2).toUpperCase() }
  }
  const finalAddr = finalPtr + chain[chain.length - 1]
  return { broken: false, finalAddr }
}

/**
 * 按用户输入的基准值校验标识下所有指针链。
 * @returns {void}
 */
function runVerify() {
  const tag = savedTagList.value.find(t => t.key === verifyTagKey.value)
  if (!tag) {
    uni.showToast({ title: TEXT.verifyTagMissing, icon: 'none' })
    return
  }

  const type = verifyType.value
  const baseInput = String(verifyBaseValue.value || '').trim()

  if (!baseInput) {
    uni.showToast({ title: TEXT.verifyBaseMissing, icon: 'none' })
    return
  }

  const baseNum = Number(baseInput)
  const baseIsNum = isFinite(baseNum)
  const isFloatType = type === 'F32'
  const results = []

  for (let i = 0; i < tag.chains.length; i++) {
    const item = tag.chains[i]
    const chainStr = buildChainStr(item)
    const r = { chainStr, broken: false, ok: true, finalAddr: '', value: '' }
    try {
      const resolved = resolveChainFinalAddr(item)
      if (resolved.broken) {
        r.broken = true
        r.brokenLevel = resolved.brokenLevel
        r.brokenAddr = resolved.brokenAddr
        r.ok = false
        results.push(r)
        continue
      }
      r.finalAddr = toHexAddr(resolved.finalAddr).substring(2).toUpperCase()
      const addrStr = toHexAddr(resolved.finalAddr)
      r.value = readValueByType(addrStr, type)

      const v = r.value
      const vNum = Number(v)
      if (isFloatType) {
        if (isFinite(vNum) && baseIsNum) {
          r.ok = Math.abs(vNum - baseNum) < CFG.floatEpsilon
          if (!r.ok) r.diff = Math.abs(vNum - baseNum).toFixed(CFG.toFixedFloatDigits)
        } else {
          r.ok = v === baseInput
        }
      } else {
        r.ok = v === baseInput
        if (!r.ok && isFinite(vNum) && baseIsNum) {
          r.diff = (vNum - baseNum).toString()
        }
      }
      results.push(r)
    } catch (e) {
      r.broken = true
      r.brokenLevel = 0
      r.brokenAddr = '异常:' + e.message
      r.ok = false
      results.push(r)
    }
  }

  verifyResults.value = results
}

/**
 * 将数字地址转换为 `0x...` 字符串（处理负数与大数）。
 * @param {number|bigint} n 地址。
 * @returns {string} 地址文本。
 */
function toHexAddr(n) {
  try {
    let v = typeof n === 'bigint' ? n : BigInt(Math.trunc(Number(n)))
    if (v < 0n) v = v + (1n << 64n)
    return '0x' + v.toString(16)
  } catch (e) {
    return '0x' + (Number(n) >>> 0).toString(16)
  }
}

/**
 * 解析单条指针链并读取各类型值。
 * @param {{module: string, baseOffset: number, chain: Array<string>}} item 指针链条目。
 * @returns {Object} 解析结果。
 */
function parseSingleChain(item) {
  const result = {
    broken: false,
    brokenLevel: 0,
    brokenAddr: '',
    finalAddr: '',
    chainStr: buildChainStr(item),
    vals: { I8: '-', I16: '-', I32: '-', I64: '-', F32: '-', HEX: '-' }
  }
  const mainMod = findMainModule()
  if (!mainMod) {
    result.broken = true
    result.brokenLevel = 0
    result.brokenAddr = TEXT.notInMainModule
    return result
  }
  const soBase = mainMod.startNum
  const chain = item.chain.map(s => hexToNum(s))
  let addr = soBase + item.baseOffset

  for (let i = 0; i < chain.length - 1; i++) {
    const ptr = readPtr(addr)
    if (ptr === 0) {
      result.broken = true
      result.brokenLevel = i + 1
      result.brokenAddr = toHexAddr(addr).substring(2).toUpperCase()
      return result
    }
    addr = ptr + chain[i]
  }
  const finalPtr = readPtr(addr)
  if (finalPtr === 0) {
    result.broken = true
    result.brokenLevel = chain.length
    result.brokenAddr = toHexAddr(addr).substring(2).toUpperCase()
    return result
  }
  const finalAddr = finalPtr + chain[chain.length - 1]
  result.finalAddr = toHexAddr(finalAddr).substring(2).toUpperCase()

  try {
    const a = toHexAddr(finalAddr)
    result.vals.I8 = formatVal(h5gg.getValue(a, CFG.valueReadTypes.I8))
    result.vals.I16 = formatVal(h5gg.getValue(a, CFG.valueReadTypes.I16))
    result.vals.I32 = formatVal(h5gg.getValue(a, CFG.valueReadTypes.I32))
    result.vals.I64 = formatVal(h5gg.getValue(a, CFG.valueReadTypes.I64))
    result.vals.F32 = formatFloat(h5gg.getValue(a, CFG.valueReadTypes.F32))
    result.vals.HEX = formatHex(h5gg.getValue(a, CFG.valueReadTypes.HEX))
  } catch (e) {}
  return result
}

// ============ 切片调度器（核心优化） ============
/**
 * 处理当前候选地址的一段时间片结果。
 * @returns {Promise<void>} 时间片处理完成。
 */
function processCandidateSlice() {
  return new Promise((resolve) => {
    const st = sliceState
    if (!st) {
      resolve()
      return
    }
    const sliceStart = performance.now()
    let processed = 0
    while (
      processed < RESULTS_PER_SLICE &&
      st.skip < st.count &&
      !stopFlag &&
      !pauseFlag.value &&
      (performance.now() - sliceStart) < TIME_SLICE_MS
    ) {
      const take = Math.min(GET_RESULTS_BATCH, st.count - st.skip)
      let part = []
      try {
        part = h5gg.getResults(take, st.skip)
      } catch (e) {
        part = []
      }
      if (!part || part.length === 0) {
        st.skip = st.count
        break
      }
      const curAddr = st.curAddr
      const maxOffset = st.maxOffset
      const curChain = st.curItem.chain
      const visited = st.visitedThisLevel
      const nextLevel = st.nextLevel
      for (let j = 0; j < part.length; j++) {
        const obj = part[j]
        const ptrValue = Number(obj.value)
        const ptrAddr = Number(obj.address)
        if ((ptrValue & CFG.pointerAlignMask) !== 0) continue
        if (ptrValue < CFG.minPointerValue) continue
        const offset = curAddr - ptrValue
        if (offset <= 0 || offset > maxOffset) continue
        const newChain = ['0x' + offset.toString(16)].concat(curChain)
        checkInModule(ptrAddr, newChain)
        if (!visited.has(ptrAddr)) {
          visited.add(ptrAddr)
          nextLevel.push({ addr: ptrAddr, chain: newChain })
        }
      }
      st.skip += part.length
      processed += part.length
    }
    resolve()
  })
}

/**
 * 对当前层的一个候选地址执行搜索并处理结果。
 * @returns {Promise<void>} 无返回值。
 */
async function runOneCandidate() {
  const st = sliceState
  if (!st) return
  const curItem = st.levelResults[st.idx]
  st.curItem = curItem
  st.curAddr = Number(curItem.addr)

  const valStart = Math.max(st.curAddr - st.maxOffset, CFG.minCandidateOffset)
  const valEnd = st.curAddr
  h5gg.clearResults()
  try {
    h5gg.searchNumber(valStart + '~' + valEnd, CFG.searchValueType, CFG.searchRangeFrom, CFG.searchRangeTo)
  } catch (e) {}
  st.count = h5gg.getResultsCount()

  if (st.count === 0) {
    st.skip = 0
    return
  }

  showTip('第' + (st.level + 1) + '层 ' + (st.idx + 1) + '/' + st.levelResults.length + ' => ' + st.count + '个')
  st.skip = 0

  while (st.skip < st.count && !stopFlag && !pauseFlag.value && sliceState === st) {
    await processCandidateSlice()
    await yieldToMain()
  }
}

/**
 * 调度下一个时间片（逐层推进搜索）。
 * @returns {void}
 */
function scheduleNextSlice() {
  if (schedulerTimer) {
    clearTimeout(schedulerTimer)
    schedulerTimer = null
  }
  if (pauseFlag.value && !stopFlag) return

  schedulerTimer = setTimeout(async () => {
    const st = sliceState
    if (!st || stopFlag) {
      finishSearch()
      return
    }

    if (st.idx >= st.levelResults.length) {
      st.levelResults = st.nextLevel
      st.nextLevel = []
      st.visitedThisLevel = new Set()
      st.idx = 0
      st.level++
      if (st.level >= st.maxLevel || st.levelResults.length === 0) {
        finishSearch()
        return
      }
      const seen = new Set()
      const uniq = []
      for (const it of st.levelResults) {
        if (!seen.has(it.addr)) {
          seen.add(it.addr)
          uniq.push(it)
        }
      }
      st.levelResults = uniq
      showTip('第' + (st.level + 1) + '层 候选' + st.levelResults.length + '个')
    }

    let done = 0
    while (done < CANDIDATES_PER_SLICE && st.idx < st.levelResults.length && !stopFlag && !pauseFlag.value) {
      await runOneCandidate()
      st.idx++
      done++
    }

    if (stopFlag) {
      finishSearch()
      return
    }
    if (pauseFlag.value) return
    scheduleNextSlice()
  }, 0)
}

/**
 * 初始化搜索状态并启动调度。
 * @param {number} dataAddress 数据地址。
 * @param {number} maxOffsetNum 最大偏移。
 * @param {number} maxLevelNum 最大层级。
 * @returns {void}
 */
function startSearch(dataAddress, maxOffsetNum, maxLevelNum) {
  stopFlag = false
  pauseFlag.value = false
  FoundChains = []
  chainCache.clear()
  filteredChainsRaw = []
  filteredChains.value = []
  sliceState = {
    level: 0,
    maxLevel: maxLevelNum,
    maxOffset: maxOffsetNum,
    levelResults: [{ addr: dataAddress, chain: [] }],
    idx: 0,
    nextLevel: [],
    visitedThisLevel: new Set(),
    curItem: null,
    curAddr: 0,
    count: 0,
    skip: 0
  }
  scheduleSync()
  scheduleNextSlice()
}

/**
 * 结束搜索：清定时器、搬完剩余日志并更新最终提示。
 * @returns {void}
 */
function finishSearch() {
  if (schedulerTimer) {
    clearTimeout(schedulerTimer)
    schedulerTimer = null
  }
  stopFlag = true
  pauseFlag.value = false

  if (syncRaf) {
    cancelAnimationFrame(syncRaf)
    syncRaf = null
  }
  if (lastSyncedCount < logBuf.length) {
    const arr = allResults.value
    for (let i = lastSyncedCount; i < logBuf.length; i++) arr.push(logBuf[i])
    lastSyncedCount = logBuf.length
    triggerRef(allResults)
  }
  if (pendingChainCount > 0) {
    chainCount.value = '已找到: ' + pendingChainCount + ' 条'
  }

  const tip = '搜索完毕，找到 ' + FoundChains.length + ' 条'
  showTip(tip)
  tipText.value = tip
  console.log(tip)
  setRunState(false)
  sliceState = null
}

// ============ 按钮事件 ============
/**
 * 开始搜索。
 * @returns {void}
 */
function onStart() {
  if (isRunning.value) return
  if (!modulesLoaded) populateModuleSelect()
  clearLog()

  const dataAddress = hexToNum(dataAddr.value)
  const maxOffsetNum = hexToNum(maxOffset.value)
  const maxLevelNum = parseInt(maxLevel.value)
  if (!dataAddress || !maxOffsetNum || !maxLevelNum) {
    showTip(TEXT.invalidParams)
    return
  }
  if (h5gg.getValue(dataAddress, 'I8') === '') {
    showTip(TEXT.invalidDataAddr)
    return
  }
  SearchModule = resolveSearchModule()
  showTip(TEXT.startSearchPrefix + (SearchModule ? SearchModule.name : TEXT.allModules))
  setRunState(true)
  startSearch(dataAddress, maxOffsetNum, maxLevelNum)
}

/**
 * 暂停 / 恢复搜索。
 * @returns {void}
 */
function onPause() {
  pauseFlag.value = !pauseFlag.value
  if (pauseFlag.value) {
    showTip(TEXT.paused)
  } else {
    showTip(TEXT.resume)
    if (isRunning.value) scheduleNextSlice()
  }
}

/**
 * 停止搜索。
 * @returns {void}
 */
function onStop() {
  stopFlag = true
  pauseFlag.value = false
  showTip(TEXT.stopping)
  if (schedulerTimer) {
    clearTimeout(schedulerTimer)
    schedulerTimer = null
  }
  finishSearch()
  sliceState = null
}

/**
 * 清空日志（搜索中不可清空）。
 * @returns {void}
 */
function onClear() {
  if (isRunning.value) {
    showTip(TEXT.searchingCannotClear)
    return
  }
  clearLog()
}

/**
 * 折叠 / 展开参数面板。
 * @returns {void}
 */
function onTogglePanel() {
  paramVisible.value = !paramVisible.value
}

/**
 * 模块选择变化。
 * @param {{target?: {value: *}, detail?: {value: *}}} e 选择事件。
 * @returns {void}
 */
function onModuleChange(e) {
  const val = e.target && e.target.value !== undefined
    ? e.target.value
    : e.detail && e.detail.value
  moduleIndex.value = parseInt(val, 10) || 0
}

/**
 * 切换主模块过滤开关。
 * @returns {void}
 */
function toggleMainFilter() {
  mainModuleFilter.value = !mainModuleFilter.value
  showTip(mainModuleFilter.value
    ? TEXT.mainFilterOnPrefix + mainModuleName.value + TEXT.mainFilterOnSuffix
    : TEXT.mainFilterOff)
}

/**
 * 解析过滤后的指针链并展示结果。
 * @returns {void}
 */
function onParseFiltered() {
  const list = filteredChainsRaw.length > filteredChains.value.length
    ? filteredChainsRaw
    : filteredChains.value

  if (list.length === 0) {
    showTip(TEXT.noChainsToParse)
    return
  }
  showTip(TEXT.parsingPrefix + list.length + TEXT.parsingSuffix)
  const results = []
  for (let i = 0; i < list.length; i++) {
    try {
      results.push(parseSingleChain(list[i]))
    } catch (e) {
      results.push({
        broken: true,
        brokenLevel: 0,
        brokenAddr: '异常:' + e.message,
        finalAddr: '',
        chainStr: buildChainStr(list[i]),
        vals: { I8: '-', I16: '-', I32: '-', I64: '-', F32: '-', HEX: '-' }
      })
    }
  }
  parseResults.value = results
  parseModalVisible.value = true
  const ok = results.filter(r => !r.broken).length
  showTip(`${TEXT.parseDonePrefix}${ok}${TEXT.parseDoneMiddle}${results.length - ok}${TEXT.parseDoneSuffix}`)
}

/**
 * 关闭解析结果弹窗。
 * @returns {void}
 */
function closeParseModal() {
  parseModalVisible.value = false
}

/**
 * 复制文本并提示结果。
 * @param {string} text 文本。
 * @returns {void}
 */
function copyToClipboard(text) {
  if (typeof text !== 'string' || !text.trim()) {
    uni.showToast({ title: TEXT.copyEmpty, icon: 'none' })
    return
  }
  copyText(text)
    .then(() => uni.showToast({ title: TEXT.copied, icon: 'success', duration: 1200 }))
    .catch(() => uni.showToast({ title: TEXT.copyFailed, icon: 'none' }))
}

/**
 * 复制单条解析后的指针链。
 * @param {Object} item 解析结果。
 * @returns {void}
 */
function copyOneChain(item) {
  copyToClipboard(item.chainStr)
}

/**
 * 复制全部解析后的指针链。
 * @returns {void}
 */
function copyAllChains() {
  const allText = parseResults.value.map(r => r.chainStr).join('\n')
  copyToClipboard(allText)
}

/**
 * 阻止触摸事件冒泡。
 * @param {Event} e 事件。
 * @returns {void}
 */
function preventTouch(e) {
  e.stopPropagation()
}

// ============ 生命周期 ============
/** @type {?ResizeObserver} 日志区尺寸观察器 */
let resizeObserver = null

onMounted(() => {
  try {
    loadTagList()
  } catch (e) {}
  if (typeof h5gg === 'undefined') {
    uni.showToast({ title: TEXT.h5ggUndefined, icon: 'none' })
    return
  }
  try {
    h5gg.require(CFG.h5ggMinVersion)
  } catch (e) {}

  nextTick(() => {
    try {
      populateModuleSelect()
    } catch (e) {
      console.error(e)
    }

    const query = uni.createSelectorQuery()
    query.select('.log-scroll').boundingClientRect(rect => {
      if (rect && rect.height) {
        viewportHeight.value = rect.height
      }
    }).exec()
  })

  if (typeof window !== 'undefined' && window.ResizeObserver) {
    try {
      const el = document.querySelector('.log-scroll')
      if (el) {
        resizeObserver = new ResizeObserver(() => {
          const r = el.getBoundingClientRect()
          if (r.height) viewportHeight.value = r.height
        })
        resizeObserver.observe(el)
      }
    } catch (e) {}
  }
})

onUnmounted(() => {
  if (schedulerTimer) clearTimeout(schedulerTimer)
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  if (syncRaf) cancelAnimationFrame(syncRaf)
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<style scoped>
.wrapper {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	gap: 3px;
}

.panel {
	/* background: #fff; */
	border-radius: 8px;
	padding: 2px;
	width: 100%;
	flex-shrink: 0;
	color: #333;
}

.panel.log-panel {
	flex: 1;
	display: flex;
	flex-direction: column;
	min-height: 0;
	overflow: hidden;
}

.row {
	display: flex;
	flex-wrap: wrap;
	/* gap: 6px; */
	align-items: center;
	margin-bottom: 4px;
	height: 30px;
	line-height: 30px;
}

.row:last-child {
	margin-bottom: 4px;
}

.row input {
	height: 100%;
}

label {
	color: #333;
	font-size: 12px;
}

input {
	flex: 1;
	border: 1px solid #ddd;
	border-radius: 12px;
	min-width: 140px;
	font-size: 12px;
	outline: none;
	background: #fff;
	color: #333;
	padding-left: 4px;
}

input:focus {
	border-color: #007aff;
}

select.native-select {
	flex: 1;
	min-width: 140px;
	border: 1px solid #ddd;
	border-radius: 12px;
	font-size: 12px;
	color: #333;
	height: 26px;
	box-sizing: border-box;
	outline: none;
	/* 去掉 iOS 默认圆角 */
	-webkit-appearance: none;
	appearance: none;
	/* 自绘下拉箭头 */
	background: #fff url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8L2 4h8z'/%3E%3C/svg%3E") no-repeat right 6px center;
	padding: 4px 22px 4px 6px;
}

select.native-select:focus {
	border-color: #007aff;
	border-radius: 12px;
}

.btn-bar {
	display: flex;
	gap: 6px;
	flex-wrap: wrap;
}

button {
	padding: 6px;
	border: none;
	border-radius: 4px;
	font-size: 12px;
	cursor: pointer;
	touch-action: manipulation;
	line-height: 1.2;
	margin: 0;
}

button::after {
	border: none;
}

#start {
	background: #007aff;
	color: #fff;
}

#pause {
	background: #ff9500;
	color: #fff;
}

#stop {
	background: #ff3b30;
	color: #fff;
}

#clear {
	background: #8e8e93;
	color: #fff;
}

#togglePanel {
	background: #34c759;
	color: #fff;
}

#near {
	background: #5856d6;
	color: #fff;
	padding: 6px;
	border: none;
	border-radius: 4px;
	font-size: 12px;
	cursor: pointer;
	touch-action: manipulation;
	line-height: 1.2;
	margin: 0;
	-webkit-tap-highlight-color: transparent;
}

#near:active {
	opacity: 0.8;
}

#near::after {
	border: none;
}

.near-mask {
	position: fixed;
	inset: 0;
	z-index: 99999;
	background: #0b0e14;
	display: flex;
	flex-direction: column;
}

.near-mask>* {
	flex: 1;
	min-height: 0;
}

#gotoWeb {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 6px;
	border: none;
	border-radius: 4px;
	font-size: 12px;
	cursor: pointer;
	touch-action: manipulation;
	line-height: 1.2;
	margin: 0;
	background: #34c759;
	/* 和“关闭/打开”同绿色；想区分可换 #5856d6 */
	color: #fff;
	text-decoration: none;
	-webkit-tap-highlight-color: transparent;
}

#gotoWeb:active {
	opacity: 0.8;
}

button[disabled] {
	opacity: 0.5;
	pointer-events: none;
}

#logTip {
	color: #f00;
	padding-top: 2px;
	/* background: #fdfdfd; */
	font-size: 12px;
	display: flex;
	justify-content: space-between;
	border-bottom: 1px solid #fff;
}

#logTip .count {
	color: #007aff;
	font-weight: bold;
}

/* ========== 虚拟滚动日志区 ========== */
.log-scroll {
	flex: 1;
	min-height: 100px;
	width: 100%;
	/* background: #fdfdfd; */
	border-radius: 6px;
	overflow: hidden;
}

.log-spacer {
	position: relative;
	width: 100%;
}

.log-line {
	position: absolute;
	left: 0;
	right: 0;
	height: 16px;
	line-height: 16px;
	padding: 0 4px;
	font-size: 12px;
	color: #005ea5;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	font-family: -apple-system, system-ui, sans-serif;
}

/* 过滤开关 */
.filter-row {
	gap: 8px;
	height: auto;
	line-height: 1.4;
	padding: 2px 0;
}

.filter-switch {
	width: 40px;
	height: 22px;
	border-radius: 11px;
	background: #ddd;
	position: relative;
	transition: background .2s;
	flex-shrink: 0;
	cursor: pointer;
}

.filter-switch.on {
	background: #34c759;
}

.switch-knob {
	position: absolute;
	top: 2px;
	left: 2px;
	width: 18px;
	height: 18px;
	border-radius: 50%;
	background: #fff;
	box-shadow: 0 1px 3px rgba(0, 0, 0, .2);
	transition: transform .2s;
}

.filter-switch.on .switch-knob {
	transform: translateX(18px);
}

.filter-label {
	font-size: 12px;
	color: #fff;
	font-weight: 500;
}

#parseBtn {
	background: #5856d6;
	color: #fff;
	font-weight: 600;
}

/* 解析弹窗 */
.modal-mask {
	position: fixed;
	inset: 0;
	background: rgba(0, 0, 0, .5);
	z-index: 9999;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 16px;
}

.parse-modal {
	background: #f7f8fa;
	width: 100%;
	max-width: 720px;
	max-height: 86vh;
	border-radius: 14px;
	display: flex;
	flex-direction: column;
	overflow: hidden;
	box-shadow: 0 12px 40px rgba(0, 0, 0, .25);
	animation: modalIn .22s ease;
}

@keyframes modalIn {
	from {
		transform: translateY(16px) scale(.98);
		opacity: 0;
	}

	to {
		transform: translateY(0) scale(1);
		opacity: 1;
	}
}

.parse-head {
	background: linear-gradient(135deg, #5856d6, #7b6ef6);
	color: #fff;
	padding: 14px 16px;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	flex-shrink: 0;
}

.parse-title {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.title-main {
	font-size: 15px;
	font-weight: 600;
}

.title-sub {
	font-size: 11px;
	opacity: .85;
	margin-top: 2px;
}

.parse-actions {
	display: flex;
	gap: 6px;
	flex-shrink: 0;
}

.mini-btn {
	padding: 6px 10px;
	border: none;
	border-radius: 6px;
	font-size: 11px;
	background: rgba(255, 255, 255, .22);
	color: #fff;
	cursor: pointer;
	line-height: 1.2;
}

.mini-btn.primary {
	background: rgba(255, 255, 255, .32);
	font-weight: 600;
}

.mini-btn:active {
	opacity: .8;
}

.parse-body {
	flex: 1;
	overflow-y: auto;
	padding: 10px;
	-webkit-overflow-scrolling: touch;
}

.parse-item {
	background: #fff;
	border-radius: 10px;
	padding: 10px 12px;
	margin-bottom: 8px;
	border-left: 3px solid #34c759;
	box-shadow: 0 1px 3px rgba(0, 0, 0, .06);
}

.parse-item.is-broken {
	border-left-color: #ff3b30;
	background: #fff7f6;
}

.item-head {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 6px;
}

.item-index {
	font-size: 12px;
	font-weight: 700;
	color: #5856d6;
	background: #eef0ff;
	border-radius: 4px;
	padding: 1px 6px;
}

.item-status {
	font-size: 11px;
	font-weight: 600;
}

.status-ok {
	color: #34c759;
}

.status-broken {
	color: #ff3b30;
}

.item-spacer {
	flex: 1;
}

.copy-btn {
	padding: 3px 8px;
	border: 1px solid #5856d6;
	background: #fff;
	color: #5856d6;
	border-radius: 6px;
	font-size: 11px;
	cursor: pointer;
	line-height: 1.3;
}

.copy-btn:active {
	background: #5856d6;
	color: #fff;
}

.broken-tip {
	display: flex;
	gap: 10px;
	background: #ffeceb;
	border-radius: 6px;
	padding: 6px 10px;
	margin-bottom: 6px;
	flex-wrap: wrap;
}

.broken-text {
	color: #ff3b30;
	font-size: 12px;
	font-weight: 600;
}

.broken-addr {
	color: #b85450;
	font-size: 11px;
	font-family: Menlo, monospace;
}

.chain-row {
	display: flex;
	align-items: flex-start;
	gap: 4px;
	margin-bottom: 4px;
}

.chain-label {
	font-size: 11px;
	color: #999;
	flex-shrink: 0;
}

.chain-text {
	font-family: Menlo, Consolas, monospace;
	font-size: 12px;
	color: #333;
	word-break: break-all;
	line-height: 1.4;
}

.addr-row {
	display: flex;
	align-items: center;
	gap: 4px;
	margin-bottom: 6px;
}

.addr-label {
	font-size: 11px;
	color: #999;
	flex-shrink: 0;
}

.addr-text {
	font-family: Menlo, Consolas, monospace;
	font-size: 12px;
	color: #5856d6;
	font-weight: 600;
}

.values-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 4px;
}

@media (max-width: 480px) {
	.values-grid {
		grid-template-columns: repeat(2, 1fr);
	}
}

.val-cell {
	display: flex;
	align-items: center;
	justify-content: space-between;
	background: #f5f6f8;
	border-radius: 6px;
	padding: 4px 8px;
	gap: 6px;
	overflow: hidden;
}

.val-key {
	font-size: 10px;
	color: #888;
	font-weight: 600;
	flex-shrink: 0;
}

.val-v {
	font-family: Menlo, Consolas, monospace;
	font-size: 11px;
	color: #222;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	text-align: right;
}

.val-v.hex {
	color: #ff9500;
	font-weight: 600;
}

/* 保存行 */
.save-row {
	display: flex;
	gap: 6px;
	height: auto;
	padding: 2px 0;
}

.save-row button {
	flex: 1;
}

#saveLocal {
	background: #5856d6;
	color: #fff;
	font-weight: 600;
}

#openLocal {
	background: #0a84ff;
	color: #fff;
}

#localMgrBtn {
	background: #0a84ff;
	color: #fff;
}

/* 本地标识列表 */
.local-modal {
	max-width: 640px;
}

.empty-tip {
	padding: 30px 16px;
	text-align: center;
	color: #999;
	font-size: 13px;
}

.tag-item {
	/* background: #fff; */
	border-radius: 10px;
	padding: 10px 12px;
	margin-bottom: 8px;
	border-left: 3px solid #0a84ff;
	box-shadow: 0 1px 3px rgba(0, 0, 0, .06);
}

.tag-head {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 6px;
	flex-wrap: wrap;
}

.tag-index {
	font-size: 12px;
	font-weight: 700;
	color: #0a84ff;
	background: #e6f2ff;
	border-radius: 4px;
	padding: 1px 6px;
}

.tag-key {
	font-family: Menlo, Consolas, monospace;
	font-size: 12px;
	color: #333;
	font-weight: 600;
}

.tag-count {
	font-size: 11px;
	color: #999;
}

.copy-btn.danger {
	border-color: #ff3b30;
	color: #ff3b30;
}

.copy-btn.danger:active {
	background: #ff3b30;
	color: #fff;
}

.tag-alias-row {
	display: flex;
	align-items: center;
	gap: 6px;
	margin-bottom: 4px;
}

.alias-label {
	font-size: 11px;
	color: #999;
	flex-shrink: 0;
}

.alias-input {
	flex: 1;
	height: 26px;
	border: 1px solid #ddd;
	border-radius: 6px;
	padding: 0 8px;
	font-size: 12px;
	/* background: #fff; */
}

.tag-meta {
	font-size: 10px;
	color: #bbb;
}

/* 校验弹窗 */
.verify-modal {
	max-width: 720px;
}

.verify-head {
	background: linear-gradient(135deg, #0a84ff, #34c759);
}

.verify-type-bar {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 10px 12px;
	/* background: #fff; */
	border-bottom: 1px solid #eee;
	flex-wrap: wrap;
	flex-shrink: 0;
}

.type-label {
	font-size: 12px;
	color: #666;
	font-weight: 600;
}

.type-chip {
	padding: 4px 10px;
	border-radius: 14px;
	background: #f2f2f7;
	color: #555;
	font-size: 11px;
	font-weight: 600;
	cursor: pointer;
	font-family: Menlo, monospace;
}

.type-chip.active {
	background: #0a84ff;
	color: #fff;
}

.verify-base-bar {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 8px 12px;
	background: #fafbfc;
	border-bottom: 1px solid #eee;
	flex-shrink: 0;
}

.base-input {
	flex: 1;
	height: 28px;
	border: 1px solid #ddd;
	border-radius: 6px;
	padding: 0 8px;
	font-size: 12px;
	/* background: #fff; */
}

.parse-item.is-match {
	border-left-color: #0a84ff;
}

.verify-val-row {
	display: flex;
	align-items: center;
	gap: 6px;
	flex-wrap: wrap;
}

.diff-text {
	font-size: 10px;
	color: #ff9500;
	font-family: Menlo, monospace;
}

/* 校验弹窗里的"开始校验"按钮（白底上有颜色） */
.verify-run-btn {
	padding: 0 14px;
	height: 28px;
	line-height: 28px;
	border: none;
	border-radius: 6px;
	font-size: 12px;
	font-weight: 600;
	background: #0a84ff;
	color: #fff;
	cursor: pointer;
	flex-shrink: 0;
	touch-action: manipulation;
}

.verify-run-btn:active {
	opacity: 0.8;
}
</style>