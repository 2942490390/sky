/**
 * @file 坐标读取与自动跑图参数配置。
 * @description
 * 包括玩家坐标特征码、缓存偏移、坐标轮询间隔、自动跑图默认间隔与错误文案。
 * 游戏版本更新导致坐标特征变化时，优先调整本文件。
 */

/**
 * 坐标定位与缓存参数。
 * @typedef {Object} CoordConfig
 * @property {string} featureValue 坐标特征 I32 搜索值。
 * @property {string} searchFrom 搜索起始地址。
 * @property {string} searchTo 搜索结束地址。
 * @property {number} flagCheckOffset 特征地址相对基准地址的偏移（基准 = 特征地址 + 该值）。
 * @property {number} check35Offset 第二校验值相对基准地址的偏移。
 * @property {number} check35Value 第二校验值（I32）。
 * @property {number} cachedFlagOffset 缓存的特征值地址相对 X 地址的偏移。
 * @property {number} cachedKey35Offset 缓存的第二校验地址相对 X 地址的偏移。
 * @property {string} expectedFlagHex 期望的特征值十六进制字符串（大写，8 位）。
 * @property {number} axisOffsetX X 坐标相对基准地址的偏移。
 * @property {number} axisOffsetZ Z 坐标相对基准地址的偏移。
 * @property {number} axisOffsetY Y 坐标相对基准地址的偏移。
 * @property {string} axisType 坐标读写类型。
 * @property {string} flagAddrType 特征值读取类型。
 * @property {string} key35Type 第二校验值读取类型。
 */
export const COORD_CONFIG = Object.freeze({
  featureValue: '-1061397986',
  searchFrom: '0x130000000',
  searchTo: '0x170000000',
  flagCheckOffset: 148,
  check5Delta: 212,
  check5Value: 5,
  check35Delta: 188,
  check35Value: 35,
  check35Offset: -40,
  cachedFlagOffset: 148,
  cachedKey35Offset: -40,
  expectedFlagHex: '0xC0BC5A1E',
  axisOffsetX: 0,
  axisOffsetZ: 4,
  axisOffsetY: 8,
  axisType: 'F32',
  flagAddrType: 'HEX',
  key35Type: 'I32'
})

/**
 * 坐标轮询默认参数。
 * @typedef {Object} CoordLoopConfig
 * @property {string} rwdzKey 人物坐标指针链 key。
 * @property {number} intervalMs 默认轮询间隔（毫秒）。
 * @property {number} firstDelayMs 首次延迟（毫秒）。
 * @property {number} defaultRunIntervalSec 自动跑图默认间隔（秒）。
 * @property {number} defaultRunIntervalSecFallback 无效间隔时的回退值（秒）。
 */
export const COORD_LOOP_CONFIG = Object.freeze({
  rwdzKey: 'rwdz',
  intervalMs: 500,
  firstDelayMs: 300,
  defaultRunIntervalSec: 3.0,
  defaultRunIntervalSecFallback: 3.0
})

/** 坐标模块日志与提示文案。 */
export const COORD_TEXT = Object.freeze({
  featureHitLog: '[coordRunner] 特征码命中 xAddr = 0x',
  fallbackLog: '[coordRunner] 特征码未命中，回退 getPtr rwdz = 0x',
  loopErrorLog: '[coordRunner] readCoordOnce 异常:',
  stepErrorLog: '[coordRunner] step 异常:',
  syncHitLog: '[coordRunner] getPlayerXAddrSync 特征码命中 xAddr=0x'
})

