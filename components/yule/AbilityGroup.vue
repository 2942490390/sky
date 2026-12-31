<template>
	<view id="subGroupView">
		<!-- 神龛解锁 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-place-of-worship"></text>
				<text>神龛解锁</text>
			</view>
			<button class="sky-btn" @click="onShrine">执行</button>
		</view>

		<!-- 全动作发包 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-person-dots-from-line"></text>
				<text>全动作发包</text>
			</view>
			<button class="sky-btn" @click="onAllActions">执行</button>
		</view>

		<!-- 停止发包 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-circle-stop"></text>
				<text>停止发包任务</text>
			</view>
			<button class="sky-btn" @click="onStopBatch">停止</button>
		</view>
		<!-- 无限烟花 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-wand-magic-sparkles"></text>
				<text>无限烟花</text>
			</view>
			<switch :checked="swState.wxyh" color="#FFD966" style="transform: scale(0.75)" @change="wxyh" />
		</view>

		<!-- 燃烧弹 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-fire"></text>
				<text>燃烧弹</text>
			</view>
			<switch :checked="swState.ignite" color="#FFD966" style="transform: scale(0.75)" @change="onIgnite" />
		</view>

		<!-- 无视冥龙 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-dragon"></text>
				<text>无视冥龙</text>
			</view>
			<switch :checked="swState.krill" color="#FFD966" style="transform: scale(0.75)" @change="onKrill" />
		</view>
	</view>
</template>

<script setup>
/**
 * @file 娱乐页 · 能力分组组件。
 * @description 提供神龛解锁、全动作发包、停止发包、无限烟花、燃烧弹与无视冥龙入口。
 */

import { onUnmounted, reactive } from 'vue'
import {
  fireworkV2,
  igniteLoop,
  ignoreKrillLoop,
  stopIgniteLoop,
  stopIgnoreKrillLoop
} from '@/common/memory/entertainment.js'
import { startAllActions, startShrineUnlock, stopPacketBatch } from '@/common/memory/packetSender.js'
import { YULE_CONFIG } from '@/config/yule.config.js'

/** 开关状态 */
const swState = reactive({ wxyh: false, ignite: false, krill: false })

/**
 * 无限烟花开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function wxyh(e) {
  swState.wxyh = e.detail.value
  fireworkV2(e.detail.value)
}

/**
 * 燃烧弹开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onIgnite(e) {
  swState.ignite = e.detail.value
  igniteLoop(e.detail.value)
}

/**
 * 无视冥龙开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onKrill(e) {
  swState.krill = e.detail.value
  ignoreKrillLoop(e.detail.value)
}

/**
 * 启动神龛解锁任务。
 * @returns {void}
 */
function onShrine() {
  const res = startShrineUnlock()
  uni.showToast({
    icon: 'none',
    title: res ? '神龛任务已启动' : '神龛任务启动失败',
    duration: YULE_CONFIG.toastShortDuration
  })
}

/**
 * 启动全动作发包任务。
 * @returns {void}
 */
function onAllActions() {
  const res = startAllActions()
  uni.showToast({
    icon: 'none',
    title: res ? '全动作任务已启动' : '全动作任务启动失败',
    duration: YULE_CONFIG.toastShortDuration
  })
}

/**
 * 停止发包任务。
 * @returns {void}
 */
function onStopBatch() {
  stopPacketBatch()
}

onUnmounted(() => {
  stopIgniteLoop()
  stopIgnoreKrillLoop()
  stopPacketBatch()
})
</script>

<style scoped>
@import './base.css';
</style>