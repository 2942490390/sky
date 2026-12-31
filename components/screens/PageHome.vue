<template>
	<view class="page">
		<!-- ★ 轮播容器 -->
		<view class="carousel">
			<image class="carousel-img" src="/static/1.png" mode="aspectFit" />
			<image class="carousel-img" src="/static/2.png" mode="aspectFit" />
			<image class="carousel-img" src="/static/3.png" mode="aspectFit" />
			<image class="carousel-img" src="/static/4.png" mode="aspectFit" />
			<image class="carousel-img" src="/static/5.png" mode="aspectFit" />
		</view>

		<view class="set-row">
			<!-- 任务进度 -->
			<view class="set-card">
				<text class="fa-solid fa-chart-line"></text>
				<text>任务进度</text>
				<slider class="progress-slider" :value="progressPercent" :disabled="true" min="0"
					:max="homeCfg.progressMax" :active-color="homeCfg.activeColor" block-size="0" />
				<text class="progress-text">{{ progressText }}</text>
			</view>
			<!-- 面板缩放 -->
			<view class="set-card">
				<text class="fa-solid fa-expand"></text>
				<text>面板缩放</text>
				<slider class="scale-slider" :value="scaleSliderValue" :min="homeCfg.scaleSliderMin"
					:max="homeCfg.scaleSliderMax" :active-color="homeCfg.activeColor"
					:block-size="homeCfg.scaleSliderBlockSize" @changing="onScaleChange" @change="onScaleChange" />
				<text class="scale-num">{{ scaleSliderValue }}%</text>
			</view>
		</view>
	</view>
</template>

<script setup>
/**
 * @file 主页组件（PageHome）。
 * @description 展示轮播图、任务进度与面板缩放滑块。展示参数来自 `config/navigation.config.js`。
 */

import { computed } from 'vue'
import { HOME_CONFIG } from '@/config/navigation.config.js'

/** 模板可访问的主页配置 */
const homeCfg = HOME_CONFIG

/**
 * 组件 props。
 * @typedef {Object} HomeProps
 * @property {number} progressTotal 任务总点数。
 * @property {number} progressCurrent 已完成点数。
 * @property {string} currentMapName 当前地图名。
 * @property {number} scaleSliderValue 缩放滑块显示值。
 */
const props = defineProps({
  progressTotal: {
    type: Number,
    default: 0
  },
  progressCurrent: {
    type: Number,
    default: 0
  },
  currentMapName: {
    type: String,
    default: ''
  },
  scaleSliderValue: {
    type: Number,
    default: HOME_CONFIG.scaleSliderDefault
  }
})

const emit = defineEmits(['update-scale'])

/** 任务进度百分比（0~100） */
const progressPercent = computed(() => {
  if (props.progressTotal === 0) return 0
  return Math.min(
    HOME_CONFIG.progressMax,
    Math.floor((props.progressCurrent / props.progressTotal) * HOME_CONFIG.progressMax)
  )
})

/** 进度说明文本 */
const progressText = computed(() => {
  if (props.progressTotal === 0) return HOME_CONFIG.waitingText
  const left = props.progressTotal - props.progressCurrent
  return `${props.currentMapName} ${left}${HOME_CONFIG.remainingSuffix}`
})

/**
 * 缩放滑块变化时向父组件同步。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
const onScaleChange = (e) => {
  emit('update-scale', e.detail.value)
}
</script>

<style scoped>
/* ================== 轮播容器 ================== */
.carousel {
	position: relative;
	width: 100%;
	height: 50%;
	min-height: 120px;
	overflow: hidden;
	isolation: isolate;
}

/* 每张图绝对定位叠在一起 */
.carousel-img {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	opacity: 0;
	animation: carouselFade 30s infinite;
}

/* 5 张图错开 6 秒 */
.carousel-img:nth-child(1) {
	animation-delay: 0s;
}

.carousel-img:nth-child(2) {
	animation-delay: 6s;
}

.carousel-img:nth-child(3) {
	animation-delay: 12s;
}

.carousel-img:nth-child(4) {
	animation-delay: 18s;
}

.carousel-img:nth-child(5) {
	animation-delay: 24s;
}

/* 0~20% 显示（6 秒），其余透明 */
@keyframes carouselFade {
	0% {
		opacity: 0;
	}

	2% {
		opacity: 1;
	}

	20% {
		opacity: 1;
	}

	22% {
		opacity: 0;
	}

	100% {
		opacity: 0;
	}
}

/* ================== 下方设置卡片 ================== */
.set-row {
	width: 100%;
	height: calc(50% - 12px);
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.set-card {
	flex: 1;
	background: rgba(255, 255, 255, 0.2);
	backdrop-filter: blur(8px);
	border-radius: 14px;
	border: 1px solid rgba(255, 255, 255, 0.3);
	display: flex;
	align-items: center;
	padding: 0 14px;
	gap: 10px;
	color: white;
	font-size: 13px;
	transition: 0.2s;
}

.set-card text:first-child {
	font-size: 16px;
	width: 24px;
}

.set-card text:nth-child(2) {
	width: 70px;
	font-weight: 500;
}

.progress-slider,
.scale-slider {
	flex: 1;
}

.progress-text {
	font-size: 12px;
	min-width: 70px;
}

.scale-num {
	font-size: 12px;
}
</style>