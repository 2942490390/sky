/**
 * @file 功能模块统一缓存清理入口。
 * @description `h5gg.clearAllAddrCache()` 通过本文件清理各业务模块的地址缓存。
 */

import { clearEnergyCaches } from './energy.js'
import { clearBurnBloomCaches } from './burnBloom.js'
import { clearWingCaches } from './wing.js'
import { clearWarpCaches } from './warp.js'

/**
 * 清理所有功能模块的地址缓存。
 * @returns {void}
 */
export function clearFeatureCaches() {
  clearEnergyCaches()
  clearBurnBloomCaches()
  clearWingCaches()
  clearWarpCaches()
}
