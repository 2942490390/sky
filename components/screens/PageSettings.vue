<template>
	<view class="page-wrapper">
		<!-- 监控面板：覆盖在设置页上层 -->
		<PageDevMonitor v-if="showMonitor" @close="showMonitor = false" />
		<view class="page">
			<!-- 顶部操作栏 -->
			<view class="toolbar">
				<text class="title">指针链配置</text>
				<view class="tools">
					<view class="mini-btn add" @click="addRow">新增</view>
					<view class="mini-btn reset" @click="onReset">重置</view>
					<view class="mini-btn copy" @click="onCopy">复制</view>
					<view class="mini-btn import" @click="openImport">导入</view>
					<view class="mini-btn dev" @click="openDev">开发者</view>
				</view>
			</view>

			<!-- 配置列表 -->
			<scroll-view ref="listRef" class="list" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true"
				@scroll="onScroll" :style="{ height: listHeight + 'px' }">
				<view ref="listContentRef" class="list-content">
					<view v-for="(item, idx) in list" :key="item.id" class="card"
						:class="{ 'card-active': idx === highlightIndex }">
						<!-- 第一行：功能 key 选择 + 删除 -->
						<view class="card-header">
							<select class="key-select" :value="getKeyIndex(item.key)"
								@change="e => onKeyChange(idx, e)">
								<option v-for="(fk, i) in functionKeys" :key="fk.key" :value="i">{{ fk.label }} ({{
									fk.key
								}})</option>
							</select>
							<view class="mini-btn del" @click.stop="removeRow(idx)">删除</view>
							<view class="mini-btn paste" @click.stop="paste(idx)">粘贴</view>
						</view>

						<!-- 第二行：基址偏移 -->
						<view class="row">
							<text class="row-label">基址偏移</text>
							<input class="row-input" v-model="item.base" placeholder="0x54A3B48"
								@focus="onInputFocus(idx)" />
						</view>

						<!-- 第三行：多级偏移链 -->
						<view class="chain-block">
							<view class="chain-header">
								<text class="row-label">偏移链 ({{ item.chain.length }}/{{ MAX_CHAIN }})</text>
								<view class="mini-btn add-chain"
									:class="{ 'is-disabled': item.chain.length >= MAX_CHAIN }"
									@click.stop="item.chain.length >= MAX_CHAIN ? null : addChain(idx)">+ 加一级</view>
							</view>
							<view class="chain-list">
								<view v-for="(c, ci) in item.chain" :key="c.id" class="chain-item">
									<text class="chain-idx">[{{ ci + 1 }}]</text>
									<input class="chain-input" v-model="c.val" placeholder="0xC48"
										@focus="onInputFocus(idx)" />
									<view v-if="item.chain.length > 1" class="mini-btn del-chain"
										@click.stop="removeChain(idx, c.id)">×</view>
								</view>
							</view>
						</view>

						<!-- 预览 -->
						<view class="preview">
							<text class="preview-label">预览:</text>
							<text class="preview-code">{{ formatPreview(item) }}</text>
						</view>
					</view>

					<!-- 空状态 -->
					<view v-if="list.length === 0" class="empty">
						<text>暂无配置，点击「+ 新增」开始</text>
					</view>
				</view>
			</scroll-view>

			<!-- 底部保存按钮 -->
			<view class="footer">
				<view class="save-btn" @click="onSave">保存配置</view>
			</view>

			<!-- ========== 弹窗：选择要设定的功能 ========== -->
			<view v-if="showFuncPicker" class="modal-mask" @click="closeFuncPicker">
				<view class="modal-box" @click.stop>
					<view class="modal-title">选择要设定的功能</view>
					<scroll-view class="modal-list" scroll-y>
						<view class="modal-grid">
							<view v-for="fk in functionKeys" :key="fk.key" class="modal-item"
								:class="{ active: importTargetKey === fk.key }" @click="onModalItemClick(fk.key)">
								<text class="modal-item-label">{{ fk.label }}</text>
								<text class="modal-item-code">{{ fk.key }}</text>
							</view>
						</view>
					</scroll-view>
					<view class="modal-footer">
						<view class="mini-btn reset" @click="closeFuncPicker">取消</view>
						<view class="mini-btn add" :class="{ 'is-disabled': !importTargetKey }"
							@click="importTargetKey && onFuncPicked()">确定</view>
					</view>
				</view>
			</view>

			<!-- ========== 弹窗：粘贴指针链 ========== -->
			<view v-if="pasteVisible" class="modal-mask" @click.self="closePaste">
				<view class="modal-box paste-box">
					<view class="modal-title">粘贴指针链</view>

					<view class="paste-hint">
						<text>支持格式（单条）：</text>
						<text class="paste-hint-code">Sky-iOS-Gold+0x529E8D0+0x1300+0x6C44</text>
						<text class="paste-hint-code">[Sky-iOS-Gold+0x4885C30]+0x108+0x4A24</text>
					</view>

					<textarea class="paste-textarea" v-model="pasteInput" placeholder="在此粘贴指针链..." auto-height
						:maxlength="cfg.pasteMaxLength" />

					<view class="paste-footer">
						<view class="mini-btn reset" @click="closePaste">取消</view>
						<view class="mini-btn add" @click="confirmPaste">确定</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
