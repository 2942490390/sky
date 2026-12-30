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
					@change="onIntervalChange" min="0" max="3" step="0.1" activeColor="#FFD966"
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
					min="1" max="10" step="0.1" activeColor="#FFD966" backgroundColor="rgba(0,0,0,0.15)"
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
	xihuoOnce,
	clearXihuoTimer
} from '@/common/h5gg.js'

import {
	getAutoRunProgress,
	isAutoRunRunning,
	resetAutoRunIndex,
	setCoordAxis,
	startAutoRun,
	startCoordLoop,
	stopAutoRun as stopAutoRunFn,
	stopCoordLoop
} from '@/common/coordRunner.js'

import { clearLockHeightAddr, isLockHeightRunning, startLockHeight, stopLockHeight } from '@/common/lockHeight.js'

// ===== 开关状态 =====
const swState = reactive({
	wxnl: false,
	burn: false,
	bloom: false,
	yclz: false,
	xihuo: false,
	wxyq: false
})

// ===== 坐标 =====
const coord = reactive({
	x: 0,
	z: 0,
	y: 0
})
const coordActive = ref(false)
// ===== 自动跑图 UI 状态 =====
const autoRunLabel = ref('开始跑图')
const autoRunInterval = ref(1.0) // ★ 响应式，默认 1.0s（0.0–3.0）

// ★ 弹窗中标志：弹窗期间不要停跑图
let isPrompting = false

// ★ 由父组件调用：进入本页
function activate() {
	if (coordActive.value) return
	coordActive.value = true
	startCoordLoop((c) => {
		coord.x = c.x
		coord.z = c.z
		coord.y = c.y
	}, 500, 300) // 首次延迟 300ms
}

// ★ 由父组件调用：离开本页
function deactivate() {
	if (!coordActive.value) return
	coordActive.value = false
	stopCoordLoop()
	// 停掉自动跑图
	if (!isPrompting) stopAutoRunFn()
}

// 暴露给父组件
defineExpose({
	activate,
	deactivate
})

// ===== 跑图间隔滑块 =====
function onIntervalChanging(e) {
	autoRunInterval.value = Number(e.detail.value)
}

function onIntervalChange(e) {
	autoRunInterval.value = Number(e.detail.value)
	// 如果正在跑图，可提示"下次启动生效"；这里不打断当前循环
}

const lockHeightLabel = ref('锁定高度')

// ===== 全局加速 =====
const speedValue = ref(1.0)

function onSpeedChanging(e) {
	speedValue.value = e.detail.value
}

function onSpeedChange(e) {
	speedValue.value = e.detail.value
	const v = parseFloat(speedValue.value)
	if (v > 1) speedLoop(true, v)
	else speedLoop(false)
}

// ===== 无限能量 =====
function wxnl(e) {
	const checked = e.detail.value
	swState.wxnl = checked
	energyLoop(checked)
}

// ===== 无限能量 =====
function wxyq(e) {
	const checked = e.detail.value
	swState.wxyq = checked
	oxygenLoop(checked)
}

// ===== 吸火（自动关闭开关） =====
let xihuoBusy = false

async function xihuo(e) {
	const checked = e.detail.value

	// 关闭 → 什么都不做（还原由定时器负责）
	if (!checked) {
		swState.xihuo = false
		return
	}

	// 防重入
	if (xihuoBusy) return
	xihuoBusy = true

	// 先标记开启，让 UI 显示打开
	swState.xihuo = true

	try {
		const ok = await xihuoOnce()

		if (ok) {
			uni.showToast({ icon: 'none', title: '已吸取烛火' })
			setTimeout(() => {
				swState.xihuo = false
			}, 1000)
		} else {
			// uni.showToast({ icon: 'none', title: '附近没有可吸取的烛火' })
			swState.xihuo = false
		}
	} catch (err) {
		console.error('[xihuo] 出错:', err)
		uni.showToast({ icon: 'none', title: '吸火失败' })
		swState.xihuo = false
	} finally {
		xihuoBusy = false
	}
}

// ===== 自燃全开 =====
function onBurnChange(e) {
	const checked = e.detail.value
	swState.burn = checked
	burnLoop(checked)
}

// ===== 自动炸花 =====
function onBloomChange(e) {
	const checked = e.detail.value
	swState.bloom = checked
	bloomLoop(checked)
}

// ===== 隐藏蜡烛 =====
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

