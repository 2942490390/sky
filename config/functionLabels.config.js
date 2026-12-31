/**
 * @file 功能显示名称映射。
 * @description 修改功能标签只需调整本文件，DEFAULT_OFFSETS 的 key 保持不变。
 */

/**
 * 功能 key 到中文显示名的映射。
 * @type {Readonly<Record<string, string>>}
 */
export const FUNCTION_LABELS = Object.freeze({
  rwdz: '人物地址',
  goldF32: '设置高度',
  energy: '无限能量',
  daoju: '无限道具',
  lengqu: '冷却时间',
  gysl: '光翼数量',
  zy: '炸翼数量',
  lzaddr: '蜡烛地址',
  zhuahua: '炸花地址',
  wxyh: '无限烟花',
  wxmf: '无限魔法',
  bigjump: '大跳',
  fq: '去风墙',
  ysaring: '隐身',
  outfit: '烟花槽位',
  wxyha: '烟花数量',
  noWingGuard: '守护无翼',
  autoIgnite: '燃烧弹',
  offline: '全局离线',
  insituWing: '原地光翼'
})

/**
 * 根据功能 key 获取显示名称。
 * @param {string} key 功能 key。
 * @returns {string} 已配置的显示名；未配置时返回 key 本身。
 */
export function getLabel(key) {
  return FUNCTION_LABELS[key] || key
}
