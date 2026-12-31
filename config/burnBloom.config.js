/**
 * @file 自燃 / 炸花 / 吸火 / 隐藏蜡烛参数配置。
 * @description
 * 统一维护分片写入节奏、扫描特征码、校验偏移、固定搜索簇与提示文案。
 */

/** 自燃 / 炸花公共循环参数。 */
export const BURN_BLOOM_LOOP_CONFIG = Object.freeze({
  slicePerLoop: 4,
  loopDelayMs: 0,
  searchFrom: '0x130000000',
  searchTo: '0x170000000',
  addrType: 'BASE',
  writeType: 'F32'
})

/** 自燃（burn）参数。 */
export const BURN_CONFIG = Object.freeze({
  max: 512,
  step: 464,
  // 写入区间起点回退步数：先从定位地址减去 step * backSteps 作为起点，
  // 再向高地址递增写 max 个地址，避免只向上遍历而漏掉定位地址下方的目标。
  backSteps: 200,
  featureI32: '1026180643',
  resultOffset: 8,
  checkOffset20: 20,
  checkValue20: -13107,
  checkType20: 'I16',
  checkOffset72: 72,
  checkValue72: -100,
  checkType72: 'F32',
  // 备用搜索：I32 1003 -> 邻近 I32 -1027080192 -> 再次搜索 -1027080192 -> 候选地址 - 64
  fallbackFeatureI32: '1003',
  fallbackNearbyI32: '-1027080192',
  fallbackNearbyRange: '0x100',
  fallbackSecondI32: '-1027080192',
  fallbackAddrOffset: -64,
  writeValue: 1,
  addrKey: 'burnAddr'
})

/** 炸花（bloom）参数。 */
export const BLOOM_CONFIG = Object.freeze({
  max: 512,
  step: 8,
  // 写入区间起点回退步数（同自燃，从定位地址回退 backSteps 步后再递增写入 max 个地址）。
  backSteps: 200,
  featureI32: '1133903872',
  nearbyI64: '12884901888',
  nearbyRange: '0x8',
  secondI64: '12884901888',
  checkOffset4: 4,
  checkValue4: 3,
  checkOffset8: 8,
  checkValue8: 1133903872,
  checkOffset1420: 1420,
  checkValue1420: 0.0078125,
  baseOffset: 16,
  writeValue: 0,
  addrKey: 'bloomAddr'
})

/**
 * 吸火参数。
 * @typedef {Object} XihuoConfig
 * @property {string} value 待搜索的 F32 值。
 * @property {string} nearbyValue 邻近搜索值。
 * @property {string} nearbyRange 邻近搜索范围。
 * @property {string} editValue editAll 写入值。
 * @property {string} rangeFrom 吸火第一段固定起始地址。
 * @property {string} rangeTo 吸火第一段固定结束地址。
 * @property {Array<[string, string]>} fixedRanges 固定搜索簇区间。
 * @property {number} toastDuration 分段提示时长。
 */
export const XIHUO_CONFIG = Object.freeze({
  value: '3.5',
  nearbyValue: '-1',
  nearbyRange: '0x60',
  editValue: '1000000000',
  searchType: 'F32',
  rangeFrom: '0x100000000',
  rangeTo: '0x200000000',
  fixedRanges: [
    ['0x7040000000', '0x7050000000'],
    ['0x71e0000000', '0x71f0000000']
  ],
  toastDuration: 2500
})

/** 隐藏蜡烛参数。 */
export const CANDLE_CONFIG = Object.freeze({
  featureI32: '1808480955',
  searchFrom: '0x130000000',
  searchTo: '0x180000000',
  nextOffset: 4,
  nextValues: [25088, 27136, 25608, 28673],
  visibleValue: 25608,
  hiddenValue: 28673,
  step: 0x80,
  total: 320,
  batchSize: 8,
  busyBatchEvery: 4,
  busyLoopCount: 1000,
  addrKey: 'candleAddr',
  addrType: 'BASE',
  writeType: 'I32'
})

/** 燃烧花模块日志与提示文案。 */
export const BURN_BLOOM_TEXT = Object.freeze({
  burnNotFoundToast: '自燃未找到地址',
  burnInvalidToast: '自燃地址失效，未找到新地址',
  bloomNotFoundToast: '炸花未找到地址',
  bloomInvalidToast: '炸花地址失效，未找到新地址',
  xihuoDoneLog: '[吸火] ✅ 写入完成，命中 ',
  xihuoDoneSuffix: ' 处',
  xihuoSegmentPrefix: '第一段',
  xihuoSegmentPattern: '第',
  xihuoSegmentSuffix: '段',
  xihuoSegLog: '[吸火] ',
  xihuoAllFailed: '[吸火] ✘ 三段均未找到'
})
