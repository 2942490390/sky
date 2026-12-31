/**
 * @file 地址注册表参数配置。
 * @description
 * 定义开发监控页的分组、每个地址的显示名称、数据类型与说明。
 * 新增或调整地址元信息、人数、魔法槽位标题时只修改本文件。
 */

/**
 * 地址分组定义。
 * @typedef {Object} AddrGroup
 * @property {string} name 分组显示名称。
 * @property {string} icon FontAwesome 图标类名。
 */

/** @type {Readonly<Record<string, AddrGroup>>} */
export const GROUPS = Object.freeze({
  coordinate: { name: '人物/坐标', icon: 'fa-solid fa-ruler' },
  movement: { name: '运动/传送', icon: 'fa-solid fa-route' },
  energy: { name: '能量/魔法', icon: 'fa-solid fa-bolt' },
  combat: { name: '战斗/防御', icon: 'fa-solid fa-shield' },
  entertainment: { name: '娱乐功能', icon: 'fa-solid fa-wand-magic-sparkles' },
  scene: { name: '场景/引擎', icon: 'fa-solid fa-gear' },
  packet: { name: '发包/地图', icon: 'fa-solid fa-envelope' },
  shield: { name: '能量盾', icon: 'fa-solid fa-shield-halved' },
  other: { name: '其他', icon: 'fa-solid fa-ellipsis' }
})

/**
 * 地址元信息。
 * @typedef {Object} AddrMeta
 * @property {string} label 显示名称。
 * @property {string} group 所属分组 key。
 * @property {string} type 读取类型：BASE / HEX / F32 / I32 / STR 等。
 * @property {string} [desc] 说明文字。
 * @property {boolean} [noRefresh] 是否禁止自动刷新。
 */

/**
 * 静态地址元信息表。
 * @type {Readonly<Record<string, AddrMeta>>}
 */
