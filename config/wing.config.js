/**
 * @file 光翼 / 无翼 / 人物发光 / 炸翼 / 大跳参数配置。
 * @description
 * 包括扫描区间、特征码、偏移、锚点值、默认写入值、循环间隔与地址注册 key。
 */

/** 光翼相关通用扫描参数。 */
export const WING_SCAN_CONFIG = Object.freeze({
  scanLo: '0x100000000',
  scanHi: '0x1600000000',
  nearRange: '0x100'
})

/** 修改光翼数量参数。 */
export const WING_COUNT_CONFIG = Object.freeze({
  pointerKey: 'gysl',
  addrKey: 'wingCount',
  writeType: 'I32'
})

/** 变成无翼参数。 */
export const WY_CONFIG = Object.freeze({
  energyOffset: 0x98,
  addrKey: 'wyAddr',
  writeType: 'F32',
  onValue: -1.0,
  offValue: 1.0
})

/** 一飞冲天参数。 */
export const FLY_CONFIG = Object.freeze({
  featureI32: '1050396998',
  nearbyF32: '1',
  secondF32: '1',
  checkOffset: 64,
  expectedValue: 0.43,
  expectedEpsilon: 0.001,
  onValue: 5.0,
  backupFallback: 0.43,
  addrKey: 'flyAddr',
  readType: 'F32',
  searchType: 'I32',
  floatType: 'F32'
})

/** 设置高度参数。 */
export const GOLD_F32_CONFIG = Object.freeze({
  pointerKey: 'goldF32',
  writeType: 'F32'
})

/** 人物发光参数。 */
export const PLAYER_GLOW_CONFIG = Object.freeze({
  energyOffset: 0x19AC,
  defaultValue: 1.0,
  addrKey: 'glowAddr',
  writeType: 'F32'
})

/** 高危炸翼参数。 */
export const WING_BURST_CONFIG = Object.freeze({
  scanStart: 288,
  scanEnd: 328,
  scanStep: 4,
  anchorValue: -2,
  targetOffset: 4,
  addrKey: 'wingBurst',
  readType: 'I32',
  writeType: 'I32',
  logPrefix: '[炸翼]'
})

/** 大跳参数。 */
export const BIG_JUMP_CONFIG = Object.freeze({
  featureI32: '1064514355',
  nearbyF32: '1.275',
  secondF32: '1.275',
  anchorOffset: 20,
  anchorF32: 1.275,
  floatEps: 0.001,
  candidateCheckValue: 1.0,
  candidateCheckEps: 0.001,
  backupFallback: 1.0,
  addrKey: 'bigjump',
  pointerKey: 'bigjump',
  readType: 'F32',
  writeType: 'F32',
  searchType: 'I32',
  loopIntervalMs: 100,
  logPrefix: '[大跳]'
})

/** 光翼模块提示文案。 */
export const WING_TEXT = Object.freeze({
  wingBurstEnergyInvalid: '[炸翼] 能量地址无效',
  wingBurstNotFoundBefore: '[炸翼] 未在 +',
  wingBurstNotFoundMiddle: ' ~ +',
  wingBurstNotFoundAfter: ' 内找到锚点 ',
  wingBurstFound: '[炸翼] 定位成功: 0x',
  wingBurstFoundAnchor: ' (锚点=0x',
  wingBurstFoundEnd: ')',
  bigJumpNotFound: '[大跳] 未找到有效地址',
  bigJumpFound: '[大跳] 首次定位成功: bigJumpAddr=0x',
  bigJumpFoundAnchor: ', 锚点=0x',
  bigJumpFoundSuffix: '，后续直接写入不再搜索'
})