/**
 * @file 设置页组件（PageSettings）。
 * @description
 * 提供指针链配置的查看、编辑、新增、删除、保存、重置、复制、导入与开发监控入口，
 * 并在启动时检测默认配置更新。参数来自 `config/settings.config.js`。
 */

import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import {
  applyNewConfig,
  exportAsJS,
  getKeyOptions,
  getUpdateStatus,
  keepLocalConfig,
  loadOffsets,
  resetOffsets,
  saveOffsets,
  syncHashSilently
} from '@/common/core/offsetsStore.js'
import { copyWithToast } from '@/utils/clipboard.js'
import { clearAllAddrCache, clearOffsets } from '@/common/core/h5gg.js'
import { checkHeader, filterStableChains, parseText, toChainPair } from '@/common/pointer/pointerImporter.js'
import { extractFile, readFileStream } from '@/common/core/fileStreamReader.js'
import PageDevMonitor from '../dev/PageDevMonitor.vue'
import {
  PAGE_SETTINGS_CONFIG as CFG,
  PAGE_SETTINGS_TEXT as TEXT,
  PAGE_SETTINGS_LOG as LOG
} from '@/config/settings.config.js'

/** 模板可访问的配置 */
const cfg = CFG

/** 列表可视高度 */
const listHeight = ref(CFG.defaultListHeight)
/** 滚动目标位置 */
const scrollTop = ref(0)
/** 列表内容引用 */
const listContentRef = ref(null)
/** 高亮卡片索引 */
const highlightIndex = ref(-1)

/** 当前实际滚动位置 */
let currentScrollTop = 0
/** 是否正在自动滚动 */
let isAutoScrolling = false
/** 列表内容高度 */
let contentHeight = 0
/** 列表可视高度缓存 */
let viewportHeight = 0
/** 内容尺寸观察器 */
let observer = null
/** 聚焦后恢复滚动定时器 */
let focusScrollTimer = null
/** 自动滚动收尾定时器 */
let scrollFinalizeTimer = null

/** 是否显示开发监控 */
const showMonitor = ref(false)

/**
 * 打开开发监控面板。
 * @returns {void}
 */
function openDev() {
  showMonitor.value = true
}

/** @type {number} 唯一 id 自增计数 */
let _uid = 0

/**
 * 生成唯一 id。
 * @returns {number} 新 id。
 */
const genId = () => ++_uid

/**
 * 创建偏移链条目。
 * @param {string} [val='0x0'] 偏移值。
 * @returns {{id: number, val: string}} 链条目。
 */
function makeChain(val = CFG.defaultChainValue) {
  return { id: genId(), val }
}

/**
 * 创建配置卡片。
 * @param {string} [key] 功能 key。
 * @returns {{id: number, key: string, base: string, chain: Array<Object>}} 配置卡片。
 */
function makeCard(key = '') {
  return {
    id: genId(),
    key: key || functionKeys[0].key,
    base: CFG.defaultBase,
    chain: [makeChain()]
  }
}

// ===== 导入相关状态 =====
/** 功能选择弹窗是否可见 */
const showFuncPicker = ref(false)
/** 导入目标功能 key */
const importTargetKey = ref('')

/**
 * 选择导入目标功能。
 * @param {string} key 功能 key。
 * @returns {void}
 */
function onModalItemClick(key) {
  importTargetKey.value = key
}

// ===== 滚动处理 =====
/**
 * 监听用户滚动并同步位置。
 * @param {{detail?: {scrollTop: number}}} e 滚动事件。
 * @returns {void}
 */
function onScroll(e) {
  if (!e || !e.detail) return
  currentScrollTop = e.detail.scrollTop
  if (!isAutoScrolling) {
    if (scrollTop.value !== currentScrollTop) {
      scrollTop.value = currentScrollTop
    }
  }
}

/**
 * 测量列表内容高度。
 * @returns {void}
 */
function measureContent() {
  if (!listContentRef.value) return
  const el = listContentRef.value.$el || listContentRef.value
  if (el && typeof el.getBoundingClientRect === 'function') {
    const rect = el.getBoundingClientRect()
    contentHeight = Math.ceil(rect.height)
  }
}

/**
 * 测量列表可视高度。
 * @returns {Promise<number>} 可视高度。
 */
function measureViewport() {
  return new Promise(resolve => {
    const query = uni.createSelectorQuery()
    query.select('.list').boundingClientRect(rect => {
      if (rect && rect.height) {
        viewportHeight = Math.ceil(rect.height)
      }
      resolve(viewportHeight)
    }).exec()
  })
}

/**
 * 设置受控滚动位置（同步绑定值并直接写入 DOM）。
 * @param {number} v 目标滚动位置。
 * @returns {void}
 */
function safeSetScrollTop(v) {
  if (!Number.isFinite(v)) return
  if (scrollTop.value === v) return

  scrollTop.value = v

  nextTick(() => {
    if (listRef.value && listRef.value.$el) {
      listRef.value.$el.scrollTop = v
    }
  })
}

/** 列表滚动组件引用 */
const listRef = ref(null)

