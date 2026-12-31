/**
 * @file 指针链导入与稳定性验证参数配置。
 * @description 包含支持的文本格式标记、模块名、文件头校验与地址合法区间。
 */

/** 指针链导入配置。 */
export const POINTER_IMPORTER_CONFIG = Object.freeze({
  defaultModuleKey: 'Sky-iOS-Gold',
  requiredHeader: 'MemoryTool Pointer Export',
  headerSliceLength: 4096,
  pathMarker: 'Path:',
  seqPattern: /^\[(\d+)\]/,
  hexPattern: /^[0-9a-fA-F]+$/,
  hexPrefixPattern: /^0[xX]/,
  prefixedHexPattern: /^0[xX][0-9a-fA-F]+$/,
  addrMin: 0x100000000,
  addrMax: 0x200000000,
  verifyYieldMs: 0
})

/** 指针链导入日志文案。 */
export const POINTER_IMPORTER_TEXT = Object.freeze({
  skipVerifyLog: '[filterStableChains] 无 h5gg 环境，跳过验证，返回全部',
  skipVerifySuffix: ' 条'
})
