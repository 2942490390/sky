<template>
	<view class="page">

		<!-- 人物坐标 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-ruler"></text>
				<text>人物坐标</text>
			</view>
			<button class="sky-btn" @tap="editAxis('x')">X：{{ coord.x }}</button>
			<button class="sky-btn axis" @tap="editAxis('z')">Z：{{ coord.z }}</button>
			<button class="sky-btn axis" @tap="editAxis('y')">Y：{{ coord.y }}</button>
		</view>

		<!-- 自动跑图 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-route"></text>
				<text>自动跑图</text>
			</view>
			<button class="sky-btn" @tap="toggleAutoRun">{{ autoRunLabel }}</button>
			<button class="sky-btn stop" @tap="stopAutoRun">停止跑图</button>
		</view>

		<!-- ★ 跑图间隔滑块 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-clock"></text>
				<text>跑图间隔</text>
			</view>
			<view class="slider-wrap">
				<slider class="speed-slider" :value="autoRunInterval" @changing="onIntervalChanging"
					@change="onIntervalChange" :min="cfg.autoRunSliderMin" :max="cfg.autoRunSliderMax"
					:step="cfg.autoRunSliderStep" activeColor="#FFD966"
					backgroundColor="rgba(0,0,0,0.15)" block-color="#FFF9E8" block-size="18" />
				<text class="speed-label">{{ autoRunInterval.toFixed(1) }}s</text>
			</view>
		</view>

		<!-- 全局加速 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-gauge-high"></text>
				<text>全局加速</text>
			</view>
			<view class="slider-wrap">
				<slider class="speed-slider" :value="speedValue" @changing="onSpeedChanging" @change="onSpeedChange"
					:min="cfg.speedSliderMin" :max="cfg.speedSliderMax" :step="cfg.speedSliderStep"
					activeColor="#FFD966" backgroundColor="rgba(0,0,0,0.15)"
					block-color="#FFF9E8" block-size="18" />
				<text class="speed-label">{{ speedValue.toFixed(1) }}x</text>
			</view>
		</view>

		<!-- 无限能量 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-bolt"></text>
				<text>无限能量</text>
			</view>
			<switch :checked="swState.wxnl" color="#FFD966" style="transform: scale(0.75)" @change="wxnl" />
		</view>
		
		<!-- 无限氧气 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-bolt"></text>
				<text>无限氧气</text>
			</view>
			<switch :checked="swState.wxyq" color="#FFD966" style="transform: scale(0.75)" @change="wxyq" />
		</view>

		<!-- 自燃全开 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-fire"></text>
				<text>自燃全开</text>
			</view>
			<switch :checked="swState.burn" color="#FFD966" style="transform: scale(0.75)" @change="onBurnChange" />
		</view>

		<!-- 自动炸花 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-fire-flame-curved"></text>
				<text>自动炸花</text>
			</view>
			<switch :checked="swState.bloom" color="#FFD966" style="transform: scale(0.75)" @change="onBloomChange" />
		</view>

		<!-- 吸收烛火 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-fire-flame-curved"></text>
				<text>吸收烛火</text>
			</view>
			<switch :checked="swState.xihuo" color="#FFD966" style="transform: scale(0.75)" @change="xihuo" />
		</view>

		<!-- 隐藏蜡烛 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-regular fa-eye-slash"></text>
				<text>隐藏蜡烛</text>
			</view>
			<switch :checked="swState.yclz" color="#FFD966" style="transform: scale(0.75)" @change="yclz" />
		</view>

		<!-- 锁定高度 -->
		<view class="sky-task">
			<view class="task-left">
				<text class="fa-solid fa-lock"></text>
				<text>高度锁定</text>
			</view>
			<button class="sky-btn" @tap="toggleLockHeight">
				{{ lockHeightLabel }}
			</button>
		</view>
	</view>
</template>
<script setup>
/**
 * @file 实用页组件（PageShiYong）。
 * @description
 * 提供坐标读取与修改、自动跑图、全局加速、无限能量/氧气、自燃、炸花、
 * 吸火、隐藏蜡烛与高度锁定开关。页面参数来自 `config/pageShiYong.config.js`。
 */

import { onUnmounted, reactive, ref } from 'vue'
import { usePrompt } from '@/utils/usePrompt.js'
import {
  bloomLoop,
  burnLoop,
  clearCandleAddr,
  energyLoop,
  oxygenLoop,
  setCandleVisibility,
  speedLoop,
  stopBloomLoop,
  stopBurnLoop,
  stopEnergyLoop,
  stopSpeedLoop,
  xihuoOnce
} from '@/common/core/h5gg.js'
import {
  getAutoRunProgress,
  isAutoRunRunning,
  resetAutoRunIndex,
  setCoordAxis,
  startAutoRun,
  startCoordLoop,
  stopAutoRun as stopAutoRunFn,
  stopCoordLoop
} from '@/common/coordinate/coordRunner.js'
import {
  clearLockHeightAddr,
  isLockHeightRunning,
  startLockHeight,
  stopLockHeight
} from '@/common/memory/lockHeight.js'
import { PAGE_SHIYONG_CONFIG as CFG, PAGE_SHIYONG_TEXT as TEXT } from '@/config/pageShiYong.config.js'

