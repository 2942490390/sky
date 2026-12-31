<template>
    <view id="subGroupView">
        <!-- 大跳 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-person-running"></text>
                <text>角色大跳</text>
            </view>
            <view class="slider-wrap">
                <slider class="speed-slider" :value="bigJumpValue" @changing="onBigJumpChanging"
                    @change="onBigJumpChange" :min="bigJumpCfg.min" :max="bigJumpCfg.max" :step="bigJumpCfg.step"
                    activeColor="#FFD966"
                    backgroundColor="rgba(0,0,0,0.15)" block-color="#FFF9E8" block-size="18" />
                <text class="speed-label">{{ bigJumpValue.toFixed(1) }}</text>
            </view>
        </view>

        <!-- 人物发光 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-lightbulb"></text>
                <text>人物发光</text>
            </view>
            <view class="slider-wrap">
                <slider class="speed-slider" :value="glowValue" @changing="onGlowChanging" @change="onGlowChange"
                    :min="glowCfg.min" :max="glowCfg.max" activeColor="#FFD966" backgroundColor="rgba(0,0,0,0.15)"
                    block-color="#FFF9E8" block-size="18" />
                <text class="speed-label">{{ glowValue.toFixed(1) }}</text>
            </view>
        </view>

        <!-- 修改光翼 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-regular fa-feather"></text>
                <text>修改光翼</text>
            </view>
            <button class="sky-btn" @click="xgjr">执行</button>
        </view>
        <!-- 高危炸翼 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-skull"></text>
                <text>高危炸翼</text>
            </view>
            <button class="sky-btn" @click="zhayi">执行</button>
        </view>

        <!-- 能量护盾 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-shield"></text>
                <text>能量护盾</text>
            </view>
            <button class="sky-btn" @click="openShieldPanel">配置</button>
        </view>

        <!-- 特征魔法 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-wand-sparkles"></text>
                <text>特征魔法</text>
            </view>
            <button class="sky-btn" @click="openMagicPanel" @touchstart.stop>配置</button>
        </view>

        <!-- 变成无翼 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-infinity"></text>
                <text>变成无翼</text>
            </view>
            <switch :checked="swState.wy" color="#FFD966" style="transform: scale(0.75)" @change="onchangeWY" />
        </view>
		
		<!-- 一飞冲天 -->
		<view class="sky-task">
		    <view class="task-left">
		        <text class="fa-solid fa-infinity"></text>
		        <text>一飞冲天</text>
		    </view>
		    <switch :checked="swState.up" color="#FFD966" style="transform: scale(0.75)" @change="onchangeUp" />
		</view>

        <!-- 无限能量 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-bolt"></text>
                <text>无限能量</text>
            </view>
            <switch :checked="swState.energy" color="#FFD966" style="transform: scale(0.75)" @change="onEnergy" />
        </view>

        <!-- 隐身 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-eye-slash"></text>
                <text>隐身</text>
            </view>
            <switch :checked="swState.invisible" color="#FFD966" style="transform: scale(0.75)" @change="onInvisible" />
        </view>

        <!-- 守护无翼 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-feather"></text>
                <text>守护无翼</text>
            </view>
            <switch :checked="swState.noWingGuard" color="#FFD966" style="transform: scale(0.75)"
                @change="onNoWingGuard" />
        </view>

        <!-- 防举报 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-shield-halved"></text>
                <text>防举报</text>
            </view>
            <switch :checked="swState.antiReport" color="#FFD966" style="transform: scale(0.75)"
                @change="onAntiReport" />
        </view>

        <!-- 解锁好友树 -->
        <view class="sky-task">
            <view class="task-left">
                <text class="fa-solid fa-user-group"></text>
                <text>解锁好友树</text>
            </view>
            <switch :checked="swState.friendTree" color="#FFD966" style="transform: scale(0.75)"
                @change="onFriendTree" />
        </view>

        <!-- ============ 能量盾弹窗 ============ -->
        <view v-if="shieldVisible" class="shield-mask" @click="closeShieldPanel">
            <view class="shield-panel" @click.stop>
                <view class="shield-header">
                    <text class="shield-title">全局能量盾</text>
                    <text class="shield-close" @click="closeShieldPanel">✕</text>
                </view>

                <view class="shield-tabs">
                    <view class="shield-tab" :class="{ active: shieldTab === 'one' }" @click="shieldTab = 'one'">界面
                    </view>
                    <view class="shield-tab" :class="{ active: shieldTab === 'dev' }" @click="shieldTab = 'dev'">开发者
                    </view>
                </view>

                <view v-show="shieldTab === 'one'" class="shield-body">
                    <view class="shield-status">
                        <view class="status-dot" :class="shieldReady ? 'online' : 'offline'"></view>
                        <text class="status-text">{{ shieldReady ? '已初始化' : '未初始化' }}</text>
                        <button class="status-btn" :class="{ loading: initLoading, done: shieldReady }"
                            :disabled="initLoading" @click="initShield">
                            {{ initLoading ? '初始化中...' : (shieldReady ? '重新初始化' : '初始化') }}
                        </button>
                    </view>

                    <view class="shield-quick">
                        <button class="quick-btn" @click="quickAll('main', true)">全开盾</button>
                        <button class="quick-btn danger" @click="quickAll('main', false)">全关盾</button>
                        <button class="quick-btn" @click="quickAll('other', true)">全开它人炸</button>
                        <button class="quick-btn danger" @click="quickAll('other', false)">全关它人炸</button>
                    </view>

                    <view class="player-grid">
                        <view v-for="n in 8" :key="'p' + n" class="player-card" :class="{ self: n === 1 }">
                            <view class="player-title">{{ n === 1 ? '自身' : '玩家' + n }}</view>

                            <view class="btn-row">
                                <text class="btn-label">能量盾</text>
                                <button class="toggle-btn" :class="states.main[n - 1] ? 'on' : 'off'"
                                    :disabled="!shieldReady" @click="toggle('main', n - 1)">{{ states.main[n - 1] ?
                                        '开'
                                        : '关' }}</button>
                            </view>
                            <view class="btn-row">
                                <text class="btn-label">它人炸</text>
                                <button class="toggle-btn" :class="states.other[n - 1] ? 'on' : 'off'"
                                    :disabled="!shieldReady" @click="toggle('other', n - 1)">{{ states.other[n - 1]
                                        ?
                                        '开' : '关' }}</button>
                            </view>
                            <view class="btn-row">
                                <text class="btn-label">自身炸</text>
                                <button class="toggle-btn" :class="states.self[n - 1] ? 'on' : 'off'"
                                    :disabled="!shieldReady" @click="toggle('self', n - 1)">{{ states.self[n - 1] ?
                                        '开'
                                        : '关' }}</button>
                            </view>
                        </view>
                    </view>
                </view>

                <view v-show="shieldTab === 'dev'" class="shield-body dev-body">
                    <view class="dev-row">
                        <text class="dev-label">基准地址</text>
                        <text class="dev-value">{{ fmtAddr(baseAddr) }}</text>
                        <button class="mini-copy" @click="copyAddr(baseAddr)">复制</button>
                    </view>
                    <view class="dev-row">
                        <text class="dev-label">自身能量盾</text>
                        <text class="dev-value">{{ fmtAddr(mainAddrList[0]) }}</text>
                        <button class="mini-copy" @click="copyAddr(mainAddrList[0])">复制</button>
                    </view>
                    <view class="dev-row">
                        <text class="dev-label">自身 · 它人炸</text>
                        <text class="dev-value">{{ fmtAddr(otherAddrList[0]) }}</text>
                        <button class="mini-copy" @click="copyAddr(otherAddrList[0])">复制</button>
                    </view>
                    <view class="dev-row">
                        <text class="dev-label">自身 · 自身炸</text>
                        <text class="dev-value">{{ fmtAddr(selfAddrList[0]) }}</text>
                        <button class="mini-copy" @click="copyAddr(selfAddrList[0])">复制</button>
                    </view>
                    <template v-for="n in 7" :key="'dev' + n">
                        <view class="dev-row">
                            <text class="dev-label">玩家{{ n + 1 }}能量盾</text>
                            <text class="dev-value">{{ fmtAddr(mainAddrList[n]) }}</text>
                            <button class="mini-copy" @click="copyAddr(mainAddrList[n])">复制</button>
                        </view>
                        <view class="dev-row">
                            <text class="dev-label">玩家{{ n + 1 }}它人炸</text>
                            <text class="dev-value">{{ fmtAddr(otherAddrList[n]) }}</text>
                            <button class="mini-copy" @click="copyAddr(otherAddrList[n])">复制</button>
                        </view>
                        <view class="dev-row">
                            <text class="dev-label">玩家{{ n + 1 }}自身炸</text>
                            <text class="dev-value">{{ fmtAddr(selfAddrList[n]) }}</text>
                            <button class="mini-copy" @click="copyAddr(selfAddrList[n])">复制</button>
                        </view>
                    </template>
                </view>
            </view>
        </view>

        <!-- ============ 魔法弹窗 ============ -->
        <view v-if="magicVisible" class="shield-mask" @click="closeMagicPanel">
            <view class="shield-panel" @click.stop>
                <view class="shield-header">
                    <text class="shield-title">特征魔法</text>
                    <text class="shield-close" @click="closeMagicPanel">✕</text>
                </view>

                <view class="shield-tabs">
                    <view class="shield-tab" :class="{ active: magicTab === 'func' }" @click="magicTab = 'func'">功能
                    </view>
                    <view class="shield-tab" :class="{ active: magicTab === 'addr' }" @click="magicTab = 'addr'">地址
                    </view>
                </view>

                <view v-show="magicTab === 'func'" class="shield-body">
                    <view class="shield-status">
                        <view class="status-dot" :class="magicReady ? 'online' : 'offline'"></view>
                        <text class="status-text">{{ magicReady ? '已初始化' : '未初始化' }}</text>
                        <button class="status-btn" :class="{ loading: magicInitLoading, done: magicReady }"
                            :disabled="magicInitLoading" @click="initMagicPanel">
                            {{ magicInitLoading ? '初始化中...' : (magicReady ? '重新初始化' : '初始化') }}
                        </button>
                        <button class="quick-btn danger" @click="quickCloseAllMagic">全部关闭</button>
                    </view>

                    <scroll-view class="magic-scroll" scroll-y>
                        <template v-for="slot in SLOT_TOTAL" :key="'slot' + slot">
                            <view class="magic-group" @click="toggleSlotFold(slot)">
                                <view class="magic-group-left">
                                    <text class="fold-arrow" :class="{ open: isSlotOpen(slot) }">▶</text>
                                    <text class="magic-group-title">{{ magicSlotTitles[slot - 1] }}</text>
                                    <text v-if="magicState[slot] !== null" class="magic-group-on">●</text>
                                </view>
                                <text class="magic-group-count">{{ magicItems[slot].length }}</text>
                            </view>

                            <view v-show="isSlotOpen(slot)" class="magic-grid">
                                <view v-for="(item, idx) in magicItems[slot]" :key="slot + '_' + idx" class="magic-cell"
                                    :class="{ on: magicState[slot] === item.id }" @click="toggleMagicSlot(slot, item)">
                                    <view class="magic-icon">
                                        <text class="fa-solid fa-wand-magic-sparkles"></text>
                                    </view>
                                    <text class="magic-cell-name">{{ item.name }}</text>
                                </view>
                            </view>
                        </template>
                    </scroll-view>
                </view>

                <view v-show="magicTab === 'addr'" class="shield-body dev-body">
                    <view class="dev-row">
                        <text class="dev-label">卡槽数量</text>
                        <text class="dev-value">{{ fmtMagicAddr(magicCountAddr) }}</text>
                        <button class="mini-copy" @click="copyMagicAddr(magicCountAddr)">复制</button>
                    </view>

                    <template v-for="row in magicAddrList" :key="'addr' + row.slot">
                        <view class="dev-row">
                            <text class="dev-label">槽{{ row.slot }} · 魔法ID</text>
                            <text class="dev-value">{{ fmtMagicAddr(row.id) }}</text>
                            <button class="mini-copy" @click="copyMagicAddr(row.id)">复制</button>
                        </view>
                        <view class="dev-row">
                            <text class="dev-label">槽{{ row.slot }} · 时间</text>
                            <text class="dev-value">{{ fmtMagicAddr(row.time) }}</text>
                            <button class="mini-copy" @click="copyMagicAddr(row.time)">复制</button>
                        </view>
                        <view class="dev-row">
                            <text class="dev-label">槽{{ row.slot }} · 开关</text>
                            <text class="dev-value">{{ fmtMagicAddr(row.switchAddr) }}</text>
                            <button class="mini-copy" @click="copyMagicAddr(row.switchAddr)">复制</button>
                        </view>
                    </template>
                </view>
            </view>
        </view>
    </view>
