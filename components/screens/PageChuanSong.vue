<template>
	<view class="page teleport-panel">
		<!-- ==================== 一级：传送环 ==================== -->

		<view v-if="!activeMap" class="teleport-ring">
			<!-- 波纹 -->
			<view class="ring-waves"><span></span><span></span><span></span></view>

			<!-- 四角装饰 -->
			<view class="corner corner-tl">
				<text class="fa-solid fa-feather"></text>
				<text>{{ MAP_COUNT }} {{ cfg.cornerTexts.maps }}</text>
			</view>
			<view class="corner corner-tr">
				<text class="fa-solid fa-location-dot"></text>
				<text>{{ WARP_POINT_COUNT }} {{ cfg.cornerTexts.points }}</text>
			</view>
			<view class="corner corner-bl">
				<text class="fa-solid fa-wind"></text>
				<text>{{ cfg.cornerTexts.mode }}</text>
			</view>
			<view class="corner corner-br">
				<text class="fa-solid fa-star"></text>
				<text>{{ cfg.cornerTexts.brand }}</text>
			</view>

			<!-- 旋转轨道 -->
			<view class="ring-track"></view>

			<!-- 中心：遇境 -->
			<button class="ring-core" :style="ringCoreStyle" @click="openSub(cfg.centerKey)">
				<text class="fa-solid fa-house"></text>
				<text>{{ cfg.cornerTexts.center }}</text>
			</button>

			<!-- 环绕节点 -->
			<button v-for="node in ringNodes" :key="node.key" class="ring-node" :style="node.style"
				@click="openSub(node.key)">
				<text :class="node.icon"></text>
				<text>{{ node.name }}</text>
			</button>
		</view>

		<!-- ==================== 二级：地点列表 ==================== -->
		<view v-if="activeMap" class="teleport-sub show">
			<view class="sub-header">
				<button class="sub-back" @click="closeSub">
					<text class="fa-solid fa-arrow-left"></text>
				</button>
				<text class="sub-title">{{ currentMapName }}</text>
			</view>

			<input v-model="subSearch" type="text" class="sub-search" placeholder="搜索地点..." />

			<!-- 传送状态条（保留原逻辑） -->
			<view v-if="warpStatus.text" class="warp-status" :class="warpStatus.type">
				<text>{{ warpStatus.text }}</text>
			</view>

			<view class="sub-list">
				<button v-for="(spot, idx) in filteredSpots" :key="idx" class="sub-btn"
					:disabled="isWarping(spot) || !spot.anyDoorCode" @click="warp(spot)">
					<text class="fa-solid fa-location-dot"></text>
					<text class="name">{{ spot.name }}</text>
					<text class="tp-chip" :class="{ done: isWarping(spot), disabled: !spot.anyDoorCode }">
						{{ isWarping(spot) ? '…' : (spot.anyDoorCode ? '传送' : '不支持') }}
					</text>
				</button>
			</view>

			<view v-if="filteredSpots.length === 0" class="sub-empty show">
				没有匹配的地点
			</view>
		</view>
	</view>
</template>

<script setup>
/**
 * @file 传送页组件（PageChuanSong）。
 * @description
 * 一级界面展示地图传送环，二级界面展示地点列表与任意门传送状态。
 * 地图数据来自 `config/warpSpots.config.js`，页面参数来自 `config/teleport.config.js`。
 */

import { ref, reactive, computed, nextTick } from 'vue'
import {
  initAnyDoor,
  goMapAnyDoor,
  readCurrentAnyDoorCode
} from '@/common/memory/warp.js'
import { subMapData } from '@/config/warpSpots.config.js'
import { RING_NODES_META, TELEPORT_CONFIG as CFG, TELEPORT_TEXT as TEXT } from '@/config/teleport.config.js'

/** 模板可访问的传送到配置 */
const cfg = CFG

/** 地图张数（以 subMapData 的 key 为准，含中心遇境） */
const MAP_COUNT = computed(() => Object.keys(subMapData).length)