/**
 * 滚动到指定卡片并修正边界。
 * @param {number} idx 卡片索引。
 * @returns {Promise<void>} 无返回值。
 */
async function scrollToIndex(idx) {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, CFG.scrollAutoDelayMs))

  const query = uni.createSelectorQuery()
  const res = await new Promise(resolve => {
    query.select('.list-content').boundingClientRect()
    query.selectAll('.card').boundingClientRect()
    query.exec(resolve)
  })

  const contentRect = res[0]
  const cardRects = res[1]
  if (!contentRect || !cardRects || !cardRects[idx]) return

  const offsetInContent = cardRects[idx].top - contentRect.top
  let target = offsetInContent - CFG.scrollPaddingTop

  measureContent()
  const visibleHeight = await measureViewport()
  const maxScroll = Math.max(0, contentHeight - (visibleHeight || listHeight.value))
  target = Math.max(0, Math.min(target, maxScroll))

  isAutoScrolling = true
  safeSetScrollTop(target)

  if (scrollFinalizeTimer) clearTimeout(scrollFinalizeTimer)
  scrollFinalizeTimer = setTimeout(() => {
    isAutoScrolling = false
    currentScrollTop = target
    safeSetScrollTop(target)
  }, CFG.scrollSettleDelayMs)
}

/**
 * 输入框聚焦后恢复列表滚动位置，防止键盘顶起导致跳动。
 * @param {number} idx 卡片索引（保留参数，当前仅恢复位置）。
 * @returns {void}
 */
function onInputFocus(idx) {
  const savedScrollTop = currentScrollTop

  if (focusScrollTimer) {
    clearTimeout(focusScrollTimer)
    focusScrollTimer = null
  }
  if (scrollFinalizeTimer) {
    clearTimeout(scrollFinalizeTimer)
    scrollFinalizeTimer = null
  }

  /**
   * 恢复滚动位置。
   * @returns {void}
   */
  const restore = () => {
    isAutoScrolling = true
    scrollTop.value = savedScrollTop
    requestAnimationFrame(() => {
      setTimeout(() => {
        isAutoScrolling = false
        currentScrollTop = savedScrollTop
        scrollTop.value = savedScrollTop
      }, CFG.focusRestoreDelayMs)
    })
  }

  restore()
  focusScrollTimer = setTimeout(restore, CFG.focusRestoreRetryMs)
  focusScrollTimer = setTimeout(restore, CFG.focusRestoreRetryAgainMs)
}

/**
 * 解析粘贴的指针链文本。
 * 支持 `Sky-iOS-Gold+0x529E8D0+0x1300+0x6C44` 与 `[Sky-iOS-Gold+0x4885C30]+0x108+0x4A24`。
 * @param {string} text 粘贴文本。
 * @returns {{base: string, chain: Array<string>}|null} 解析结果。
 */
function parsePastedChain(text) {
  if (typeof text !== 'string') return null

  let s = text.trim().replace(/[[\]]/g, '').trim()
  if (!s) return null

  const parts = s.split('+').map(p => p.trim()).filter(Boolean)
  if (parts.length < 2) return null

  let baseIdx = 1
  if (/^0x[0-9a-fA-F]+$/.test(parts[0])) {
    baseIdx = 0
  }

  const baseRaw = parts[baseIdx]
  if (!/^0x[0-9a-fA-F]+$/.test(baseRaw)) return null

  const chainRaw = parts.slice(baseIdx + 1)
  if (chainRaw.length === 0) return null

  for (const c of chainRaw) {
    if (!/^0x[0-9a-fA-F]+$/.test(c)) return null
  }

  const base = '0x' + parseInt(baseRaw, 16).toString(16).toUpperCase()
  const chain = chainRaw.map(c => '0x' + parseInt(c, 16).toString(16).toUpperCase())

  return { base, chain }
}

// ===== 粘贴弹窗状态 =====
/** 粘贴弹窗是否可见 */
const pasteVisible = ref(false)
/** 粘贴文本内容 */
const pasteInput = ref('')
/** 粘贴目标卡片索引 */
const pasteTargetIndex = ref(-1)

/**
 * 打开粘贴弹窗。
 * @param {number} idx 目标卡片索引。
 * @returns {Promise<void>} 无返回值。
 */
async function paste(idx) {
  pasteTargetIndex.value = idx
  pasteInput.value = ''
  pasteVisible.value = true
}

/**
 * 关闭粘贴弹窗并清空状态。
 * @returns {void}
 */
function closePaste() {
  pasteVisible.value = false
  pasteInput.value = ''
  pasteTargetIndex.value = -1
}

/**
 * 确认粘贴并写入目标卡片。
 * @returns {Promise<void>} 无返回值。
 */
async function confirmPaste() {
  const idx = pasteTargetIndex.value
  if (idx < 0 || idx >= list.value.length) {
    closePaste()
    return
  }

  const parsed = parsePastedChain(pasteInput.value)
  if (!parsed) {
    uni.showToast({ icon: 'none', title: TEXT.formatError, duration: 2000 })
    return
  }

  list.value[idx].base = parsed.base
  list.value[idx].chain = parsed.chain.map(v => makeChain(v))

  highlightIndex.value = idx
  setTimeout(() => {
    highlightIndex.value = -1
  }, CFG.highlightPasteMs)

  closePaste()

  uni.showToast({ icon: 'success', title: TEXT.replaced, duration: 1000 })

  await nextTick()
  await scrollToIndex(idx)
}