export const ADDR_META = Object.freeze({
  // --- 坐标 ---
  rwdz: { label: '人物坐标基址', group: 'coordinate', type: 'BASE', desc: 'getPtr rwdz 解析结果（= coordX 地址）', noRefresh: true },
  coordX: { label: '坐标 X', group: 'coordinate', type: 'F32', desc: 'rwdz + 0' },
  coordZ: { label: '坐标 Z', group: 'coordinate', type: 'F32', desc: 'rwdz + 4' },
  coordY: { label: '坐标 Y', group: 'coordinate', type: 'F32', desc: 'rwdz + 8' },
  flagAddr: { label: '坐标特征值', group: 'coordinate', type: 'HEX', desc: '缓存校验用' },

  // --- 运动 ---
  goldF32: { label: '设置高度', group: 'movement', type: 'F32', desc: '指针链 goldF32' },
  bigjump: { label: '大跳', group: 'movement', type: 'F32', desc: '指针链 bigjump' },
  gysl: { label: '光翼数量', group: 'movement', type: 'I32', desc: '指针链 gysl' },
  zy: { label: '炸翼', group: 'movement', type: 'I32', desc: '指针链 zy' },
  lockHeight: { label: '锁定高度', group: 'movement', type: 'F32', desc: 'rwdz + 4' },
  insituWing: { label: '原地光翼地址', group: 'movement', type: 'BASE', desc: '指针链 insituWing' },

  // --- 能量/魔法 ---
  energy: { label: '无限能量', group: 'energy', type: 'F32', desc: '指针链 energy' },
  ysaring: { label: '隐身', group: 'energy', type: 'F32', desc: '指针链 ysaring' },
  wxmf: { label: '无限魔法', group: 'energy', type: 'I32', desc: '指针链 wxmf' },
  wingCount: { label: '光翼写入', group: 'energy', type: 'I32', desc: '同 gysl' },
  wingBurst: { label: '炸翼写入', group: 'energy', type: 'I32', desc: '同 zy' },
  wyAddr: { label: '无翼', group: 'energy', type: 'F32', desc: 'energy + 0x98' },
  glowAddr: { label: '人物发光', group: 'energy', type: 'F32', desc: 'energy + 0x19AC' },
  magicCount: { label: '魔法卡槽数', group: 'energy', type: 'I32', desc: 'magic.js' },

  // --- 战斗 ---
  noWingGuard: { label: '守护无翼', group: 'combat', type: 'I32', desc: '指针链 noWingGuard' },
  krill: { label: '无视冥龙', group: 'combat', type: 'I32', desc: 'getModuleAddr 0x54BB8F8' },
  antiReport: { label: '防举报', group: 'combat', type: 'I32', desc: 'getModuleAddr 0x50453DC' },
  friendTree: { label: '解锁好友树', group: 'combat', type: 'I32', desc: 'getModuleAddr 0x532F3D0' },

  // --- 娱乐 ---
  wxyh: { label: '无限烟花', group: 'entertainment', type: 'I32', desc: '指针链 wxyh' },
  flyAddr: { label: '一飞冲天', group: 'entertainment', type: 'F32', desc: 'I32搜索1050396998联合F32搜索1，验证偏移-64是否是0.43' },
  outfit: { label: '烟花槽位', group: 'entertainment', type: 'I32', desc: '指针链 outfit' },
  wxyha: { label: '烟花数量', group: 'entertainment', type: 'I32', desc: '指针链 wxyha' },
  autoIgnite: { label: '燃烧弹', group: 'entertainment', type: 'F32', desc: '指针链 autoIgnite' },
  fq: { label: '去风墙', group: 'entertainment', type: 'F32', desc: '指针链 fq' },
  offline: { label: '全局离线', group: 'entertainment', type: 'F32', desc: '指针链 offline' },
  skipAnim: { label: '跳过动画', group: 'entertainment', type: 'I32', desc: 'getModuleAddr 0x579CB00' },

  // --- 场景 ---
  sceneBright: { label: '场景亮度', group: 'scene', type: 'F32', desc: 'scene.js 搜索' },
  speedAddr: { label: '全局加速', group: 'scene', type: 'F32', desc: '搜索 A+24' },
  burnAddr: { label: '自燃地址', group: 'scene', type: 'BASE', desc: 'h5gg.js 搜索' },
  bloomAddr: { label: '炸花地址', group: 'scene', type: 'BASE', desc: 'h5gg.js 搜索' },
  candleAddr: { label: '蜡烛地址', group: 'scene', type: 'BASE', desc: '隐藏蜡烛' },

  // --- 发包/地图 ---
  warpCsdz: { label: '遇境路牌', group: 'packet', type: 'HEX', desc: '传送路牌地址' },
  mapCore: { label: '地图核心', group: 'packet', type: 'BASE', desc: 'initMapCore' },
  submitAddr: { label: 'Submit 结构', group: 'packet', type: 'BASE', desc: 'packetSender' },
  shrineAddr: { label: '神龛地址', group: 'packet', type: 'BASE', desc: 'packetSender' },
  xzdzAddr: { label: '全动作地址', group: 'packet', type: 'BASE', desc: 'packetSender' },

  // --- 能量盾 ---
  nldBase: { label: '能量盾基址', group: 'shield', type: 'BASE', desc: 'energyShield.js' },
  nldMain0: { label: '自身·能量盾', group: 'shield', type: 'F32', desc: 'player1 +0xE8' },
  nldOther0: { label: '自身·它人炸', group: 'shield', type: 'F32', desc: 'player1 +0x120' },
  nldSelf0: { label: '自身·自身炸', group: 'shield', type: 'F32', desc: 'player1 +0x114' },

  // --- 其他 ---
  mapId: { label: '当前地图ID', group: 'other', type: 'I32', desc: '人物地址附近偏移2的15次方之内扫描地图ID' },
  mapName: { label: '当前地图中文名', group: 'other', type: 'STRING', desc: '地图ID转地图名' },
  levelLoc: { label: '当前地图英文名', group: 'other', type: 'STR', desc: '任意门特征码 - 128' },

  // 用户可配置但未登记在上方分组的指针链 key
  daoju: { label: '无限道具', group: 'other', type: 'I32', desc: '指针链 daoju' },
  lengqu: { label: '冷却时间', group: 'other', type: 'I32', desc: '指针链 lengqu' },
  lzaddr: { label: '蜡烛地址(链)', group: 'other', type: 'BASE', desc: '指针链 lzaddr' },
  zhuahua: { label: '炸花地址(链)', group: 'other', type: 'BASE', desc: '指针链 zhuahua' }
})

/** 能量盾监控的动态条目数量（每名玩家 3 类地址）。 */
export const SHIELD_PLAYER_COUNT = 8

/** 魔法槽位在注册表中的数量。 */
export const MAGIC_SLOT_COUNT_FOR_META = 9

/** 魔法槽位中文标题（用于自动生成地址标签）。 */
export const MAGIC_SLOT_TITLES_FOR_META = Object.freeze([
  '背饰', '发型', '斗篷', '裤子', '鞋子', '面具', '效果', '拖尾', '传送'
])

/**
 * 能量盾与魔法槽位地址的展示配置。
 * @typedef {Object} DynamicAddrConfig
 * @property {string} shieldTagSelf 0 号玩家（自身）的标签前缀。
 * @property {string} shieldTagOther 其他玩家的标签前缀。
 * @property {string} shieldDescSuffix 能量盾地址描述后缀。
 * @property {string} otherDescSuffix 它人炸地址描述后缀。
 * @property {string} selfDescSuffix 自身炸地址描述后缀。
 */
export const DYNAMIC_ADDR_CONFIG = Object.freeze({
  shieldTagSelf: '自身',
  shieldTagOther: '玩家',
  shieldDescSuffix: '·能量盾',
  otherDescSuffix: '·它人炸',
  selfDescSuffix: '·自身炸'
})
