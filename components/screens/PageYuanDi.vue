<template>
	<view class="page">
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-calendar-check"></text>
				<text>每日任务</text>
			</view>
			<button class="sky-btn" @click="mrrw()" @touchstart="preventTouch">执行</button>
		</view>
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-map"></text>
				<text>切图跑图</text>
			</view>
			<button class="sky-btn" :class="{ 'sky-btn-stop': autoRunning }" @click="qtpt()" @touchstart="preventTouch">
				{{ autoRunning ? '停止跑图' : '执行' }}
			</button>
		</view>
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-fire-flame-curved"></text>
				<text>获取染料</text>
			</view>
			<button class="sky-btn" @click="ydrl()" @touchstart="preventTouch">执行</button>
		</view>
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-coins"></text>
				<text>活动代币</text>
			</view>
			<button class="sky-btn" @click="hddb()" @touchstart="preventTouch">执行</button>
		</view>
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-flag"></text>
				<text>原地赛道</text>
			</view>
			<button class="sky-btn" @click="ydxg()" @touchstart="preventTouch">执行</button>
		</view>
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-feather"></text>
				<text>原地光翼</text>
			</view>
			<button class="sky-btn" @click="ydgy()" @touchstart="preventTouch">执行</button>
		</view>
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-spa"></text>
				<text>季节任务</text>
			</view>
			<button class="sky-btn" @click="jjrw()" @touchstart="preventTouch">执行</button>
		</view>
	</view>
</template>

<script setup>
/**
 * @file 原地页组件（PageYuanDi）。
 * @description 提供切图跑图、原地光翼与季节任务入口，页面参数来自 `config/pageYuanDi.config.js`。
 */

import { ref } from 'vue'
import { startInPlaceWing, stopInPlaceWing, isInPlaceWingRunning } from '@/common/in-place/inPlaceWing.js'
import { startAutoRunMap, stopAutoRunMap } from '@/common/in-place/autoRunMap.js'
import {
  PAGE_YUANDI_RUN_ROUTE,
  PAGE_YUANDI_CONFIG,
  PAGE_YUANDI_TEXT as TEXT
} from '@/config/pageYuanDi.config.js'

/** 切图跑图是否正在运行 */
const autoRunning = ref(false)

/**
 * 阻止按钮触摸事件冒泡。
 * @param {Event} e 触摸事件。
 * @returns {void}
 */
function preventTouch(e) {
  e.stopPropagation()
}

/**
 * 每日任务入口（占位）。
 * @returns {void}
 */
function mrrw() { console.log('mrrw') }

/**
 * 获取染料入口（占位）。
 * @returns {void}
 */
function ydrl() { console.log('ydrl') }

/**
 * 活动代币入口（占位）。
 * @returns {void}
 */
function hddb() { console.log('hddb') }

/**
 * 原地赛道入口（占位）。
 * @returns {void}
 */
function ydxg() { console.log('ydxg') }

/**
 * 启动或停止切图跑图任务。
 * @returns {Promise<void>} 无返回值。
 */
async function qtpt() {
  if (autoRunning.value) {
    uni.showModal({
      title: TEXT.stopRunTitle,
      content: TEXT.stopRunContent,
      confirmText: TEXT.stopRunConfirm,
      cancelText: TEXT.cancelText,
      success: (res) => {
        if (res.confirm) {
          stopAutoRunMap()
          autoRunning.value = false
          uni.showToast({ icon: 'none', title: TEXT.stoppedRunToast })
        }
      }
    })
    return
  }

  uni.showModal({
    title: TEXT.startRunTitle,
    content: TEXT.startRunContent,
    confirmText: TEXT.startRunConfirm,
    cancelText: TEXT.cancelText,
    success: async (res) => {
      if (!res.confirm) return

      autoRunning.value = true
      const runList = PAGE_YUANDI_RUN_ROUTE
      uni.showToast({
        icon: 'none',
        title: `${TEXT.runStartPrefix}${runList.length}${TEXT.runStartSuffix}`,
        duration: PAGE_YUANDI_CONFIG.modalToastDuration
      })

      const result = await startAutoRunMap(runList, (step, total, spot) => {
        console.log(`[进度] ${step}/${total} - ${spot.name}`)
      })

      autoRunning.value = false

      if (result.success) {
        uni.showToast({ icon: 'success', title: TEXT.runFinishToast })
      } else if (result.reason === 'cancelled') {
        uni.showToast({ icon: 'none', title: TEXT.runCancelledToast })
      } else {
        uni.showToast({ icon: 'none', title: TEXT.runFailPrefix + (result.message || result.reason) })
      }
    }
  })
}

/**
 * 启动或停止原地光翼任务。
 * @returns {void}
 */
function ydgy() {
  if (isInPlaceWingRunning()) {
    uni.showModal({
      title: TEXT.wingRunningTitle,
      content: TEXT.wingRunningContent,
      confirmText: TEXT.wingStopConfirm,
      cancelText: TEXT.wingContinueCancel,
      success: (res) => {
        if (res.confirm) {
          stopInPlaceWing()
          uni.showToast({ icon: 'none', title: TEXT.wingStoppedToast })
        }
      }
    })
    return
  }

  uni.showModal({
    title: TEXT.wingTitle,
    editable: true,
    placeholderText: TEXT.wingPlaceholder,
    content: TEXT.wingDefaultContent,
    success: async (res) => {
      if (!res.confirm) return
      const raw = (res.content || '').trim()
      const delaySec = raw !== '' && Number(raw) > 0 ? Number(raw) : PAGE_YUANDI_CONFIG.defaultDelaySec
      uni.showToast({
        icon: 'none',
        title: `${TEXT.wingStartPrefix}${delaySec}${TEXT.wingStartSuffix}`,
        duration: PAGE_YUANDI_CONFIG.modalToastDuration
      })

      const result = await startInPlaceWing({
        delaySec,
        onProgress: (msg) => {
          uni.showToast({ icon: 'none', title: msg, duration: PAGE_YUANDI_CONFIG.progressToastDuration })
        }
      })

      if (result.ok) {
        uni.showToast({ icon: 'success', title: `${TEXT.wingCompletePrefix}${result.written}/${result.total}` })
      } else if (result.reason === 'cancelled') {
        uni.showToast({ icon: 'none', title: `${TEXT.wingStoppedPrefix}${result.written}/${result.total}` })
      } else if (result.reason === 'ptr-failed') {
        uni.showToast({ icon: 'none', title: TEXT.wingPtrFailed })
      } else if (result.reason === 'already-running') {
        uni.showToast({ icon: 'none', title: TEXT.wingAlreadyRunning })
      }
    }
  })
}

/**
 * 季节任务：搜索特征值并清零。
 * @returns {void}
 */
function jjrw() {
  h5gg.searchNumber(
    PAGE_YUANDI_CONFIG.seasonTaskFeatureI32,
    'I32',
    PAGE_YUANDI_CONFIG.seasonTaskSearchFrom,
    PAGE_YUANDI_CONFIG.seasonTaskSearchTo
  )
  if (h5gg.getResultsCount() === 0) return
  h5gg.editAll(PAGE_YUANDI_CONFIG.seasonTaskEditValue, PAGE_YUANDI_CONFIG.seasonTaskEditType)
  uni.showToast({ icon: 'none', title: TEXT.seasonTaskToast })
}
</script>

<style scoped>
.sky-btn-stop {
	background-color: #ff3b30 !important;
	color: #fff !important;
}
</style>