/**
 * 安装内容尺寸观察器（新增卡片时自动滚到底部）。
 * @returns {void}
 */
function setupObserver() {
  if (typeof MutationObserver === 'undefined') return
  if (!listContentRef.value) return
  const el = listContentRef.value.$el || listContentRef.value
  if (!el) return

  observer = new MutationObserver((mutations) => {
    measureContent()

    const hasAddedCard = mutations.some(m =>
      m.type === 'childList' &&
      m.addedNodes &&
      m.addedNodes.length > 0
    )
    if (!hasAddedCard) return

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        measureContent()
        const visibleHeight = viewportHeight || listHeight.value
        const maxScrollTop = Math.max(0, contentHeight - visibleHeight)

        if (maxScrollTop > 0 && Math.abs(currentScrollTop - maxScrollTop) > CFG.observerMaxScrollDiff) {
          isAutoScrolling = true
          scrollTop.value = maxScrollTop

          if (scrollFinalizeTimer) clearTimeout(scrollFinalizeTimer)
          scrollFinalizeTimer = setTimeout(() => {
            isAutoScrolling = false
            currentScrollTop = maxScrollTop
            scrollTop.value = maxScrollTop
          }, CFG.scrollSettleDelayMs)
        }
      })
    })
  })

  observer.observe(el, {
    childList: true,
    subtree: false,
    attributes: false,
    characterData: false
  })
}

/** 可选功能 key 列表 */
const functionKeys = getKeyOptions()
/** 当前配置卡片列表 */
const list = ref([])

/**
 * 从当前偏移配置加载到页面列表。
 * @returns {void}
 */
function loadToList() {
  const offsets = loadOffsets()
  const arr = []
  for (const key in offsets) {
    const [base, chain] = offsets[key]
    arr.push({
      id: genId(),
      key,
      base: '0x' + Number(base).toString(16).toUpperCase(),
      chain: chain.map(n => makeChain('0x' + Number(n).toString(16).toUpperCase()))
    })
  }
  list.value = arr
}

// ================= 指针链更新检查 =================

/**
 * 检查默认配置是否更新，并在需要时弹窗询问用户。
 * @returns {void}
 */
function checkOffsetsUpdate() {
  const status = getUpdateStatus()

  if (!status.hasCache) return

  if (status.isFirstTime) {
    syncHashSilently()
    return
  }

  if (!status.hasUpdate) return

  uni.showModal({
    title: TEXT.offsetsUpdatedTitle,
    content: TEXT.offsetsUpdatedContent,
    confirmText: TEXT.offsetsUpdatedConfirm,
    cancelText: TEXT.offsetsUpdatedCancel,
    success: (res) => {
      if (res.confirm) {
        applyNewConfig()
        uni.showToast({ icon: 'success', title: TEXT.useNewConfig, duration: 1200 })
      } else {
        keepLocalConfig()
        uni.showToast({ icon: 'none', title: TEXT.keepLocalConfig, duration: 1200 })
      }
      onOffsetsChanged()
    }
  })
}

/**
 * 配置变更后的统一清理与重新加载。
 * @returns {void}
 */
function onOffsetsChanged() {
  clearOffsets()
  clearAllAddrCache()
  loadToList()
}

onMounted(async () => {
  checkOffsetsUpdate()
  loadToList()

  const query = uni.createSelectorQuery()
  query.select('.page').boundingClientRect(rect => {
    if (rect) listHeight.value = Math.max(CFG.listHeightMin, rect.height - CFG.listHeightOffset)
  }).exec()

  await nextTick()
  await new Promise(r => requestAnimationFrame(r))
  await new Promise(r => requestAnimationFrame(r))
  await new Promise(r => setTimeout(r, CFG.mountedMeasureDelayMs))

  measureContent()
  measureViewport()
  setupObserver()
})

onUnmounted(() => {
  if (observer) {
    observer.disconnect()
    observer = null
  }
  if (focusScrollTimer) {
    clearTimeout(focusScrollTimer)
    focusScrollTimer = null
  }
  if (scrollFinalizeTimer) {
    clearTimeout(scrollFinalizeTimer)
    scrollFinalizeTimer = null
  }
})

/**
 * 查找功能 key 在选项中的索引。
 * @param {string} key 功能 key。
 * @returns {number} 索引（未找到返回 0）。
 */
function getKeyIndex(key) {
  const i = functionKeys.findIndex(f => f.key === key)
  return i >= 0 ? i : 0
}


/**
 * 新增一张配置卡片。
 * @returns {Promise<void>} 无返回值。
 */
async function addRow() {
  list.value.push(makeCard())
}

/**
 * 删除指定卡片。
 * @param {number} idx 卡片索引。
 * @returns {void}
 */
function removeRow(idx) {
  list.value.splice(idx, 1)
}

/**
 * 切换卡片的功能 key。
 * @param {number} idx 卡片索引。
 * @param {Event} e 选择事件。
 * @returns {void}
 */