// ===== 点击 X / Y / Z 编辑 =====
async function editAxis(axis) {
	const current = coord[axis]
	const curText = Number.isFinite(current) ? current.toFixed(3) : '未知'

	let input
	try {
		input = await usePrompt({
			title: `修改 ${axis.toUpperCase()} 坐标（当前 ${curText}）`,
			defaultValue: '',
		})
	} catch {
		return // 取消
	}

	if (input === null || input === undefined) return

	const raw = String(input).trim() // 去掉前后空白
	if (raw === '') return // 空 → 当取消，不动坐标（注意：'0' 不会被拦）

	const v = Number(raw)
	if (!Number.isFinite(v)) {
		uni.showToast({
			icon: 'none',
			title: '请输入有效数字'
		})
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
		title: ok ? `${axis.toUpperCase()} 修改成功` : '修改失败',
	})
}

// ===== 自动跑图 =====

/**
 * ★ 用 uni.showModal 替代 prompt，兼容性更好
 * 返回 true = 用户确认；false = 用户取消/失败
 */
function confirmStartAutoRun() {
	return new Promise((resolve) => {
		uni.showModal({
			title: '开始跑图',
			content: `间隔 ${autoRunInterval.value.toFixed(1)} 秒，从晨岛开始`,
			confirmText: '开始',
			cancelText: '取消',
			success: (res) => resolve(!!res.confirm),
			fail: () => resolve(false)
		})
	})
}

async function toggleAutoRun() {
	try {
		// 已在跑 → 暂停
		if (isAutoRunRunning()) {
			stopAutoRunFn()
			autoRunLabel.value = '继续跑图'
			return
		}

		const progress = getAutoRunProgress()
		const isFreshStart = progress.current === 0

		// ★ 首次启动弹窗确认（用 showModal）
		if (isFreshStart) {
			isPrompting = true
			let confirmed = false
			try {
				confirmed = await confirmStartAutoRun()
			} finally {
				isPrompting = false
			}
			if (!confirmed) {
				// 用户取消，什么都不做
				return
			}
		}

		// ★ 启动前再检查一次，避免竞态
		if (isAutoRunRunning()) {
			return
		}

		autoRunLabel.value = '暂停跑图'

		await startAutoRun({
			intervalSec: autoRunInterval.value,
			reset: false,
			onStep: (idx, total) => {
				console.log(`[自动跑图] ${idx + 1}/${total}`)
			},
			onFinish: () => {
				autoRunLabel.value = '开始跑图'
				uni.showToast({
					icon: 'none',
					title: '跑图完成'
				})
			}
		})
	} catch (e) {
		console.error('[toggleAutoRun] 错误:', e)
		autoRunLabel.value = '开始跑图'
		uni.showToast({
			icon: 'none',
			title: '启动失败: ' + (e && e.message ? e.message : String(e)),
			duration: 3000
		})
	}
}

function stopAutoRun() {
	stopAutoRunFn()
	resetAutoRunIndex()
	autoRunLabel.value = '开始跑图'
	uni.showToast({
		icon: 'none',
		title: '已停止'
	})
}

async function toggleLockHeight() {
	if (isLockHeightRunning()) {
		// 关闭
		stopLockHeight()
		lockHeightLabel.value = '锁定高度'
		uni.showToast({
			icon: 'none',
			title: '已关闭锁定'
		})
		return
	}

	// 开启：询问高度
	let input
	try {
		input = await usePrompt({
			title: `输入需要锁定的高度(F32)，水试炼推荐70  火/风120  土130）`,
			defaultValue: '',
		})
	} catch {
		return // 取消
	}

	if (input === null || input === undefined) return
	const raw = String(input).trim()
	if (raw === '') return

	const v = Number(raw)
	if (!Number.isFinite(v)) {
		uni.showToast({
			icon: 'none',
			title: '请输入有效数字'
		})
		return
	}
	let ok = false
	try {
		ok = await startLockHeight(v)
	} catch (_) {
		ok = false
	}

	if (ok) {
		lockHeightLabel.value = `锁定中 ${v}`
		uni.showToast({
			icon: 'none',
			title: `已锁定 ${v}`
		})
	} else {
		lockHeightLabel.value = '锁定高度'
		uni.showToast({
			icon: 'none',
			title: '锁定失败'
		})
	}
}

onUnmounted(() => {
	deactivate()
	stopEnergyLoop()
	stopSpeedLoop()
	stopBurnLoop()
	stopBloomLoop()
	clearXihuoTimer()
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