/** 模板可访问的页面参数 */
const cfg = CFG

/** 各功能开关状态 */
const swState = reactive({
  wxnl: false,
  burn: false,
  bloom: false,
  yclz: false,
  xihuo: false,
  wxyq: false
})

/** 当前坐标 */
const coord = reactive({ x: 0, z: 0, y: 0 })
/** 坐标轮询是否已激活 */
const coordActive = ref(false)
/** 自动跑图按钮文案 */
const autoRunLabel = ref(TEXT.autoRunStart)
/** 自动跑图间隔（秒） */
const autoRunInterval = ref(CFG.autoRunDefaultIntervalSec)
/** 是否正在弹窗确认（弹窗期间不停止跑图） */
let isPrompting = false
/** 高度锁定按钮文案 */
const lockHeightLabel = ref(TEXT.lockHeightLabel)
/** 全局加速倍率显示值 */
const speedValue = ref(CFG.speedDefaultValue)

/**
 * 由父组件调用：进入本页时启动坐标轮询。
 * @returns {void}
 */
function activate() {
  if (coordActive.value) return
  coordActive.value = true
  startCoordLoop((c) => {
    coord.x = c.x
    coord.z = c.z
    coord.y = c.y
  }, CFG.coordLoopIntervalMs, CFG.coordLoopFirstDelayMs)
}

/**
 * 由父组件调用：离开本页时停止轮询与自动跑图。
 * @returns {void}
 */
function deactivate() {
  if (!coordActive.value) return
  coordActive.value = false
  stopCoordLoop()
  if (!isPrompting) stopAutoRunFn()
}

defineExpose({
  activate,
  deactivate
})

/**
 * 跑图间隔拖动中。
 * @param {{detail: {value: number|string}}} e 滑块事件。
 * @returns {void}
 */
function onIntervalChanging(e) {
  autoRunInterval.value = Number(e.detail.value)
}

/**
 * 跑图间隔提交。
 * @param {{detail: {value: number|string}}} e 滑块事件。
 * @returns {void}
 */
function onIntervalChange(e) {
  autoRunInterval.value = Number(e.detail.value)
}

/**
 * 加速滑块拖动中。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
function onSpeedChanging(e) {
  speedValue.value = e.detail.value
}

/**
 * 加速滑块提交后写入或停止加速。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
function onSpeedChange(e) {
  speedValue.value = e.detail.value
  const v = parseFloat(speedValue.value)
  if (v > 1) speedLoop(true, v)
  else speedLoop(false)
}

/**
 * 无限能量开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function wxnl(e) {
  const checked = e.detail.value
  swState.wxnl = checked
  energyLoop(checked)
}

/**
 * 无限氧气开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function wxyq(e) {
  const checked = e.detail.value
  swState.wxyq = checked
  oxygenLoop(checked)
}

/** @type {boolean} 吸火是否执行中（防重入） */
let xihuoBusy = false

/**
 * 吸收烛火开关（执行完成后自动复位）。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {Promise<void>} 无返回值。
 */
async function xihuo(e) {
  const checked = e.detail.value

  if (!checked) {
    swState.xihuo = false
    return
  }

  if (xihuoBusy) return
  xihuoBusy = true

  swState.xihuo = true

  try {
    const ok = await xihuoOnce()

    if (ok) {
      uni.showToast({ icon: 'none', title: TEXT.xihuoSuccess })
      setTimeout(() => {
        swState.xihuo = false
      }, CFG.xihuoToastDelayMs)
    } else {
      swState.xihuo = false
    }
  } catch (err) {
    console.error('[xihuo] 出错:', err)
    uni.showToast({ icon: 'none', title: TEXT.xihuoFailed })
    swState.xihuo = false
  } finally {
    xihuoBusy = false
  }
}

/**
 * 自燃全开开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onBurnChange(e) {
  const checked = e.detail.value
  swState.burn = checked
  burnLoop(checked)
}

/**
 * 自动炸花开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onBloomChange(e) {
  const checked = e.detail.value
  swState.bloom = checked
  bloomLoop(checked)
}

/**
 * 隐藏蜡烛开关（勾选时隐藏，未勾选时显示）。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {Promise<void>} 无返回值。
 */
async function yclz(e) {
  try {
    const checked = e.detail.value
    swState.yclz = checked
    await setCandleVisibility(!checked)
  } catch (err) {
    console.error('[yclz] 出错:', err)
    swState.yclz = false
  }
}

/**
 * 点击坐标按钮弹出输入框修改单轴坐标。
 * @param {'x'|'z'|'y'} axis 坐标轴。
 * @returns {Promise<void>} 无返回值。
 */
