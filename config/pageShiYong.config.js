/**
 * @file 实用页（PageShiYong）参数配置。
 * @description 包含坐标轮询、自动跑图、全局加速滑块范围、默认间隔与提示文案。
 */

/** 实用页配置。 */
export const PAGE_SHIYONG_CONFIG = Object.freeze({
  coordLoopIntervalMs: 500,
  coordLoopFirstDelayMs: 300,
  autoRunSliderMin: 0,
  autoRunSliderMax: 3,
  autoRunSliderStep: 0.1,
  autoRunDefaultIntervalSec: 1.0,
  speedSliderMin: 1,
  speedSliderMax: 10,
  speedSliderStep: 0.1,
  speedDefaultValue: 1.0,
  xihuoToastDelayMs: 1000,
  defaultDelaySec: 50,
  lockHeightRecommendText: '水试炼推荐70  火/风120  土130）'
})

/** 实用页提示文案。 */
export const PAGE_SHIYONG_TEXT = Object.freeze({
  promptAxisTitlePrefix: '修改 ',
  promptAxisTitleSuffix: ' 坐标（当前 ',
  promptAxisTitleEnd: '）',
  invalidNumber: '请输入有效数字',
  axisSuccessSuffix: ' 修改成功',
  axisFailed: '修改失败',
  confirmStartRunTitle: '开始跑图',
  confirmStartRunPrefix: '间隔 ',
  confirmStartRunSuffix: ' 秒，从晨岛开始',
  confirmStartRunConfirm: '开始',
  cancelText: '取消',
  autoRunStart: '开始跑图',
  autoRunContinue: '继续跑图',
  autoRunPause: '暂停跑图',
  autoRunStopLabel: '开始跑图',
  autoRunStopped: '已停止',
  autoRunFinished: '跑图完成',
  autoRunStartFailed: '启动失败: ',
  lockHeightLabel: '锁定高度',
  lockHeightOnPrefix: '锁定中 ',
  lockHeightClosedToast: '已关闭锁定',
  lockHeightPromptTitle: '输入需要锁定的高度(F32)，',
  lockHeightSuccessPrefix: '已锁定 ',
  lockHeightFailed: '锁定失败',
  xihuoSuccess: '已吸取烛火',
  xihuoFailed: '吸火失败'
})
