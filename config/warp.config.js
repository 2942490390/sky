/**
 * @file 传送 / 地图核心 / 任意门参数配置。
 * @description
 * 集中维护传送路牌特征、地图核心特征、任意门结构体偏移与地图特征码表。
 * 游戏版本更新后调整本文件即可。
 */

/** 传送路牌（遇境路牌）搜索参数。 */
export const WARP_SIGN_CONFIG = Object.freeze({
  defaultMaxLen: 32,
  restoreCode: 'CandleSpace',
  strPartLen: 4,
  featureI32: '1487508559',
  searchFrom: '0x130000000',
  searchTo: '0x200000000',
  candidateOffset: 12,
  expectedHex: '0x646E6143',
  readType: 'U32',
  writeType: 'U8',
  addrKey: 'warpCsdz'
})

/** 地图传送执行参数。 */
export const WARP_EXECUTE_CONFIG = Object.freeze({
  wingKey: 'gysl',
  wingType: 'I32',
  speedValue: 10.0,
  maxTries: 15,
  pollIntervalMs: 1000,
  mapIdType: 'I32',
  addrType: 'BASE',
  writeType: 'U32',
  rwdzMinPtr: 0x10000000n
})

/** 地图核心搜索参数。 */
export const MAP_CORE_CONFIG = Object.freeze({
  featureI64: '3267887104',
  searchFrom: '0x130000000',
  searchTo: '0x180000000',
  blockOffset: 8,
  blockValue: 1,
  coreOffset: 48,
  mapIdOffset: 8849904,
  mapIdType: 'I32',
  addrKey: 'mapCore',
  addrType: 'BASE',
  logPrefix: '[地图核心]'
})

/** 任意门结构体与字符串参数。 */
export const ANYDOOR_CONFIG = Object.freeze({
  strOffset: 0x2C,
  flag1Offset: 18420,
  flag2Offset: 0x60,
  flag1Value: 80,
  flag2Value: -1,
  strClearLen: 24,
  strMaxLen: 31,
  mapIdFixedOffset: 25004,
  mapIdScanMaxBytes: 1 << 20,
  searchFrom: '0x130000000',
  searchTo: '0x200000000',
  viaNameOffset: 4,
  levelLocOffset: -128,
  namePattern: /^[A-Za-z0-9_]{2,31}$/,
  codePattern: /^[A-Za-z0-9_]+$/,
  minPtr: 0x10000000n,
  readType: 'I32',
  byteType: 'U8'
})

/**
 * 地图 ID 与任意门结构体特征码的对应表。
 * @type {Readonly<Record<string, string>>}
 */
export const AD_MAP_SIGNATURES = Object.freeze({
  '-768833570': '1141201306', // 遇境
  1509719447: '-1040239821', // 云巢
  '-389882442': '1137190502', // 云巢小屋
  1936276829: '1089213403' // 故事空间
})

/**
 * 地图 ID 到中文名称的映射（任意门缓存状态显示用）。
 * @type {Readonly<Record<string, string>>}
 */
export const AD_MAP_NAMES = Object.freeze({
  '-768833570': '遇境',
  '-1040239821': '云巢',
  1137190502: '云巢小屋',
  1089213403: '故事空间'
})

/** 传送模块日志与提示文案。 */
export const WARP_TEXT = Object.freeze({
  prefix: '[传送]',
  anyDoorPrefix: '[任意门]',
  signWriteError: '[传送] writeWarpSign 异常:',
  executeUnknownMap: '未知地图: ',
  executeInitFailed: '地图核心初始化失败',
  executeSignMissing: '未找到遇境路牌地址',
  executeRwdzInvalid: '人物地址无效（coordRunner 同步定位失败）',
  executeMapIdMissing: '未能定位地图ID地址',
  executeCurrentMapPrefix: '当前地图ID',
  executeAlreadyThere: '已在目标地图',
  executeFailed: '传送失败',
  anyDoorNoStruct: '无法获取地图 ID',
  anyDoorScanError: '[任意门] adWriteString 异常:',
  anyDoorInitFailed: '任意门初始化失败'
})
