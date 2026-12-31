/**
 * @file H5GG 运行时适配参数。
 * @description
 * 集中维护主模块名、内存读写类型、搜索区间与兼容兜底提示。
 * 游戏版本更新导致模块名或地址读取方式变化时，只需要调整本文件。
 */

/**
 * H5GG 核心参数配置。
 * @typedef {Object} H5ggConfig
 * @property {string} mainModuleName 主模块名称（用于 getRangesList 定位）。
 * @property {string} mobileModuleKeyword 移动端模块模糊匹配关键字。
 * @property {string} pointerReadType 指针解引用时使用的读取类型。
 * @property {string} pointerWriteType 地址写入时使用的默认类型。
 * @property {string} hexPrefix 十六进制地址前缀。
 * @property {string} missingEnvToast 未检测到 H5GG 环境时的提示文案。
 * @property {string} mapNameReadType 地图名字符串读取类型。
 * @property {number} defaultPointerBase 地址转十六进制时的默认基数。
 */
export const H5GG_CONFIG = Object.freeze({
  mainModuleName: 'Sky-iOS-Gold',
  mobileModuleKeyword: 'Sky-iOS-Gold',
  pointerReadType: 'U64',
  pointerWriteType: 'U64',
  hexPrefix: '0x',
  missingEnvToast: '未检测到 H5GG 环境',
  mapNameReadType: 'STR',
  defaultPointerBase: 16
})

/**
 * H5GG 环境缺失时的兜底实现清单。
 * @type {Readonly<Record<string, Function>>}
 */
export const H5GG_FALLBACK_METHODS = Object.freeze({
  getRangesList: () => [],
  getValue: () => 0,
  setValue: () => {},
  clearResults: () => {},
  searchNumber: () => {},
  searchNearby: () => {},
  editAll: () => {},
  getResults: () => [],
  getResultsCount: () => 0,
  require: () => {}
})
