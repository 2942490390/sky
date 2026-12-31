/**
 * @file 娱乐功能参数配置。
 * @description
 * 包括循环写入功能、分片批写功能、即时写入功能与全局离线的全部参数。
 * 每个功能的 key、写入值、类型、间隔、分片、偏移与失败提示均可在此调整。
 */

/** 娱乐模块通用循环配置。 */
export const ENTERTAINMENT_LOOP_CONFIG = Object.freeze({
  defaultIntervalMs: 100,
  failRetryMinMs: 500,
  maxFailCount: 10,
  toastDuration: 1500
})

/** 循环写功能配置表（key 或 addrFn 取址）。 */
export const ENTERTAINMENT_WRITE_LOOPS = Object.freeze({
  energyV2: {
    key: 'energy',
    value: 14,
    type: 'F32',
    interval: 100,
    failToast: '无限能量：地址未找到'
  },
  invisible: {
    key: 'ysaring',
    value: 0,
    type: 'F32',
    interval: 100,
    failToast: '隐身：地址未找到'
  },
  noWingGuard: {
    key: 'noWingGuard',
    value: 0,
    type: 'I32',
    interval: 100,
    failToast: '守护无翼：地址未找到'
  },
  krill: {
    moduleOffset: 0x54BB8F8,
    setKey: 'krill',
    value: 0,
    type: 'I32',
    interval: 100,
    setAddrType: 'I32',
    failToast: '无视冥龙：地址未找到'
  },
  antiReport: {
    moduleOffset: 0x50453DC,
    setKey: 'antiReport',
    value: 257,
    type: 'I32',
    interval: 100,
    failToast: '防举报：地址未找到'
  },
  friendTree: {
    moduleOffset: 0x532F3D0,
    setKey: 'friendTree',
    value: 256,
    type: 'I32',
    interval: 100,
    failToast: '解锁好友树：地址未找到'
  }
})

/** 分片批写功能配置。 */
export const ENTERTAINMENT_BATCH_LOOPS = Object.freeze({
  ignite: {
    key: 'autoIgnite',
    value: 1,
    type: 'F32',
    total: 1591,
    step: 464,
    slice: 32,
    interval: 120,
    failToast: '燃烧弹：地址未找到'
  },
  wall: {
    key: 'fq',
    value: 0,
    type: 'F32',
    total: 60,
    step: 2096,
    slice: 4,
    interval: 150,
    failToast: '去风墙：地址未找到'
  }
})

/** 跳过动画配置。 */
export const SKIP_ANIM_CONFIG = Object.freeze({
  moduleOffset: 0x579CB00,
  addrKey: 'skipAnim',
  onValue: 1,
  offValue: 0,
  type: 'I32',
  failToast: '跳过动画：地址未找到'
})

/** 无限烟花（V2）配置。 */
export const FIREWORK_V2_CONFIG = Object.freeze({
  outfitKey: 'outfit',
  wxyhaKey: 'wxyha',
  outfitOffset: 0x20,
  outfitMagic: -1014213802,
  wxyhaValue: 5000,
  wxyhaOffset: 4,
  writeType: 'I32',
  failToast: '无限烟花：地址未找到',
  successToast: '无限烟花开启成功\n被举报会封号!'
})

/** 全局离线配置。 */
export const GLOBAL_OFFLINE_CONFIG = Object.freeze({
  key: 'offline',
  addrKey: 'offline',
  onMainValue: 28014,
  offMainValue: 28015,
  mainType: 'F32',
  offMainType: 'I32',
  extraOffsetA: 0x74,
  extraValue: 256,
  extraOffsetB: -0xCC,
  onExtraBValue: 4,
  offExtraBValue: 3,
  extraType: 'I32',
  delayMs: 100,
  failToast: '全局离线：地址未找到'
})
