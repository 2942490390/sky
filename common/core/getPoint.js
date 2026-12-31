/**
 * @file 指针链配置读取入口。
 * @description 对 offsetsStore 的轻量封装，供 h5gg 延迟加载当前生效的偏移表。
 */

import { loadOffsets } from './offsetsStore.js'

/**
 * 获取当前生效的偏移配置。
 * @returns {Object} 偏移配置对象。
 */
export const point = () => loadOffsets()
