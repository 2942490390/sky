/**
 * @file 无限能量 / 无限氧气 / 无限烟花 / 全局加速参数配置。
 * @description
 * 所有搜索特征值、偏移、循环间隔、默认写入值与提示文案集中在此。
 * 游戏更新后只需要调整本文件，不必修改 energy.js 的内部实现。
 */

/** 无限能量搜索参数。 */
export const ENERGY_SEARCH_CONFIG = Object.freeze({
  featureA: '1810006427',
  featureB: '65537',
  featureC: 367,
  searchFrom: '0x130000000',
  searchTo: '0x160000000',
  nearbyRange: '0x100',
  offsetA: 16,
  offsetB: 20,
  offsetC: 367,
  resultOffset: 8,
  maxCheck: 3000,
  searchType: 'I32',
  readType: 'F32',
  pointerKey: 'energy',
  addrKey: 'energy',
  logPrefix: '[能量]'
})

/** 无限能量循环参数。 */
export const ENERGY_LOOP_CONFIG = Object.freeze({
  defaultValue: 99,
  intervalMs: 100,
  writeType: 'F32'
})

/** 无限氧气循环参数。 */
export const OXYGEN_LOOP_CONFIG = Object.freeze({
  defaultValue: 1,
  energyOffset: 88,
  intervalMs: 1000,
  writeType: 'F32'
})

/** 无限烟花循环参数。 */
export const FIREWORK_LOOP_CONFIG = Object.freeze({
  defaultValue: 5,
  intervalMs: 50,
  writeType: 'I32',
  pointerKey: 'wxyh',
  toastPrefix: '0x',
  notFoundText: '未找到'
})

/** 全局加速搜索参数。 */
export const SPEED_SEARCH_CONFIG = Object.freeze({
  featureI32: '1023969417',
  featureValue: 1023969417,
  searchFrom: '0x130000000',
  searchTo: '0x170000000',
  nearbyValue: '1.000000',
  nearbyRange: '0x64',
  offsetNext: 24,
  validateValue: 1,
  validateEpsilon: 0.0001,
  readType: 'F32',
  searchType: 'I32',
  addrKey: 'speedAddr',
  logPrefix: '[加速]'
})

/** 全局加速循环参数。 */
export const SPEED_LOOP_CONFIG = Object.freeze({
  defaultSpeed: 1.0,
  resetSpeed: 1.0,
  intervalMs: 100,
  writeType: 'F32'
})

/** 能量模块日志文案。 */
export const ENERGY_TEXT = Object.freeze({
  featureNotFound: '[能量] 未搜到特征值 ',
  nearbyHit: '[能量] 邻近搜索命中 ',
  nearbyHitSuffix: ' 个候选',
  nearbySuccess: '[能量] ✅ 搜索命中(邻近): 0x',
  fallbackHit: '[能量] 全范围兜底命中 ',
  fallbackSuccess: '[能量] ✅ 搜索命中(全范围): 0x',
  allCandidatesFailed: '[能量] 所有候选均未通过校验',
  searchError: '[能量] 搜索异常:',
  pointerFallback: '[能量] 搜索失败，使用指针兜底: 0x',
  pointerError: '[能量] 指针兜底异常:',
  speedCacheLog: '[加速] 使用缓存 B = 0x',
  speedSearchLog: '[加速] 搜索结果',
  speedValidateLog: '[加速] 校验 B 地址：'
})