function onKeyChange(idx, e) {
  const raw = e.target && e.target.value !== undefined
    ? e.target.value
    : e.detail && e.detail.value
  const i = parseInt(raw, 10)
  if (isNaN(i) || !functionKeys[i]) return
  list.value[idx].key = functionKeys[i].key
}

/** 单张卡片最大偏移级数 */
const MAX_CHAIN = CFG.maxChain

/**
 * 给卡片新增一级偏移。
 * @param {number} idx 卡片索引。
 * @returns {Promise<void>} 无返回值。
 */
async function addChain(idx) {
  const item = list.value[idx]
  if (item.chain.length >= MAX_CHAIN) {
    uni.showToast({ title: `${TEXT.maxChainPrefix}${MAX_CHAIN}${TEXT.maxChainSuffix}`, icon: 'none' })
    return
  }

  item.chain.push(makeChain())
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, CFG.scrollAutoDelayMs))
  await scrollToIndex(idx)
}

/**
 * 按 chainId 删除偏移级。
 * @param {number} idx 卡片索引。
 * @param {number} chainId 偏移项 id。
 * @returns {Promise<void>} 无返回值。
 */
async function removeChain(idx, chainId) {
  const item = list.value[idx]
  if (!item) return
  const i = item.chain.findIndex(c => c.id === chainId)
  if (i === -1) return
  if (item.chain.length <= 1) return
  item.chain.splice(i, 1)
  await nextTick()
  await scrollToIndex(idx)
}

/**
 * 生成卡片预览文本。
 * @param {{base: string, chain: Array<{val: string}>}} item 卡片。
 * @returns {string} 预览文本。
 */
function formatPreview(item) {
  const chainStr = item.chain.map(c => c.val).join(', ')
  return `[${item.base}, [${chainStr}]]`
}

/**
 * 校验并保存当前配置到本地。
 * @returns {void}
 */
function onSave() {
  const seen = new Set()
  for (let i = 0; i < list.value.length; i++) {
    const item = list.value[i]
    if (!item.key) {
      uni.showToast({ title: `${TEXT.saveNoKeyPrefix}${i + 1}${TEXT.saveNoKeySuffix}`, icon: 'none' })
      return
    }
    if (seen.has(item.key)) {
      uni.showToast({ title: `${TEXT.saveDuplicatePrefix}${item.key}${TEXT.saveDuplicateSuffix}`, icon: 'none' })
      return
    }
    seen.add(item.key)
  }

  const offsets = {}
  for (const item of list.value) {
    const base = parseInt(item.base, 16)
    const chain = item.chain.map(c => parseInt(c.val, 16)).filter(n => !isNaN(n))
    if (isNaN(base)) {
      uni.showToast({ title: `${TEXT.saveInvalidBasePrefix}${item.base}${TEXT.saveInvalidBaseSuffix}`, icon: 'none' })
      return
    }
    offsets[item.key] = [base, chain]
  }

  if (saveOffsets(offsets)) {
    clearOffsets()
    clearAllAddrCache()
    uni.showToast({ title: TEXT.saveSuccess, icon: 'success' })
  } else {
    uni.showToast({ title: TEXT.saveFailed, icon: 'none' })
  }
}

/**
 * 恢复默认配置。
 * @returns {void}
 */
function onReset() {
  uni.showModal({
    title: TEXT.resetTitle,
    content: TEXT.resetContent,
    success: (res) => {
      if (res.confirm) {
        resetOffsets()
        clearOffsets()
        clearAllAddrCache()
        loadToList()
        uni.showToast({ title: TEXT.resetSuccess, icon: 'success' })
      }
    }
  })
}

/**
 * 复制当前配置的 JS 代码。
 * @returns {void}
 */
function onCopy() {
  const offsets = loadOffsets()
  const jsCode = exportAsJS(offsets)
  copyWithToast(jsCode, TEXT.copiedJs)
}

// ================= 导入指针链 =================

/**
 * 打开功能选择弹窗。
 * @returns {void}
 */
function openImport() {
  if (functionKeys.length === 0) {
    uni.showToast({ title: TEXT.noFunction, icon: 'none' })
    return
  }
  importTargetKey.value = functionKeys[0].key
  showFuncPicker.value = true
}

/**
 * 关闭功能选择弹窗。
 * @returns {void}
 */
function closeFuncPicker() {
  showFuncPicker.value = false
}

/**
 * 确认目标功能后选择文件。
 * @returns {void}
 */
function onFuncPicked() {
  if (!importTargetKey.value) return
  showFuncPicker.value = false
  choosePointerFile()
}

/**
 * 选择指针链文件（H5 使用 input，其它端使用 h5gg.pickScriptFile）。
 * @returns {void}
 */