/** 可传送地点总数（只统计 anyDoorCode 非空的地点） */
const WARP_POINT_COUNT = computed(() => {
  let n = 0
  for (const key in subMapData) {
    const spots = subMapData[key]?.spots
    if (!Array.isArray(spots)) continue
    for (const s of spots) {
      if (s && s.anyDoorCode) n++
    }
  }
  return n
})

/** 当前打开的地图分组 key */
const activeMap = ref(null)
/** 二级列表搜索关键字 */
const subSearch = ref('')
/** 正在传送的地点 key */
const warpingKey = ref('')
/** 任意门是否已初始化 */
const anyDoorReady = ref(false)
/** 传送状态条 */
const warpStatus = reactive({ text: '', type: '' })

/** 环形中心按钮样式占位 */
const ringCoreStyle = {}

/** 环绕节点列表（按角度计算位移） */
const ringNodes = computed(() => {
  return RING_NODES_META.map(node => {
    const rad = (node.angle - 90) * Math.PI / 180
    const x = Math.cos(rad) * CFG.ringRadius
    const y = Math.sin(rad) * CFG.ringRadius
    return {
      ...node,
      style: {
        transform: `translate(${x}px, ${y}px)`,
        '--tx': `${x}px`,
        '--ty': `${y}px`
      }
    }
  })
})

/** 当前地图显示名 */
const currentMapName = computed(() => {
  if (!activeMap.value) return ''
  const data = subMapData[activeMap.value]
  return data ? data.name : activeMap.value
})

/** 当前地图地点列表 */
const currentSpots = computed(() => {
  if (!activeMap.value) return []
  const data = subMapData[activeMap.value]
  return data && Array.isArray(data.spots) ? data.spots : []
})

/** 搜索过滤后的地点列表 */
const filteredSpots = computed(() => {
  const kw = subSearch.value.trim().toLowerCase()
  if (!kw) return currentSpots.value
  return currentSpots.value.filter(s =>
    String(s.name || '').toLowerCase().includes(kw)
  )
})

/**
 * 打开地图分组（进入二级列表）并预初始化任意门。
 * @param {string} mapKey 地图分组 key。
 * @returns {Promise<void>} 无返回值。
 */
async function openSub(mapKey) {
  if (!subMapData[mapKey]) {
    uni.showToast({ icon: 'none', title: TEXT.noSpotsToast })
    return
  }
  activeMap.value = mapKey
  subSearch.value = ''
  warpStatus.text = ''
  await nextTick()
  setTimeout(() => {
    ensureAnyDoor()
  }, CFG.initAnyDoorDelayMs)
}

/**
 * 返回一级传送环。
 * @returns {void}
 */
function closeSub() {
  activeMap.value = null
  subSearch.value = ''
  warpStatus.text = ''
}

/**
 * 确保任意门已初始化。
 * @returns {Promise<boolean>} 是否可用。
 */
async function ensureAnyDoor() {
  if (anyDoorReady.value) return true
  try {
    anyDoorReady.value = await initAnyDoor()
  } catch (e) {
    anyDoorReady.value = false
  }
  if (!anyDoorReady.value) {
    setStatus(TEXT.anyDoorInitFail, 'fail')
  }
  return anyDoorReady.value
}

/**
 * 生成地点唯一 key。
 * @param {{anyDoorCode: string|null, name: string}} spot 地点。
 * @returns {string} 唯一 key。
 */
function spotKey(spot) {
  return spot.anyDoorCode || spot.name
}

/**
 * 判断地点是否正在传送。
 * @param {Object} spot 地点。
 * @returns {boolean} 是否传送中。
 */
function isWarping(spot) {
  return warpingKey.value === spotKey(spot)
}

/**
 * 更新状态条。
 * @param {string} text 文案。
 * @param {string} [type='info'] 类型：info / ok / fail。
 * @returns {void}
 */
function setStatus(text, type = 'info') {
  warpStatus.text = text
  warpStatus.type = type
}

/**
 * 通过任意门传送到指定地点。
 * @param {{name: string, anyDoorCode: string|null}} spot 目标地点。
 * @returns {Promise<void>} 无返回值。
 */
