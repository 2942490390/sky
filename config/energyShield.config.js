/**
 * @file 能量盾参数配置。
 * @description 集中维护能量盾特征值、搜索区间、玩家步长、偏移、刷新间隔与人数上限。
 */

/** 能量盾配置。 */
export const ENERGY_SHIELD_CONFIG = Object.freeze({
  featureValue: '0.544388',
  searchFrom: '0x130000000',
  searchTo: '0x1600000000',
  featureType: 'F32',
  playerStep: 0x2C880,
  offsetMain: 0xE8,
  offsetOther: 0x120,
  offsetSelf: 276,
  intervalMain: 200,
  intervalOther: 1,
  intervalSelf: 500,
  playerCount: 8,
  writeType: 'F32',
  writeValue: 1,
  baseAddrKey: 'nldBase',
  addrType: 'BASE'
})