function choosePointerFile() {
  // #ifdef H5
  if (typeof document !== 'undefined' && document.body) {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = CFG.fileAccept
    input.style.position = 'fixed'
    input.style.left = '-10000px'
    input.style.top = '0'
    input.style.width = '1px'
    input.style.height = '1px'
    input.style.opacity = '0'
    input.setAttribute('aria-hidden', 'true')
    document.body.appendChild(input)

    let cleaned = false
    /**
     * 清理临时 input。
     * @returns {void}
     */
    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      if (input.parentNode) input.parentNode.removeChild(input)
    }
    input.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0]
      cleanup()
      if (file) handlePickedFile(file)
    }, { once: true })
    input.click()
    return
  }

  uni.showToast({ title: TEXT.unsupportedFilePicker, icon: 'none' })
  // #endif

  // #ifndef H5
  if (typeof h5gg === 'undefined' || typeof h5gg.pickScriptFile !== 'function') {
    uni.showToast({ title: TEXT.unsupportedFilePicker, icon: 'none' })
    return
  }
  h5gg.pickScriptFile(function (filePath) {
    if (!filePath) return
    handlePickedFile(filePath)
  })
  // #endif
}

/**
 * 处理已选择的文件：读取 → 解析 → 验证 → 应用第一条可用链。
 * @param {File|string} input 文件对象或路径。
 * @returns {Promise<void>} 无返回值。
 */
async function handlePickedFile(input) {
  let lastUpdate = 0

  /**
   * 节流更新 loading 文案。
   * @param {string} text 文案。
   * @param {boolean} [force=false] 是否强制更新。
   * @returns {void}
   */
  function updateProgress(text, force = false) {
    const now = Date.now()
    if (!force && now - lastUpdate < CFG.progressThrottleMs) return
    lastUpdate = now
    uni.showLoading({ title: text, mask: true })
  }

  uni.showLoading({ title: TEXT.loadingPrepare, mask: true })

  try {
    let text = ''
    const fileObj = extractFile(input)

    if (fileObj) {
      console.log(LOG.pickedFile, LOG.readByStream)
      text = await readFileStream(
        fileObj,
        (read, total) => {
          const pct = total > 0
            ? Math.floor((read / total) * CFG.progressReadMaxPercent)
            : 0
          updateProgress(`${TEXT.loadingReadingPrefix}${pct}%`)
        },
        CFG.readChunkSize
      )
    } else if (typeof input === 'string') {
      console.log(LOG.pickedFile, LOG.readByPath)
      const { readFileByPath } = await import('@/common/core/fileReader.js')
      text = await readFileByPath(input, (read, total) => {
        const pct = total > 0
          ? Math.floor((read / total) * CFG.progressReadMaxPercent)
          : 0
        updateProgress(`${TEXT.loadingReadingPrefix} ${pct}%`)
      })
    } else {
      throw new Error('未知的文件输入类型')
    }

    console.log(LOG.pickedFile, LOG.readDone, text.length)

    updateProgress(TEXT.loadingIdentify, true)
    const headerInfo = checkHeader(text)
    console.log(LOG.pickedFile, LOG.headerInfo, headerInfo)

    updateProgress(TEXT.loadingParsing, true)
    const raw = parseText(text, 'Sky-iOS-Gold')
    console.log(LOG.pickedFile, LOG.parsedCount, raw.length)

    if (raw.length === 0) {
      uni.hideLoading()
      uni.showToast({
        title: TEXT.parseEmpty,
        icon: 'none',
        duration: TEXT.parseEmptyDuration
      })
      return
    }

    const allItems = raw.map(toChainPair)
    const items = allItems.slice(0, CFG.maxVerifyCount)
    console.log(
      LOG.pickedFile, LOG.verifyPickPrefix, items.length,
      `${LOG.verifyPickMiddle}`, allItems.length, `${LOG.verifyPickEnd}`
    )

    updateProgress(
      `${TEXT.loadingParsingDonePrefix}${allItems.length}${TEXT.loadingParsingDoneMiddle}${items.length}${TEXT.loadingParsingDoneSuffix}`,
      true
    )

    const verified = await filterStableChains(
      items,
      typeof h5gg !== 'undefined' ? h5gg : null,
      () => {
        if (typeof h5gg === 'undefined') return null
        const l = h5gg.getRangesList(0)
        return (l && l.length) ? { mainBase: l[0].start } : null
      },
      (done, total, currentItem, isStable) => {
        const pct = CFG.progressVerifyStartPercent +
          Math.floor((done / total) * CFG.progressVerifySpanPercent)
        const flag = isStable ? TEXT.verifyPassed : TEXT.verifyFailed
        updateProgress(`${TEXT.loadingVerifyPrefix}${flag} ${done}/${total} ${pct}%`)
      }
    )

    console.log(LOG.pickedFile, LOG.verifiedCount, verified.length)

    updateProgress(TEXT.loadingVerifyDonePrefix, true)
    await new Promise(r => setTimeout(r, CFG.verifyFinishDelayMs))
    uni.hideLoading()

    if (verified.length === 0) {
      uni.showToast({
        title: TEXT.noStableChains,
        icon: 'none',
        duration: TEXT.noStableChainsDuration
      })
      return
    }

    uni.showToast({
      title: `${TEXT.verifyFailedToastPrefix}${verified.length}${TEXT.verifyFailedToastMiddle}${items.length}${TEXT.verifyFailedToastSuffix}`,
      icon: 'success',
      duration: 1800
    })

    await applyChainToTarget(verified[0])
  } catch (e) {
    console.error(LOG.pickedFile, LOG.failed, e)
    uni.hideLoading()
    uni.showToast({
      title: TEXT.importFailedPrefix + (e.message || e),
      icon: 'none',
      duration: TEXT.importFailedDuration
    })
  }
}