async function warp(spot) {
  if (!spot) return
  if (warpingKey.value) return

  if (!spot.anyDoorCode) {
    setStatus(TEXT.noAnyDoorSpot + spot.name, 'fail')
    return
  }

  warpingKey.value = spotKey(spot)

  try {
    if (!await ensureAnyDoor()) {
      setStatus(TEXT.anyDoorUnavailable, 'fail')
      uni.showToast({ icon: 'none', title: TEXT.anyDoorNeedInit })
      return
    }

    setStatus(`${TEXT.warpingTo}${spot.name}${TEXT.warpingSuffix}`, 'info')
    const r = await goMapAnyDoor(spot.anyDoorCode)
    if (!r.success) {
      setStatus(TEXT.writeFailed + r.reason, 'fail')
      uni.showToast({ icon: 'none', title: TEXT.warpFailToast })
      return
    }

    if (r.writtenCode !== spot.anyDoorCode) {
      setStatus(`${TEXT.writeMismatch}${r.writtenCode}${TEXT.writeMismatchMid}`, 'info')
    } else {
      setStatus(`${TEXT.writeOkPrefix}${spot.anyDoorCode}${TEXT.writeOkSuffix}`, 'info')
    }

    const verified = await waitAnyDoorVerify(spot.anyDoorCode, CFG.verifyTimeoutMs)
    if (verified) {
      setStatus(`${TEXT.verifyOkPrefix}${spot.name}`, 'ok')
    } else {
      setStatus(TEXT.verifyFail, 'fail')
      uni.showToast({ icon: 'none', title: TEXT.warpNotEffectiveToast })
    }
  } catch (e) {
    console.error('[warp] 异常:', e)
    setStatus(`${TEXT.warpErrorPrefix}${e.message}`, 'fail')
    uni.showToast({ icon: 'none', title: TEXT.warpErrorToast })
  } finally {
    warpingKey.value = ''
  }
}

/**
 * 轮询验证任意门读回值是否到达目标关卡。
 * @param {string} targetCode 目标关卡代码。
 * @param {number} [timeoutMs=6000] 超时时间。
 * @returns {Promise<boolean>} 是否验证通过。
 */
async function waitAnyDoorVerify(targetCode, timeoutMs = CFG.verifyTimeoutMs) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    await new Promise(r => setTimeout(r, CFG.verifyPollMs))
    const cur = readCurrentAnyDoorCode()
    if (cur === targetCode) return true
    if (cur && CFG.verifyCodePattern.test(cur) && cur !== targetCode) {
      console.warn('[任意门] 切到了非目标关卡:', cur, '目标:', targetCode)
      return false
    }
  }
  return false
}

</script>

<style scoped>
/* ===== 父容器：给 teleport-sub 提供定位上下文 ===== */
.teleport-panel {
	position: relative;
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
}

/* ===== 面板标题 ===== */
.panel-title {
	font-size: 13px;
	font-weight: 700;
	text-transform: uppercase;
	color: #1e2a2e;
	margin-bottom: 2px;
	display: flex;
	align-items: center;
	gap: 8px;
	width: 100%;
	flex-shrink: 0;
}

.panel-title::after {
	content: '';
	flex: 1;
	height: 1px;
	background: #fff;
	border-radius: 1px;
}

/* ===== 传送环容器 ===== */
.teleport-ring {
	flex: 1;
	position: relative;
}

/* ===== 波纹 ===== */
.ring-waves {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 240px;
	height: 240px;
	pointer-events: none;
	z-index: 0;
}

.ring-waves span {
	position: absolute;
	top: 50%;
	left: 50%;
	width: 100%;
	height: 100%;
	margin-left: -50%;
	margin-top: -50%;
	border-radius: 50%;
	border: 1.5px solid #dde4ee;
	opacity: 0;
	animation: wave-expand 4s ease-out infinite;
}

.ring-waves span:nth-child(1) {
	animation-delay: 0s;
}

.ring-waves span:nth-child(2) {
	animation-delay: 1.3s;
}

.ring-waves span:nth-child(3) {
	animation-delay: 2.6s;
}

@keyframes wave-expand {
	0% {
		transform: scale(.6);
		opacity: 0;
	}

	30% {
		opacity: .35;
	}

	100% {
		transform: scale(1.6);
		opacity: 0;
	}
}

