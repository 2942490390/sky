<template>
  <!-- 带人功能入口列表：数据来自 config/navigation.config.js -->
  <view class="page">
    <view v-for="task in tasks" :key="task.action" class="sky-task">
      <view class="task-left">
        <text :class="task.icon"></text>
        <text>{{ task.label }}</text>
      </view>
      <button class="sky-btn" @click="onAction(task.action)">打开</button>
    </view>
  </view>
</template>

<script setup>
/**
 * @file 带人页组件（PageDaiRen）。
 * @description 展示带人功能入口列表。入口参数来自 `config/navigation.config.js`。
 */

import { TEAM_TASKS } from '@/config/navigation.config.js'

/** 带人入口列表 */
const tasks = TEAM_TASKS

/**
 * 处理入口点击（当前仅打印动作名，保留原占位行为）。
 * @param {string} action 动作标识。
 * @returns {void}
 */
function onAction(action) {
  console.log(action)
}
</script>