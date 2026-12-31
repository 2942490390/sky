/**
 * @file 邻近扫描器（NearbyScan）参数配置。
 * @description 包含类型字节大小、扫描批次、虚拟滚动参数、默认值与提示文案。
 */

/** 邻近扫描器配置。 */
export const NEARBY_SCAN_CONFIG = Object.freeze({
  typeSize: Object.freeze({ I8: 1, I16: 2, I32: 4, I64: 8, F32: 4, F64: 8 }),
  allTypes: Object.freeze(['I8', 'I16', 'I32', 'I64', 'F32', 'F64']),
  maxShift: 32,
  maxRender: 5000,
  permText: Object.freeze({ rw: '可读可写', ro: '只读', na: '不可访问' }),
  itemBaseHeight: 30,
  itemMtExtra: 18,
  overscan: 6,
  defaultType: 'I32',
  defaultShift: '20',
  defaultStatus: '就绪',
  defaultViewportHeight: 300,
  toastDurationMs: 1600,
  chunkSize: 8192,
  yieldEvery: 6,
  refreshChunk: 2000,
  probeTimeThreshold: 200000,
  floatTolerance: '0.001',
  defaultTol: 0.001,
  floatFixedDigits: 4,
  probeFloatDelta: 1.234,
  probeIntDelta: 1,
  viewportMeasureDelayMs: 100,
  shortAddrMax: 0n
})

/** 邻近扫描器提示文案。 */
export const NEARBY_SCAN_TEXT = Object.freeze({
  emptyAddr: '地址为空',
  invalidAddr: '地址非法',
  noMemoryAddr: '请填写内存地址',
  noTargetValue: '请填写目标数值',
  badAddrFormat: '地址格式错误',
  shiftRangePrefix: '指数范围0~',
  probeConfirm: '精确权限探测耗时较长，确定继续？',
  scanning: '扫描中·0%',
  scanErrorPrefix: '扫描出错: ',
  noRefresh: '没有可刷新的结果',
  refreshedPrefix: '已刷新 ',
  refreshedMiddle: ' 个地址 · ',
  noCopyData: '没有可复制的结果',
  noAssignValue: '请填写要赋的值',
  noChecked: '请先勾选要赋值的地址',
  floatInvalid: '浮点数值非法',
  intRequired: '请输入整数',
  assignDone: '赋值完成 · 成功 ',
  assignFail: ' · 失败 ',
  hitToastPrefix: '命中 ',
  hitToastSuffix: ' 个地址',
  readFail: '不可读',
  copied: '已复制',
  copyFailed: '复制失败'
})