/* ===== 四角装饰 ===== */
.corner {
	position: absolute;
	display: flex;
	align-items: center;
	gap: 4px;
	font-size: 12px;
	font-weight: 600;
	color: #cbd5e1;
	pointer-events: none;
	z-index: 1;
}

.corner text {
	font-size: 12px;
	color: #fff;
}

.corner-tl {
	top: 4px;
	left: 4px;
}

.corner-tr {
	top: 4px;
	right: 4px;
	flex-direction: row-reverse;
}

.corner-bl {
	bottom: 4px;
	left: 4px;
}

.corner-br {
	bottom: 4px;
	right: 4px;
	flex-direction: row-reverse;
}

/* ===== 旋转轨道 ===== */
.ring-track {
	position: absolute;
	width: 218px;
	height: 218px;
	border-radius: 50%;
	border: 1.5px dashed #dde4ee;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	animation: ring-rotate 40s linear infinite;
	z-index: 1;
}

@keyframes ring-rotate {
	to {
		transform: translate(-50%, -50%) rotate(360deg);
	}
}

/* ===== 中心按钮（遇境） ===== */
.ring-core {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 64px;
	height: 64px;
	border-radius: 50%;
	background: linear-gradient(145deg, #eaf2fd, #d4e2f5);
	border: 1.5px solid #8aa8cc;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 1px;
	cursor: pointer;
	box-shadow: 0 5px 16px -5px rgba(74, 111, 165, .45),
		inset 0 1px 2px rgba(255, 255, 255, .9);
	z-index: 4;
	transition: all .2s cubic-bezier(.34, 1.56, .64, 1);
	line-height: 1;
	padding: 0;
}

.ring-core text:first-child {
	font-size: 20px;
	color: #4a6fa5;
}

.ring-core text:last-child {
	font-size: 9px;
	font-weight: 700;
	color: #2d4a75;
}

.ring-core:hover {
	background: linear-gradient(145deg, #dce9f8, #c2d6ee);
	transform: translate(-50%, -50%) scale(1.1);
}

.ring-core:active {
	transform: translate(-50%, -50%) scale(.95);
}

/* ===== 环绕节点 ===== */
.ring-node {
	position: absolute;
	top: 50%;
	left: 50%;
	width: 50px;
	height: 50px;
	margin-left: -25px;
	margin-top: -25px;
	border-radius: 50%;
	border: 1px solid #dbe3ef;
	background: #fff;
	color: #475569;
	font-size: 9px;
	font-weight: 600;
	cursor: pointer;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 1px;
	transition: all .2s cubic-bezier(.34, 1.56, .64, 1);
	box-shadow: 0 3px 8px -3px rgba(30, 41, 59, .12);
	z-index: 2;
	line-height: 1;
	padding: 0;
}

.ring-node text:first-child {
	font-size: 14px;
	color: #94a3b8;
}

.ring-node text:last-child {
	font-size: 9px;
}

.ring-node:hover {
	background: #eaf1fb;
	border-color: #8aa8cc;
	color: #2d4a75;
	box-shadow: 0 6px 16px -6px rgba(74, 111, 165, .4);
	z-index: 10;
}

.ring-node:hover text:first-child {
	color: #4a6fa5;
}

.ring-node:active {
	background: #d8e5f5;
}

/* 关键：hover / active 时保留 translate，叠加 scale */
.ring-node:hover {
	transform: translate(var(--tx), var(--ty)) scale(1.18) !important;
}

.ring-node:active {
	transform: translate(var(--tx), var(--ty)) scale(.95) !important;
}

/* ===== 二级子页面 ===== */
.teleport-sub {
	display: none;
	flex-direction: column;
	width: 100%;
	height: 100%;
	position: absolute;
	inset: 0;
	padding: 16px 14px;
	background: transparent;
	border-radius: 8px;
	z-index: 100;
	overflow: hidden;
}

.teleport-sub.show {
	display: flex;
	animation: slideIn .22s ease;
}

@keyframes slideIn {
	from {
		opacity: 0;
		transform: translateX(10px);
	}

	to {
		opacity: 1;
		transform: translateX(0);
	}
}

/* ===== 二级头部 ===== */
.sub-header {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-shrink: 0;
}

.sub-back {
	width: 24px;
	height: 24px;
	border-radius: 8px;
	border: 1px solid #e8edf4;
	background: #fff;
	color: #64748b;
	font-size: 11px;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	transition: all .15s;
	flex-shrink: 0;
	padding: 0;
}

.sub-back:hover {
	background: #eaf1fb;
	color: #2d4a75;
	border-color: #b8c9e0;
}

.sub-back:active {
	transform: scale(.9);
}

.sub-title {
	font-size: 11px;
	font-weight: 700;
	color: #475569;
	flex: 1;
	text-align: left;
}

/* ===== 搜索框 ===== */
.sub-search {
	flex-shrink: 0;
	width: 100%;
	height: 26px;
	padding: 0 10px;
	border: 1px solid #e8edf4;
	border-radius: 8px;
	background: #f8fafd;
	color: #475569;
	font-size: 11px;
	outline: none;
	margin: 3px 0;
	transition: border-color .15s;
	font-family: inherit;
	box-sizing: border-box;
}

.sub-search:focus {
	border-color: #8aa8cc;
	background: #fff;
}

.sub-search::placeholder {
	color: #cbd5e1;
}

/* ===== 地点列表 ===== */
.sub-list {
	flex: 1;
	min-height: 0;
	overflow-y: auto;
	overflow-x: hidden;
	display: flex;
	flex-direction: column;
	gap: 3px;
	scrollbar-width: none;
	-ms-overflow-style: none;
	padding-right: 2px;
}

.sub-list::-webkit-scrollbar {
	width: 0;
	height: 0;
}

/* ===== 地点按钮 ===== */
.sub-btn {
	flex-shrink: 0;
	width: 100%;
	height: 32px;
	padding: 1.5px;
	border: 1px solid rgba(255, 255, 255, 0.4);
	border-radius: 16px;
	background: rgba(255, 255, 255, 0.25);
	color: #334155;
	font-size: 11px;
	font-weight: 500;
	display: flex;
	align-items: center;
	gap: 6px;
	cursor: pointer;
	transition: all .15s;
	white-space: nowrap;
	overflow: hidden;
	line-height: 1;
	text-align: left;
}

.sub-btn text:first-child {
	font-size: 11px;
	color: #64748b;
	flex-shrink: 0;
	transition: color .15s;
}

.sub-btn .name {
	flex: 1;
	text-align: left;
	overflow: hidden;
	text-overflow: ellipsis;
}

.sub-btn:hover {
	background: #f4f7fc;
	border-color: #d5deea;
}

.sub-btn:hover text:first-child {
	color: #334155;
}

.sub-btn:active {
	transform: scale(.98);
	background: #e8eef6;
}

.sub-btn[disabled] {
	opacity: .55;
	cursor: not-allowed;
}

/* ===== 传送胶囊 ===== */
.tp-chip {
	flex-shrink: 0;
	margin-left: auto;
	height: 24px;
	padding: 0 10px;
	border-radius: 48px;
	background: #eaf1fb;
	color: #4a6fa5;
	font-size: 9px;
	font-weight: 600;
	line-height: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	transition: all .15s;
}

.tp-chip.done {
	background: #c2d6ee;
	border-color: #6b8cbd;
	color: #2d4a75;
}

.tp-chip.disabled {
	background: #f3f3f3;
	border-color: #ddd;
	color: #aaa;
}

/* ===== 空态 ===== */
.sub-empty {
	font-size: 10px;
	color: #cbd5e1;
	text-align: center;
	padding: 16px 0;
	font-style: italic;
	display: none;
}

.sub-empty.show {
	display: block;
}

/* ===== 状态条 ===== */
.warp-status {
	margin: 0px 0 3px 0;
	padding: 8px 12px;
	border-radius: 6px;
	font-size: 12px;
	flex-shrink: 0;
}

.warp-status.info {
	background: #eef3ff;
	color: #3355cc;
}

.warp-status.ok {
	background: #e8f8ee;
	color: #1a8a44;
}

.warp-status.fail {
	background: #fdecec;
	color: #cc3333;
}
</style>