</template>

<script setup>
/**
 * @file 娱乐页 · 角色分组组件。
 * @description
 * 提供大跳、人物发光、修改光翼、高危炸翼、能量护盾、特征魔法、无翼、一飞冲天、
 * 无限能量、隐身、守护无翼、防举报与解锁好友树功能。参数来自 `config/yule.config.js`。
 */

import { onUnmounted, reactive, ref } from 'vue'
import { copyWithToast } from '@/utils/clipboard.js'
import {
  clearBigJumpAddr,
  clearWingBurstAddr,
  setBigJump,
  setPlayerGlow,
  setWingBurst,
  setWingCount,
  setWY,
  setFly,
  stopBigJumpLoop
} from '@/common/core/h5gg.js'
import {
  fmtAddr,
  getAllStates,
  getBaseAddr,
  getMainAddrList,
  getOtherAddrList,
  getSelfAddrList,
  initEnergyShield,
  isInitialized,
  setAllEnergyShield,
  setEnergyShield,
  stopAllEnergyShield
} from '@/common/memory/energyShield.js'
import {
  closeAllMagic,
  fmtAddr as fmtMagicAddr,
  getMagicAddrList,
  getMagicCountAddr,
  getSlotState,
  initMagic,
  isMagicInitialized,
  toggleMagic
} from '@/common/memory/magic.js'
import { MAGIC_ITEMS, MAGIC_ITEMS_Length, MAGIC_SLOT_TITLES } from '@/config/magicData.config.js'
import {
  antiReportLoop,
  energyLoopV2,
  friendTreeLoop,
  invisibleLoop,
  noWingGuardLoop,
  stopAllEntertainment
} from '@/common/memory/entertainment.js'
import { usePrompt } from '@/utils/usePrompt.js'
import { YULE_CONFIG, YULE_TEXT as TEXT } from '@/config/yule.config.js'

