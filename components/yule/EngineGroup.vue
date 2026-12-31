<template>
	<view id="subGroupView">
		<!-- 场景亮度 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-person-running"></text>
				<text>场景亮度</text>
			</view>
			<view class="slider-wrap">
				<slider class="speed-slider" :value="brightnessValue" @changing="onBrightnessChanging"
					@change="onBrightnessChange" :min="brightnessCfg.min" :max="brightnessCfg.max"
					:step="brightnessCfg.step" activeColor="#FFD966"
					backgroundColor="rgba(0,0,0,0.15)" block-color="#FFF9E8" block-size="18" />
				<text class="speed-label">{{ brightnessValue.toFixed(2) }}</text>
			</view>
		</view>

		<!-- 设置高度 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-feather"></text>
				<text>设置高度</text>
			</view>
			<button class="sky-btn" @click="inputGoldF32">执行</button>
		</view>

		<!-- 去风墙 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-wind"></text>
				<text>去风墙</text>
			</view>
			<switch :checked="swState.wall" color="#FFD966" style="transform: scale(0.75)" @change="onWall" />
		</view>

		<!-- 跳过动画 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-forward"></text>
				<text>跳过动画</text>
			</view>
			<switch :checked="swState.skipAnim" color="#FFD966" style="transform: scale(0.75)" @change="onSkipAnim" />
		</view>

		<!-- 全局离线 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-power-off"></text>
				<text>全局离线</text>
			</view>
			<switch :checked="swState.offline" color="#FFD966" style="transform: scale(0.75)" @change="onOffline" />
		</view>
	</view>
</template>

<script setup>
/**
 * @file 娱乐页 · 引擎分组组件。
 * @description 提供场景亮度、设置高度、去风墙、跳过动画与全局离线入口。
 */

import { onUnmounted, reactive, ref } from 'vue'
import { setGoldF32 } from '@/common/core/h5gg.js'
import {
  clearSceneBrightnessAddr,
  setSceneBrightness,
  stopSceneBrightnessLoop
} from '@/common/memory/scene.js'
import {
  globalOffline,
  setSkipAnim,
  stopGlobalOffline,
  stopWallLoop,
  wallLoop
} from '@/common/memory/entertainment.js'
import { usePrompt } from '@/utils/usePrompt.js'
import { YULE_CONFIG, YULE_TEXT } from '@/config/yule.config.js'

/** 开关状态 */
const swState = reactive({ wall: false, skipAnim: false, offline: false })
/** 当前亮度值 */
const brightnessValue = ref(YULE_CONFIG.brightness.default)
/** 模板可访问的亮度滑块配置 */
const brightnessCfg = YULE_CONFIG.brightness

/**
 * 亮度滑块拖动中。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
function onBrightnessChanging(e) {
  brightnessValue.value = e.detail.value
}

/**
 * 亮度滑块提交后写入场景亮度。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {Promise<void>} 无返回值。
 */
async function onBrightnessChange(e) {
  brightnessValue.value = e.detail.value
  await setSceneBrightness(brightnessValue.value)
}

/**
 * 弹出输入框设置人物高度。
 * @returns {Promise<void>} 无返回值。
 */
async function inputGoldF32() {
  const input = await usePrompt({
    title: YULE_CONFIG.promptTitleHeight,
    defaultValue: ''
  })
  if (input === null || input === '') return
  const raw = String(input).trim()
  if (raw === '') return

  const v = Number(raw)
  if (!Number.isFinite(v)) {
    uni.showToast({ icon: 'none', title: YULE_TEXT.invalidNumber })
    return
  }
  await setGoldF32(v)
}

/**
 * 去风墙开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onWall(e) {
  swState.wall = e.detail.value
  wallLoop(e.detail.value)
}

/**
 * 跳过动画开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onSkipAnim(e) {
  swState.skipAnim = e.detail.value
  setSkipAnim(e.detail.value)
}

/**
 * 全局离线开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onOffline(e) {
  swState.offline = e.detail.value
  globalOffline(e.detail.value)
}

onUnmounted(() => {
  stopSceneBrightnessLoop()
  clearSceneBrightnessAddr()
  stopWallLoop()
  stopGlobalOffline()
})
</script>

<style scoped>
@import './base.css';
</style>