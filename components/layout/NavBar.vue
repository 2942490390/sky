<template>
	<view class="left-area">
		<view v-for="(item, index) in navItems" :key="index" class="sidebar-list"
			:class="{ active: activeIndex === index }" @click="emit('change', index)">
			<text class="nav-icon" :class="item.icon"></text>
			<text>{{ item.label }}</text>
		</view>
	</view>
</template>

<script setup>
/**
 * @file 左侧导航栏组件。
 * @description 展示页面导航项，并向父组件发出切换事件。导航项参数来自 `config/navigation.config.js`。
 */

import { NAV_ITEMS } from '@/config/navigation.config.js'

defineProps({
  /** 当前激活的页面索引 */
  activeIndex: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['change'])

/** 导航项列表 */
const navItems = NAV_ITEMS
</script>

<style scoped>
/* 用 active 给触摸反馈 */
.sidebar-list:active {
	background: rgba(255, 255, 255, .2);
}

.left-area {
	flex: 0 0 15%;
	/* ★ 固定占 15% 宽 */
	display: flex;
	flex-direction: column;
	justify-content: center;
	gap: 6px;
	position: relative;
	/* 覆盖原来的 absolute */
	left: auto;
	top: auto;
	transform: translateZ(0);
	/* 提升为合成层，加速 hit-test */
}

.left-area::-webkit-scrollbar {
	display: none;
}

.sidebar-list {
	padding: 8rpx;
	background: rgba(255, 255, 255, 0.1);
	border: 1px solid rgba(255, 255, 255, 0.3);
	border-radius: 14px;
	color: white;
	font-size: 13px;
	text-align: left;
	cursor: pointer;
	transition: 0.2s;
	display: flex;
	align-items: center;
	gap: 8px;
	flex-shrink: 0;
	-webkit-tap-highlight-color: transparent;
	touch-action: manipulation;
	user-select: none;
	-webkit-user-select: none
}

.sidebar-list.active {
	background: rgba(211, 211, 211, 0.5);
	border-color: white;
}

/* ===== 竖屏窄屏（≤320px）：隐藏图标，仅留文字 ===== */
@media (max-width: 320px) {
	.sidebar-list .nav-icon {
		display: none !important;
	}

	.sidebar-list {
		justify-content: center;
		text-align: center;
		gap: 0;
		padding: 8rpx 4rpx;
		font-size: 12px;
	}
}
</style>