/** 角色分组开关状态 */
const swState = reactive({
  wy: false,
  energy: false,
  invisible: false,
  noWingGuard: false,
  antiReport: false,
  friendTree: false,
  up: false
})

/** 人物发光值 */
const glowValue = ref(YULE_CONFIG.glow.default)
/** 大跳值 */
const bigJumpValue = ref(YULE_CONFIG.bigJump.default)
/** 模板可访问的滑块参数 */
const bigJumpCfg = YULE_CONFIG.bigJump
const glowCfg = YULE_CONFIG.glow

// ===== 魔法状态 =====
/** 魔法弹窗是否可见 */
const magicVisible = ref(false)
/** 魔法是否已初始化 */
const magicReady = ref(false)
/** 魔法初始化中 */
const magicInitLoading = ref(false)
/** 魔法弹窗标签页 */
const magicTab = ref(YULE_CONFIG.magicDefaultTab)
/** 魔法槽位总数 */
const SLOT_TOTAL = MAGIC_ITEMS_Length
/** 各槽位当前魔法 ID */
const magicState = reactive({ 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null, 8: null, 9: null })
/** 卡槽数量地址 */
const magicCountAddr = ref(null)
/** 魔法地址列表 */
const magicAddrList = ref([])
/** 槽位标题 */
const magicSlotTitles = MAGIC_SLOT_TITLES
/** 各槽位魔法条目 */
const magicItems = MAGIC_ITEMS
/** 槽位展开状态 */
const openSlots = reactive({ 1: true, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false, 9: false })
/** 上次打开的槽位 */
let lastOpenSlot = YULE_CONFIG.magicFirstOpenSlot

