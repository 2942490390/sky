/**
 * @file 传送页面（PageChuanSong）参数配置。
 * @description 控制环形节点布局、搜索延迟、传送验证超时与提示文案。
 */

/**
 * 环形节点元信息。
 * @typedef {Object} RingNodeMeta
 * @property {string} key 地图分组 key。
 * @property {string} name 节点显示名。
 * @property {string} icon 图标类名。
 * @property {number} angle 节点角度（度）。
 */

/** @type {ReadonlyArray<RingNodeMeta>} */
export const RING_NODES_META = Object.freeze([
  { key: 'chendao', name: '晨岛', icon: 'fa-solid fa-mountain-sun', angle: 0 },
  { key: 'yunye', name: '云野', icon: 'fa-solid fa-cloud', angle: 51.4 },
  { key: 'yulin', name: '雨林', icon: 'fa-solid fa-tree', angle: 102.8 },
  { key: 'xiagu', name: '霞谷', icon: 'fa-solid fa-archway', angle: 154.2 },
  { key: 'mutu', name: '墓土', icon: 'fa-solid fa-skull', angle: 205.7 },
  { key: 'jinge', name: '禁阁', icon: 'fa-solid fa-building-columns', angle: 257.1 },
  { key: 'yidian', name: '伊甸', icon: 'fa-solid fa-volcano', angle: 308.5 }
])

/** 传送页面配置。 */
export const TELEPORT_CONFIG = Object.freeze({
  ringRadius: 106,
  initAnyDoorDelayMs: 50,
  verifyTimeoutMs: 6000,
  verifyPollMs: 300,
  verifyCodePattern: /^[A-Za-z0-9_]{2,23}$/,
  centerKey: 'yujing',
  cornerTexts: Object.freeze({
    maps: '地图',
    points: '传送点',
    mode: '按需传送',
    brand: 'Sky',
    center: '遇境'
  })
})

/** 传送页面提示文案。 */
export const TELEPORT_TEXT = Object.freeze({
  noSpotsToast: '该地图暂无传送点',
  anyDoorInitFail: '❌ 任意门初始化失败：当前地图暂未配置特征码',
  anyDoorUnavailable: '❌ 任意门不可用（首次需在遇境初始化）',
  anyDoorNeedInit: '请先回遇境初始化',
  noAnyDoorSpot: '❌ 该点不支持任意门：',
  warpingTo: '任意门传送 → ',
  warpingSuffix: ' …',
  writeFailed: '❌ 任意门写入失败：',
  writeMismatch: '⚠️ 写入后读回="',
  writeMismatchMid: '"（可能游戏在处理），等待切图中…',
  writeOkPrefix: '已写入 ',
  writeOkSuffix: '，等待游戏切图…',
  verifyOkPrefix: '✅ 任意门传送成功：',
  verifyFail: '❌ 写入成功但游戏未切到目标关卡',
  warpFailToast: '传送失败',
  warpNotEffectiveToast: '未生效',
  warpErrorPrefix: '❌ 传送异常：',
  warpErrorToast: '传送异常'
})