/**
 * 将验证通过的指针链写入目标功能卡片。
 * @param {{baseHex: string, offsetHexes: Array<string>}} c 指针链。
 * @returns {Promise<void>} 无返回值。
 */
async function applyChainToTarget(c) {
  if (!c) return
  const key = importTargetKey.value
  if (!key) return

  let idx = list.value.findIndex(it => it.key === key)
  if (idx === -1) {
    list.value.push(makeCard(key))
    idx = list.value.length - 1
  }

  list.value[idx].base = c.baseHex
  list.value[idx].chain = c.offsetHexes.map(v => makeChain(v))

  highlightIndex.value = idx
  setTimeout(() => {
    highlightIndex.value = -1
  }, CFG.highlightImportMs)

  await scrollToIndex(idx)

  clearOffsets()
  clearAllAddrCache()

  uni.showToast({
    icon: 'none',
    title: TEXT.importApplied,
    duration: TEXT.importAppliedDuration
  })
}
</script>

<style scoped>
.page-wrapper {
	width: 100%;
	height: 100%;
	position: relative;
}

.page {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	min-height: 0;
	padding: 4px;
	background: transparent;
	font-size: 12px;
}

.toolbar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 6px 4px;
	background: rgba(255, 255, 255, 0.25);
	border-radius: 10px;
	margin-bottom: 6px;
}

.toolbar .title {
	color: #1e2a2e;
	font-weight: 600;
	font-size: 13px;
}

.toolbar .tools {
	display: flex;
	gap: 4px;
	flex-wrap: wrap;
}

.list {
	flex: 1;
	overflow-y: auto;
	scrollbar-width: none;
	min-height: 0;
	overflow-anchor: none;
}

.list::-webkit-scrollbar {
	display: none;
}

.card {
	background: rgba(255, 255, 255, 0.28);
	border: 1px solid rgba(255, 255, 255, 0.4);
	border-radius: 12px;
	padding: 8px;
	margin-bottom: 8px;
	transition: box-shadow 0.3s, border-color 0.3s, background 0.3s;
	transform: translateZ(0);
	-webkit-transform: translateZ(0);
	will-change: transform;
}

.card-active {
	background: rgba(52, 199, 89, 0.25);
	border-color: #34c759;
	box-shadow: 0 0 0 2px rgba(52, 199, 89, 0.5);
}

.card-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 4px;
}

.key-select {
	flex: 1;
	min-width: 140px;
	max-width: 100%;
	padding: 4px 22px 4px 8px;
	border: 1px solid rgba(255, 255, 255, 0.5);
	border-radius: 8px;
	font-size: 12px;
	font-weight: 500;
	color: #1e2a2e;
	background-color: rgba(255, 255, 255, 0.5);
	height: 26px;
	box-sizing: border-box;
	outline: none;
	-webkit-appearance: none;
	appearance: none;
	background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23444' d='M6 8L2 4h8z'/%3E%3C/svg%3E");
	background-repeat: no-repeat;
	background-position: right 6px center;
	text-overflow: ellipsis;
	white-space: nowrap;
	overflow: hidden;
}

.key-select:focus {
	border-color: #FFD966;
}

.row {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 6px;
	height: 30px;
}

.row-label {
	width: 70px;
	color: #1e2a2e;
	font-weight: 500;
	font-size: 12px;
	height: 100%;
	line-height: 20px;
	display: flex;
	align-items: center;
}

.row-input {
	flex: 1;
	padding-left: 4px;
	background: rgba(255, 255, 255, 0.7);
	border-radius: 6px;
	font-size: 11px;
	color: #333;
	height: 100%;
	min-height: 0;
	box-sizing: border-box;
	line-height: 20px;
}

.chain-block {
	margin-bottom: 6px;
}

.chain-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 4px;
}

.mini-btn.add-chain.is-disabled {
	background: #c7c7cc;
	color: #fff;
	opacity: 0.7;
}

.mini-btn.add-chain:disabled {
	background: #c7c7cc;
	color: #fff;
	opacity: 0.7;
}