// ===== 能量盾状态 =====
/** 能量盾弹窗是否可见 */
const shieldVisible = ref(false)
/** 能量盾是否已初始化 */
const shieldReady = ref(false)
/** 能量盾初始化中 */
const initLoading = ref(false)
/** 能量盾开关状态表 */
const states = reactive({
  main: new Array(YULE_CONFIG.shieldPlayerCount).fill(false),
  other: new Array(YULE_CONFIG.shieldPlayerCount).fill(false),
  self: new Array(YULE_CONFIG.shieldPlayerCount).fill(false)
})
/** 能量盾标签页 */
const shieldTab = ref(YULE_CONFIG.shieldDefaultTab)
/** 能量盾基准地址 */
const baseAddr = ref(null)
/** 能量盾地址列表 */
const mainAddrList = ref(new Array(YULE_CONFIG.shieldPlayerCount).fill(null))
/** 它人炸地址列表 */
const otherAddrList = ref(new Array(YULE_CONFIG.shieldPlayerCount).fill(null))
/** 自身炸地址列表 */
const selfAddrList = ref(new Array(YULE_CONFIG.shieldPlayerCount).fill(null))

/**
 * 从模块同步能量盾状态与地址到本地响应式数据。
 * @returns {void}
 */
function refreshStates() {
  const s = getAllStates()
  states.main.splice(0, states.main.length, ...s.main)
  states.other.splice(0, states.other.length, ...s.other)
  states.self.splice(0, states.self.length, ...s.self)
  baseAddr.value = getBaseAddr()
  mainAddrList.value = getMainAddrList()
  otherAddrList.value = getOtherAddrList()
  selfAddrList.value = getSelfAddrList()
}

