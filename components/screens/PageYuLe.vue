<template>
	<view class="page">
		<!-- ========== 分组列表 ========== -->
		<view v-show="currentGroup === null" class="map-list">
			<view v-for="(g, key) in groupList" :key="key" class="sky-task">
				<view class="task-left">
					<text :class="g.icon"></text>
					<text>{{ g.name }}</text>
				</view>
				<button class="sky-btn-toggle" @click="openGroup(key)">进入</button>
			</view>
		</view>

		<!-- ========== 分组内容 ========== -->
		<view v-show="currentGroup !== null">
			<!-- 返回栏 -->
			<view class="sky-task" style="margin-bottom:6px;">
				<view class="task-left">
					<text class="fa-solid fa-arrow-left"></text>
					<text>返回分组列表</text>
				</view>
				<button class="sky-btn sky-btn-back" @click="backToGroupList">返回</button>
			</view>

			<!-- 角色相关 -->
			<RoleGroup v-if="currentGroup === 'role'" />

			<!-- 引擎相关 -->
			<EngineGroup v-if="currentGroup === 'engine'" />

			<!-- 能力相关 -->
			<AbilityGroup v-if="currentGroup === 'ability'" />
		</view>
	</view>
</template>

<script setup>
/**
 * @file 娱乐页组件（PageYuLe）。
 * @description 展示娱乐功能分组列表，并切换到对应子分组组件。分组参数来自 `config/navigation.config.js`。
 */

import { ref } from 'vue'
import RoleGroup from '../yule/RoleGroup.vue'
import EngineGroup from '../yule/EngineGroup.vue'
import AbilityGroup from '../yule/AbilityGroup.vue'
import { YULE_GROUPS } from '@/config/navigation.config.js'

/** 分组元信息 */
const groupList = YULE_GROUPS

/** 当前打开的分组 key，null 表示显示分组列表 */
const currentGroup = ref(null)

/**
 * 打开指定分组。
 * @param {string} key 分组 key。
 * @returns {void}
 */
function openGroup(key) {
  currentGroup.value = key
}

/**
 * 返回分组列表。
 * @returns {void}
 */
function backToGroupList() {
  currentGroup.value = null
}
</script>