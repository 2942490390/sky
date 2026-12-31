/**
 * @file 指针链搜索页（PointerChainSearch）参数配置。
 * @description
 * 包含默认搜索参数、虚拟滚动参数、切片调度节奏、本地标识存储与校验配置。
 * 搜索性能或默认值需要调整时，只需要修改本文件。
 */

/** 指针链搜索页配置。 */
export const POINTER_SEARCH_CONFIG = Object.freeze({
  defaults: {
    dataAddr: '',
    maxOffset: '0x8000',
    maxLevel: '4',
    moduleIndex: 0,
    paramVisible: true,
    mainModuleFilter: false,
    mainModuleName: 'Sky-iOS-Gold'
  },
  placeholder: {
    dataAddr: '0xxxxxxx',
    maxOffset: '0x7000',
    maxLevel: '4'
  },
  moduleWildcard: '__ALL__',
  allModuleLabel: '全部模块（不限定范围）',
  verifyTypes: ['I8', 'I16', 'I32', 'I64', 'F32'],
  defaultVerifyType: 'I32',
  defaultMainModuleKeyword: 'Sky-iOS-Gold',
  localStorageKey: 'pointer_chain_tags_v1',
  lineHeight: 16,
  bufferLines: 10,
  syncBatchPerFrame: 3000,
  candidatesPerSlice: 1,
  resultsPerSlice: 50,
  timeSliceMs: 12,
  getResultsBatch: 1000,
  searchRangeFrom: '0x0',
  searchRangeTo: '0x300000000',
  searchValueType: 'U64',
  pointerAlignMask: 7,
  minPointerValue: 0x1000,
  minCandidateOffset: 0x1000,
  maxReasonableOffset: 0x8000,
  floatEpsilon: 1e-4,
  valueReadTypes: {
    I8: 'I8',
    I16: 'I16',
    I32: 'I32',
    I64: 'I64',
    F32: 'F32',
    HEX: 'U32'
  },
  verifyModalDelayMs: 0,
  saveRetryDelayMs: 0,
  logBoxDefaultHeight: 200,
  h5ggMinVersion: 7.8,
  outputHexPadLength: 8,
  toFixedFloatDigits: 6,
  searchResultMaxOffset: 0x8000,
  defaultViewportHeight: 200,
  volumeThreshold: 50,
  clampTolerance: 1e-4
})

/** 指针链搜索页提示文案。 */
export const POINTER_SEARCH_TEXT = Object.freeze({
  ready: '就绪',
  notInMainModule: '主模块未找到',
  invalidParams: '参数有误',
  invalidDataAddr: '无效数据地址',
  startSearchPrefix: '开始搜索... 模块:',
  allModules: '全部',
  paused: '已暂停（等待当前步骤结束）',
  resume: '恢复搜索...',
  stopping: '正在停止...',
  searchingCannotClear: '搜索中不可清空',
  noChainsToParse: '没有可解析的指针链',
  parsingPrefix: '正在解析 ',
  parsingSuffix: ' 条...',
  parseDonePrefix: '解析完成：成功 ',
  parseDoneMiddle: ' 条，断裂 ',
  parseDoneSuffix: ' 条',
  saveEmpty: '请先输入地址作为标识',
  saveNoChains: '没有可保存的指针链',
  saveOverwriteTitle: '标识已存在',
  saveOverwritePrefix: '标识 ',
  saveOverwriteMiddle: ' 已存在（',
  saveOverwriteNone: '无别名',
  saveOverwriteSuffix: '），是否覆盖？',
  saveOverwritten: '已覆盖保存',
  saveSuccessPrefix: '已保存 ',
  saveSuccessSuffix: ' 条链',
  saveFailed: '保存失败：存储空间可能已满',
  deleted: '已删除',
  deleteTitle: '确认删除',
  deleteContent: '删除后不可恢复，是否继续？',
  verifyTagMissing: '标识不存在',
  verifyBaseMissing: '请先输入基准值',
  copyEmpty: '复制内容为空',
  copied: '已复制',
  copyFailed: '复制失败',
  mainFilterOnPrefix: '已开启主模块过滤：只显示 ',
  mainFilterOnSuffix: ' 的指针链',
  mainFilterOff: '已关闭主模块过滤：显示全部模块',
  h5ggUndefined: 'h5gg 未定义',
  logPrefix: '[PointerChain]'
})
