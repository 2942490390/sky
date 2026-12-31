/**
 * @file 地图点数据构建与查询。
 * @description
 * 用地图 ID 表、中文别名与传送点数据自动生成 `rycs_id`，并合并手写精确条目。
 * 数据源位于 `config/map.config.js` 与 `config/warpSpots.config.js`。
 */

import { subMapData } from '../../config/warpSpots.config.js'
import {
  ZH_ALIAS as zhAlias,
  MAP_ID_TO_NAME as mapIdToName,
  MANUAL_RYCS_ID as manualRycsId,
  MAP_POINT_FINDERS
} from '../../config/map.config.js'

/**
 * 用 mapIdToName + zhAlias + subMapData 自动生成 rycs_id。
 * @param {Object} [spots=subMapData] 传送点数据。
 * @returns {Record<string, {name: string, zh_name: string}>} 自动生成的映射表。
 */
export const buildRycsId = (spots = subMapData) => {
  const zhToI32 = {}
  for (const [i32, zh] of Object.entries(mapIdToName)) {
    zhToI32[zh] = i32
  }

  const rycs = {}
  for (const group of Object.values(spots)) {
    for (const spot of group.spots) {
      const stdZh = zhAlias[spot.name] || spot.name
      const i32 = zhToI32[stdZh]
      if (!i32) continue
      if (rycs[i32]) continue
      rycs[i32] = { name: spot.warpId, zh_name: stdZh }
    }
  }
  return rycs
}

/**
 * 获取地图点配置对象（查找特征 + 名称表 + 传送映射）。
 * @returns {{mapIdFinder: Object, warpCsdzFinder: Object, mapIdToName: Object, rycs_id: Object, zhAlias: Object}} 地图点配置。
 */
export const map_point = () => {
  return {
    mapIdFinder: MAP_POINT_FINDERS.mapIdFinder,
    warpCsdzFinder: MAP_POINT_FINDERS.warpCsdzFinder,
    mapIdToName,
    // 手写优先，自动生成补漏
    rycs_id: { ...buildRycsId(), ...manualRycsId },
    // 兜底用
    zhAlias
  }
}

export { mapIdToName, zhAlias }
