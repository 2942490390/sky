/**
 * @file 场景亮度参数配置。
 * @description 包含亮度特征值、搜索区间、候选校验值、默认亮度与循环间隔。
 */

/** 场景亮度配置。 */
export const SCENE_CONFIG = Object.freeze({
  featureI32: '-1094451199',
  featureValue: -1094451199,
  searchFrom: '0x100000000',
  searchTo: '0x130000000',
  checkF32: -0.382813,
  checkEpsilon: 0.0000001,
  offsetBefore: 4,
  addrKey: 'sceneBright',
  readType: 'F32',
  writeType: 'F32',
  defaultBrightness: 0.3,
  resetBrightness: 0.3,
  loopIntervalMs: 100,
  addrNotFoundToast: '未找到亮度地址',
  addrNotFoundDuration: 1200
})