/**
 * 打开能量盾配置弹窗。
 * @returns {void}
 */
function openShieldPanel() {
  shieldVisible.value = true
  shieldReady.value = isInitialized()
  shieldTab.value = YULE_CONFIG.shieldDefaultTab
  refreshStates()
}

/**
 * 关闭能量盾配置弹窗。
 * @returns {void}
 */
function closeShieldPanel() {
  shieldVisible.value = false
}

/**
 * 复制能量盾地址。
 * @param {number|null} addr 地址。
 * @returns {void}
 */
function copyAddr(addr) {
  if (addr === null || addr === undefined) {
    uni.showToast({ icon: 'none', title: TEXT.shieldNotInit, duration: 900 })
    return
  }
  const n = Number(addr)
  if (!Number.isFinite(n) || n <= 0) {
    uni.showToast({ icon: 'none', title: TEXT.addressInvalid, duration: 800 })
    return
  }
  const str = '0x' + n.toString(16)
  copyWithToast(str, TEXT.copiedPrefix + str)
}

/**
 * 初始化能量盾。
 * @returns {Promise<void>} 无返回值。
 */
async function initShield() {
  if (initLoading.value) return
  initLoading.value = true
  try {
    await new Promise(r => setTimeout(r, YULE_CONFIG.initDelayMs))
    const ok = initEnergyShield()
    shieldReady.value = ok
    refreshStates()
    uni.showToast({
      icon: 'none',
      title: ok ? TEXT.initSuccess : TEXT.initFailed,
      duration: YULE_CONFIG.toastLongDuration
    })
  } finally {
    initLoading.value = false
  }
}

/**
 * 切换单个玩家的某类能量盾开关。
 * @param {'main'|'other'|'self'} type 开关类型。
 * @param {number} idx 玩家索引。
 * @returns {void}
 */
function toggle(type, idx) {
  if (!shieldReady.value) {
    uni.showToast({ icon: 'none', title: TEXT.needInit, duration: YULE_CONFIG.toastNormalDuration })
    return
  }
  const next = !states[type][idx]
  const ok = setEnergyShield(type, idx, next)
  if (ok) refreshStates()
  else uni.showToast({ icon: 'none', title: TEXT.operationFailed, duration: YULE_CONFIG.toastNormalDuration })
}

/**
 * 批量开关某一类能量盾。
 * @param {'main'|'other'|'self'} type 开关类型。
 * @param {boolean} enabled 是否开启。
 * @returns {void}
 */