async function editAxis(axis) {
  const current = coord[axis]
  const curText = Number.isFinite(current) ? current.toFixed(3) : '未知'

  let input
  try {
    input = await usePrompt({
      title: `${TEXT.promptAxisTitlePrefix}${axis.toUpperCase()}${TEXT.promptAxisTitleSuffix}${curText}${TEXT.promptAxisTitleEnd}`,
      defaultValue: ''
    })
  } catch {
    return
  }

  if (input === null || input === undefined) return

  const raw = String(input).trim()
  if (raw === '') return

  const v = Number(raw)
  if (!Number.isFinite(v)) {
    uni.showToast({ icon: 'none', title: TEXT.invalidNumber })
    return
  }

  let ok = false
  try {
    const ret = await setCoordAxis(axis, v)
    ok = ret !== false
  } catch (e) {
    console.error('[editAxis] setCoordAxis 异常:', e)
    ok = false
  }

  uni.showToast({
    icon: 'none',
    title: ok ? `${axis.toUpperCase()}${TEXT.axisSuccessSuffix}` : TEXT.axisFailed
  })
}

/**
 * 首次启动自动跑图前弹窗确认。
 * @returns {Promise<boolean>} 用户是否确认。
 */
function confirmStartAutoRun() {
  return new Promise((resolve) => {
    uni.showModal({
      title: TEXT.confirmStartRunTitle,
      content: `${TEXT.confirmStartRunPrefix}${autoRunInterval.value.toFixed(1)}${TEXT.confirmStartRunSuffix}`,
      confirmText: TEXT.confirmStartRunConfirm,
      cancelText: TEXT.cancelText,
      success: (res) => resolve(!!res.confirm),
      fail: () => resolve(false)
    })
  })
}

/**
 * 开始 / 暂停自动跑图。
 * @returns {Promise<void>} 无返回值。
 */
async function toggleAutoRun() {
  try {
    if (isAutoRunRunning()) {
      stopAutoRunFn()
      autoRunLabel.value = TEXT.autoRunContinue
      return
    }

    const progress = getAutoRunProgress()
    const isFreshStart = progress.current === 0

    if (isFreshStart) {
      isPrompting = true
      let confirmed = false
      try {
        confirmed = await confirmStartAutoRun()
      } finally {
        isPrompting = false
      }
      if (!confirmed) return
    }

    if (isAutoRunRunning()) return

    autoRunLabel.value = TEXT.autoRunPause

    await startAutoRun({
      intervalSec: autoRunInterval.value,
      reset: false,
      onStep: (idx, total) => {
        console.log(`[自动跑图] ${idx + 1}/${total}`)
      },
      onFinish: () => {
        autoRunLabel.value = TEXT.autoRunStart
        uni.showToast({ icon: 'none', title: TEXT.autoRunFinished })
      }
    })
  } catch (e) {
    console.error('[toggleAutoRun] 错误:', e)
    autoRunLabel.value = TEXT.autoRunStart
    uni.showToast({
      icon: 'none',
      title: TEXT.autoRunStartFailed + (e && e.message ? e.message : String(e)),
      duration: 3000
    })
  }
}

/**
 * 停止自动跑图并重置进度。
 * @returns {void}
 */
function stopAutoRun() {
  stopAutoRunFn()
  resetAutoRunIndex()
  autoRunLabel.value = TEXT.autoRunStart
  uni.showToast({ icon: 'none', title: TEXT.autoRunStopped })
}

/**
 * 切换高度锁定（开启时弹窗输入高度）。
 * @returns {Promise<void>} 无返回值。
 */
async function toggleLockHeight() {
  if (isLockHeightRunning()) {
    stopLockHeight()
    lockHeightLabel.value = TEXT.lockHeightLabel
    uni.showToast({ icon: 'none', title: TEXT.lockHeightClosedToast })
    return
  }

  let input
  try {
    input = await usePrompt({
      title: `${TEXT.lockHeightPromptTitle}${CFG.lockHeightRecommendText}`,
      defaultValue: ''
    })
  } catch {
    return
  }

  if (input === null || input === undefined) return
  const raw = String(input).trim()
  if (raw === '') return

  const v = Number(raw)
  if (!Number.isFinite(v)) {
    uni.showToast({ icon: 'none', title: TEXT.invalidNumber })
    return
  }
  let ok = false
  try {
    ok = await startLockHeight(v)
  } catch (_) {
    ok = false
  }

  if (ok) {
    lockHeightLabel.value = `${TEXT.lockHeightOnPrefix}${v}`
    uni.showToast({ icon: 'none', title: `${TEXT.lockHeightSuccessPrefix}${v}` })
  } else {
    lockHeightLabel.value = TEXT.lockHeightLabel
    uni.showToast({ icon: 'none', title: TEXT.lockHeightFailed })
  }
}

onUnmounted(() => {
  deactivate()
  stopEnergyLoop()
  stopSpeedLoop()
  stopBurnLoop()
  stopBloomLoop()
  stopLockHeight()
  clearCandleAddr()
  clearLockHeightAddr()
})
</script>

<style scoped>
.slider-wrap {
	display: flex;
	align-items: center;
	width: 100%;
	flex: 3;
}

.speed-slider {
	flex: 1;
	margin: 0;
}

.speed-label {
	min-width: 48px;
	text-align: right;
	color: #1e2a2e;
	font-size: 12px;
	font-weight: 600;
	font-family: monospace;
}
</style>