/**
 * @file 特征魔法参数配置。
 * @description
 * 包含魔法槽位搜索特征、槽位偏移、开关值、时间值、卡槽数量值与初始化校验值。
 * 魔法物品数据表位于 magicData.config.js。
 */

/** 特征魔法配置。 */
export const MAGIC_CONFIG = Object.freeze({
  searchFrom: '0x130000000',
  searchTo: '0x200000000',
  searchType: 'I32',
  searchNearbyType: 'I64',
  searchNearbyRange: '0x100',
  searchFeatureI32: '-1082130432',
  searchNearbyFirst: '4294967295',
  searchNearbySecond: '65536',
  slotBaseFeature: '65536',
  slotCount: 9,
  slotStep: 0x40,
  offsetId: 0x28,
  offsetTime: 0x14,
  verifyOffset144: 144,
  verifyOffset28: 28,
  verifyOffset68: 68,
  verifyOffset40: 40,
  verifyF64: 0.0078125,
  countFeatureF64: '0.0078125',
  countNearby: '307',
  countOffset: 88,
  countVerifyOffset24: 24,
  countVerifyValue24: 1065353216,
  countVerifyOffset28: 28,
  countVerifyValue28: 0.0078125,
  countVerifyOffset4: 4,
  countVerifyValue4: 1318554959873,
  switchOn: 0,
  switchOff: 257,
  timeOn: -1,
  timeOff: 0,
  countAnyOn: 9,
  countAllOff: 0,
  writeType: 'I32',
  addrType: 'I32'
})