function quickAll(type, enabled) {
  if (!shieldReady.value) {
    uni.showToast({ icon: 'none', title: TEXT.needInit, duration: YULE_CONFIG.toastNormalDuration })
    return
  }
  setAllEnergyShield(type, enabled)
  refreshStates()
  uni.showToast({
    icon: 'none',
    title: enabled ? TEXT.allEnabled : TEXT.allDisabled,
    duration: YULE_CONFIG.toastShortDuration
  })
}

// ===== 魔法函数 =====
/**
 * 从模块同步魔法状态与地址。
 * @returns {void}
 */
function refreshMagicState() {
  const s = getSlotState()
  for (let i = 1; i <= SLOT_TOTAL; i++) magicState[i] = s[i]
  magicCountAddr.value = getMagicCountAddr()
  magicAddrList.value = getMagicAddrList()
}

/**
 * 判断槽位是否展开。
 * @param {number} slot 槽位。
 * @returns {boolean} 是否展开。
 */
function isSlotOpen(slot) {
  return !!openSlots[slot]
}

/**
 * 切换槽位展开状态。
 * @param {number} slot 槽位。
 * @returns {void}
 */
function toggleSlotFold(slot) {
  openSlots[slot] = !openSlots[slot]
  if (openSlots[slot]) lastOpenSlot = slot
}

/**
 * 打开特征魔法弹窗。
 * @returns {void}
 */
function openMagicPanel() {
  magicVisible.value = true
  magicReady.value = isMagicInitialized()
  magicTab.value = YULE_CONFIG.magicDefaultTab
  for (let s = 1; s <= SLOT_TOTAL; s++) openSlots[s] = false
  openSlots[lastOpenSlot] = true
  refreshMagicState()
}

/**
 * 关闭特征魔法弹窗。
 * @returns {void}
 */
function closeMagicPanel() {
  magicVisible.value = false
}

/**
 * 初始化特征魔法。
 * @returns {Promise<void>} 无返回值。
 */
async function initMagicPanel() {
  if (magicInitLoading.value) return
  magicInitLoading.value = true
  try {
    await new Promise(r => setTimeout(r, YULE_CONFIG.initDelayMs))
    const ok = initMagic()
    magicReady.value = ok
    refreshMagicState()
    uni.showToast({
      icon: 'none',
      title: ok ? TEXT.initSuccess : TEXT.initFailed,
      duration: YULE_CONFIG.toastLongDuration
    })
  } finally {
    magicInitLoading.value = false
  }
}

/**
 * 切换槽位魔法。
 * @param {number} slot 槽位。
 * @param {{name: string, id: number}} item 魔法条目。
 * @returns {void}
 */
function toggleMagicSlot(slot, item) {
  if (!magicReady.value) {
    uni.showToast({ icon: 'none', title: TEXT.needInit, duration: YULE_CONFIG.toastNormalDuration })
    return
  }
  const ok = toggleMagic(slot, item)
  if (ok) refreshMagicState()
  else uni.showToast({ icon: 'none', title: TEXT.operationFailed, duration: YULE_CONFIG.toastNormalDuration })
}

/**
 * 关闭全部魔法槽位。
 * @returns {void}
 */
function quickCloseAllMagic() {
  if (!magicReady.value) {
    uni.showToast({ icon: 'none', title: TEXT.needInit, duration: YULE_CONFIG.toastNormalDuration })
    return
  }
  closeAllMagic()
  refreshMagicState()
  uni.showToast({ icon: 'none', title: TEXT.allMagicClosed, duration: YULE_CONFIG.toastShortDuration })
}

/**
 * 复制魔法地址。
 * @param {number|null} addr 地址。
 * @returns {void}
 */
function copyMagicAddr(addr) {
  if (addr === null || addr === undefined) {
    uni.showToast({ icon: 'none', title: TEXT.magicNotInit, duration: 900 })
    return
  }
  const n = Number(addr)
  if (!Number.isFinite(n) || n <= 0) {
    uni.showToast({ icon: 'none', title: TEXT.addressInvalid, duration: 800 })
    return
  }
  const str = '0x' + n.toString(16)
  copyWithToast(str, TEXT.copiedPrefix + str)
}

// ===== 业务函数 =====
/**
 * 弹出输入框修改光翼数量。
 * @returns {Promise<void>} 无返回值。
 */