.chain-list {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.chain-item {
	display: flex;
	align-items: center;
	gap: 6px;
	height: 30px;
}

.chain-input {
	flex: 1;
	background: rgba(255, 255, 255, 0.7);
	padding-left: 4px;
	border-radius: 6px;
	font-size: 11px;
	color: #1e2a2e;
	height: 100%;
	min-height: 0;
	box-sizing: border-box;
}

.chain-idx {
	width: 30px;
	height: 100%;
	color: #ff3b30;
	font-size: 11px;
	font-family: monospace;
	display: flex;
	align-items: center;
}

.preview {
	display: flex;
	align-items: center;
	gap: 6px;
	background: rgba(0, 0, 0, 0.06);
	border-radius: 6px;
	margin-top: 4px;
}

.preview-label {
	color: #1e2a2e;
	font-size: 11px;
}

.preview-code {
	color: #fff;
	font-family: monospace;
	font-size: 11px;
	word-break: break-all;
}

.empty {
	text-align: center;
	padding: 40px 0;
	color: #888;
	font-size: 12px;
}

.mini-btn {
	padding: 8px 16px;
	border: none;
	border-radius: 12px;
	font-size: 11px;
	cursor: pointer;
	line-height: 1;
}

.mini-btn::after {
	border: none;
}

.mini-btn.add {
	background: #34c759;
	color: #fff;
}

.mini-btn.del {
	background: #ff3b30;
	color: #fff;
	margin: 0 0 0 4px;
}

.mini-btn.paste {
	background: #007aff;
	color: #fff;
	margin: 0 0 0 4px;
}

.mini-btn.reset {
	background: #8e8e93;
	color: #fff;
}

.mini-btn.copy {
	background: #5856d6;
	color: #fff;
}

.mini-btn.import {
	background: #ff9500;
	color: #fff;
}

.mini-btn.dev {
	background: #ff2d55;
	color: #fff;
}

.mini-btn.add-chain {
	background: #007aff;
	color: #fff;
}

.mini-btn.del-chain {
	background: #ff3b30;
	color: #fff;
}

.footer {
	padding-top: 6px;
}

.save-btn {
	width: 100%;
	padding: 10px;
	background: #FFD966;
	border: none;
	border-radius: 12px;
	color: #4a3b1f;
	font-weight: 600;
	font-size: 14px;
}

.save-btn::after {
	border: none;
}

.save-btn:active {
	background: #FFE28A;
}

/* ===== 弹窗 ===== */
.modal-mask {
	position: fixed;
	left: 0;
	top: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.45);
	display: flex;
	align-items: center;
	/* ★ 居中，不是 flex-start */
	justify-content: center;
	z-index: 9999;
	padding: 40px 0;
	/* 上下留白 */
	box-sizing: border-box;
}

.modal-box {
	width: 92%;
	max-width: 600px;
	max-height: 90vh;
	/* ★ 关键：限制高度 */
	background: #f2f2f7;
	border-radius: 14px;
	display: flex;
	flex-direction: column;
	padding: 6px 4px;
	box-sizing: border-box;
	gap: 4px;
}

.modal-title {
	font-size: 14px;
	font-weight: 600;
	color: #1e2a2e;
	text-align: center;
	flex-shrink: 0;
}

/* ★ scroll-view 必须有确定高度才能内部滚动 */
.modal-list {
	flex: 1;
	min-height: 0;
	/* ★ 关键：允许 flex 子项收缩 */
	background: transparent;
}

/* ★ 网格容器 */
.modal-grid {
	display: flex;
	flex-wrap: wrap;
	/* ★ 横向换行 */
	gap: 4px;
	padding: 0;
}

/* ★ 3 列：33.33% - gap*2/3，gap=6 时减 4px 留余量 */
.modal-item {
	width: calc(33.33% - 4px);
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	justify-content: center;
	padding: 2px 4px;
	/* ★ 内边距缩小 */
	background: rgba(255, 255, 255, 0.9);
	border-radius: 8px;
	font-size: 12px;
	color: #1e2a2e;
	border: 1.5px solid transparent;
	transition: background 0.15s, border-color 0.15s;
	min-height: 18px;
	/* ★ 3 列空间小，高度略增 */
	overflow: hidden;
}

.modal-item:active {
	background: rgba(255, 217, 102, 0.4);
}

.modal-item.active {
	background: #FFD966;
	border-color: #d4a800;
	font-weight: 600;
}

/* ★ 3 列文字缩小，避免溢出 */
.modal-item-label {
	font-size: 11px;
	line-height: 1.25;
	word-break: break-all;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	/* ★ 最多 2 行，超出省略 */
	-webkit-box-orient: vertical;
	overflow: hidden;
	width: 100%;
}

.modal-item-code {
	color: #888;
	font-size: 9px;
	/* ★ 3 列 key 字号更小 */
	margin-top: 2px;
	word-break: break-all;
	width: 100%;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}


/* 底部按钮 */
.modal-footer {
	display: flex;
	gap: 8px;
	flex-shrink: 0;
	padding-top: 4px;
}

.modal-footer .mini-btn {
	flex: 1;
	/* ★ 两个按钮平分宽度 */
	text-align: center;
}

.paste-box {
	width: 88%;
	max-width: 600px;
	padding: 6px;
	gap: 10px;
}

.paste-hint {
	display: flex;
	flex-direction: column;
	gap: 2px;
	padding: 6px 8px;
	background: rgba(0, 0, 0, 0.05);
	border-radius: 8px;
	font-size: 10px;
	color: #555;
}

.paste-hint-code {
	font-family: monospace;
	color: #007aff;
	word-break: break-all;
}

.paste-textarea {
	width: 100%;
	min-height: 80px;
	max-height: 160px;
	padding: 8px;
	box-sizing: border-box;
	background: rgba(255, 255, 255, 0.8);
	border: 1px solid rgba(0, 0, 0, 0.1);
	border-radius: 8px;
	font-size: 12px;
	font-family: monospace;
	color: #1e2a2e;
}

.paste-footer {
	display: flex;
	justify-content: flex-end;
	gap: 4px;
}
</style>