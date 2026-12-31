/**
 * @file 原地光翼与切图跑图参数配置。
 * @description
 * 包括原地光翼结构体写入值、默认间隔、切图跑图各阶段等待时间与进度文案。
 */

/** 原地光翼写入与流程参数。 */
export const IN_PLACE_CONFIG = Object.freeze({
  pointerKey: 'insituWing',
  addrKey: 'insituWing',
  addrType: 'BASE',
  addrNote: '原地光翼结构体',
  defaultDelaySec: 50,
  delayMsPerSec: 1000,
  writeEnableValue: 257,
  writeEnableType: 'I32',
  nameOffset: 16,
  nameBufferSize: 32,
  nameWriteType: 'I8',
  tailOffsetA: 88,
  tailValueA: 8,
  tailTypeA: 'I32',
  tailOffsetB: 136,
  tailValueB: 65793,
  tailTypeB: 'I32'
})

/** 切图跑图（大地图自动跑）参数。 */
export const AUTO_RUN_MAP_CONFIG = Object.freeze({
  returnHomeCode: 'CandleSpace',
  returnHomeDelayMs: 1000,
  assistDelayMs: 2000,
  failDelayMs: 2000,
  mapLoadDelayMs: 3000,
  xihuoDelayMs: 8000,
  toastReturnHome: '准备回遇境...',
  toastAssist: '开启自燃与炸花...',
  toastWarpPrefix: '传送至: ',
  toastXihuoPrefix: '开始吸取烛火: ',
  toastXihuoNoneSuffix: ' 没有找到可吸的烛火',
  toastStartPrefix: '开始跑图，共 ',
  toastStartSuffix: ' 个点',
  logPrefix: '[AutoRun]'
})

/** 原地光翼进度文案。 */
export const IN_PLACE_TEXT = Object.freeze({
  mapPrefix: '地图：'
})