async function xgjr() {
  const input = await usePrompt({
    title: YULE_CONFIG.promptTitleWing,
    defaultValue: YULE_CONFIG.promptDefaultValue
  })
  if (input === null || input === '') return
  const raw = String(input).trim()
  if (raw === '') return
  const v = Number(raw)
  if (!Number.isFinite(v)) {
    uni.showToast({ icon: 'none', title: TEXT.invalidNumber })
    return
  }
  const ok = await setWingCount(v)
  uni.showToast({
    icon: ok ? 'success' : 'none',
    title: ok ? TEXT.wingSuccess : TEXT.wingFailed,
    duration: YULE_CONFIG.toastLongDuration
  })
}

/**
 * 弹出输入框写入高危炸翼数值。
 * @returns {Promise<void>} 无返回值。
 */
async function zhayi() {
  const input = await usePrompt({
    title: YULE_CONFIG.promptTitleBurst,
    defaultValue: YULE_CONFIG.promptDefaultValue
  })
  if (input === null || input === undefined || String(input).trim() === '') return
  const v = Number(input)
  if (!Number.isFinite(v)) {
    uni.showToast({ icon: 'none', title: TEXT.invalidNumber, duration: YULE_CONFIG.toastNormalDuration })
    return
  }
  const ok = await setWingBurst(v)
  uni.showToast({
    icon: ok ? 'success' : 'none',
    title: ok ? TEXT.burstSuccess : TEXT.burstFailed,
    duration: YULE_CONFIG.toastLongDuration
  })
}

/**
 * 变成无翼开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {Promise<void>} 无返回值。
 */
async function onchangeWY(e) {
  swState.wy = e.detail.value
  const ok = await setWY(swState.wy)
  if (!ok) uni.showToast({ icon: 'none', title: TEXT.wyFailed, duration: YULE_CONFIG.toastLongDuration })
}

/**
 * 一飞冲天开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {Promise<void>} 无返回值。
 */
async function onchangeUp(e) {
  swState.up = e.detail.value
  const ok = await setFly(swState.up)
  if (!ok) uni.showToast({ icon: 'none', title: TEXT.flyFailed, duration: YULE_CONFIG.toastLongDuration })
}

/**
 * 大跳滑块拖动中。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
function onBigJumpChanging(e) {
  bigJumpValue.value = e.detail.value
}

/**
 * 大跳滑块提交后写入。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {Promise<void>} 无返回值。
 */
async function onBigJumpChange(e) {
  bigJumpValue.value = e.detail.value
  const v = parseFloat(bigJumpValue.value)
  if (v >= 1) await setBigJump(v)
  else stopBigJumpLoop()
}

/**
 * 人物发光滑块拖动中。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
function onGlowChanging(e) {
  glowValue.value = e.detail.value
}

/**
 * 人物发光滑块提交后写入。
 * @param {{detail: {value: number}}} e 滑块事件。
 * @returns {void}
 */
function onGlowChange(e) {
  glowValue.value = e.detail.value
  setPlayerGlow(glowValue.value)
}

/**
 * 无限能量开关（V2）。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onEnergy(e) {
  swState.energy = e.detail.value
  energyLoopV2(e.detail.value)
}

/**
 * 隐身开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onInvisible(e) {
  swState.invisible = e.detail.value
  invisibleLoop(e.detail.value)
}

/**
 * 守护无翼开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onNoWingGuard(e) {
  swState.noWingGuard = e.detail.value
  noWingGuardLoop(e.detail.value)
}

/**
 * 防举报开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onAntiReport(e) {
  swState.antiReport = e.detail.value
  antiReportLoop(e.detail.value)
}

/**
 * 解锁好友树开关。
 * @param {{detail: {value: boolean}}} e 开关事件。
 * @returns {void}
 */
function onFriendTree(e) {
  swState.friendTree = e.detail.value
  friendTreeLoop(e.detail.value)
}

onUnmounted(() => {
  stopAllEnergyShield()
  clearWingBurstAddr()
  stopBigJumpLoop()
  clearBigJumpAddr()
  stopAllEntertainment()
})
</script>

<style scoped>
@import './base.css';
</style>