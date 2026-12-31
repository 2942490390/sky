/**
 * @file 设置页（PageSettings）参数配置。
 * @description 包含指针链列表滚动、导入验证上限、进度节流、高亮时长与提示文案。
 */

/** 设置页配置。 */
export const PAGE_SETTINGS_CONFIG = Object.freeze({
  defaultListHeight: 300,
  listHeightOffset: 80,
  listHeightMin: 100,
  maxChain: 6,
  scrollPaddingTop: 8,
  scrollSettleDelayMs: 350,
  scrollAutoDelayMs: 30,
  focusRestoreDelayMs: 30,
  focusRestoreRetryMs: 100,
  focusRestoreRetryAgainMs: 200,
  observerMaxScrollDiff: 2,
  maxVerifyCount: 50,
  progressThrottleMs: 80,
  progressReadMaxPercent: 30,
  progressVerifyStartPercent: 40,
  progressVerifySpanPercent: 55,
  verifyFinishDelayMs: 200,
  highlightPasteMs: 1200,
  highlightImportMs: 1500,
  mountedMeasureDelayMs: 100,
  readChunkSize: 64 * 1024,
  fileAccept: '.txt,text/plain',
  pasteMaxLength: 512,
  defaultBase: '0x0',
  defaultChainValue: '0x0',
  emptyChainCount: 1
})

/** 设置页提示文案。 */
export const PAGE_SETTINGS_TEXT = Object.freeze({
  maxChainPrefix: '最多 ',
  maxChainSuffix: ' 级偏移',
  saveNoKeyPrefix: '第 ',
  saveNoKeySuffix: ' 项未选择功能',
  saveDuplicatePrefix: '功能 ',
  saveDuplicateSuffix: ' 重复',
  saveInvalidBasePrefix: '基址 ',
  saveInvalidBaseSuffix: ' 无效',
  saveSuccess: '保存成功',
  saveFailed: '保存失败',
  resetTitle: '恢复默认',
  resetContent: '确定要恢复默认配置吗？当前配置会被覆盖。',
  resetSuccess: '已恢复默认',
  copiedJs: '已复制到剪贴板',
  noFunction: '没有可选功能',
  unsupportedFilePicker: '当前环境不支持文件选择',
  parseEmpty: '未找到可解析的指针链\n支持 MemoryTool 导出 / Sky-iOS-Gold+0x... 行',
  parseEmptyDuration: 3500,
  verifyFailedToastPrefix: '可用 ',
  verifyFailedToastMiddle: ' / ',
  verifyFailedToastSuffix: ' 条',
  noStableChains: '没有可用的指针链（全部断裂）',
  noStableChainsDuration: 3000,
  importFailedPrefix: '导入失败：',
  importFailedDuration: 3000,
  importApplied: '已导入，请点「保存配置」生效',
  importAppliedDuration: 2000,
  formatError: '格式错误',
  replaced: '已替换',
  offsetsUpdatedTitle: '指针链已更新',
  offsetsUpdatedContent: '检测到新版本的指针链配置，是否使用新版本？\n\n选「是」：使用新版本（覆盖本地）\n选「否」：继续使用本地配置',
  offsetsUpdatedConfirm: '是',
  offsetsUpdatedCancel: '否',
  useNewConfig: '已使用新版本',
  keepLocalConfig: '继续使用本地配置',
  loadingPrepare: '准备中 0%',
  loadingReadingPrefix: '读取中',
  loadingIdentify: '识别文件格式 30%',
  loadingParsing: '解析中 35%',
  loadingParsingDonePrefix: '解析完成 共',
  loadingParsingDoneMiddle: '条 / 验证',
  loadingParsingDoneSuffix: '条 40%',
  loadingVerifyPrefix: '验证',
  loadingVerifyDonePrefix: '完成 100%',
  verifyPassed: '✓',
  verifyFailed: '✗'
})

/** 设置页日志前缀。 */
export const PAGE_SETTINGS_LOG = Object.freeze({
  pickedFile: '[handlePickedFile]',
  readByStream: '用 File 对象流式读取',
  readByPath: '用路径读取',
  readDone: '读取完成，长度:',
  headerInfo: '文件头信息:',
  parsedCount: '解析出原始条目:',
  verifyPickPrefix: '取前',
  verifyPickMiddle: '条验证（总共',
  verifyPickEnd: '条）',
  verifiedCount: '验证通过:',
  failed: '失败'
})
