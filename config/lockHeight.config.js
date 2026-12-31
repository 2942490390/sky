/**
 * @file 锁定高度参数配置。
 * @description 控制高度地址偏移、写入类型、循环间隔与默认值。
 */

/** 锁定高度配置。 */
export const LOCK_HEIGHT_CONFIG = Object.freeze({
  pointerKey: 'rwdz',
  offset: 4,
  type: 'F32',
  intervalMs: 30,
  addrKey: 'lockHeight',
  addrNote: 'rwdz + 4'
})
