/**
 * @file 娱乐页及其子分组（RoleGroup / EngineGroup / AbilityGroup）参数配置。
 * @description 包含滑块范围、默认值、初始化延迟、弹窗尺寸与 toast 文案。
 */

/** 娱乐页配置。 */
export const YULE_CONFIG = Object.freeze({
  bigJump: Object.freeze({ min: 1, max: 20, step: 0.1, default: 1 }),
  glow: Object.freeze({ min: 1.0, max: 1000, default: 1.0 }),
  brightness: Object.freeze({ min: 0.300537, max: 400, step: 0.1, default: 0.3 }),
  shieldPlayerCount: 8,
  magicSlotTotal: 9,
  initDelayMs: 30,
  toastShortDuration: 800,
  toastNormalDuration: 1000,
  toastLongDuration: 1200,
  promptDefaultValue: '0',
  promptTitleWing: '请输入光翼数量(I32)',
  promptTitleBurst: '请输入要写入的I32数值：',
  promptTitleHeight: '设置高度',
  shieldDefaultTab: 'one',
  magicDefaultTab: 'func',
  magicFirstOpenSlot: 1,
  magicSlotKeys: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]),
  devListStartIndex: 7,
  shieldPanelPlayers: 8
})

/** 娱乐页提示文案。 */
export const YULE_TEXT = Object.freeze({
  copiedPrefix: '已复制 ',
  invalidNumber: '请输入有效数字',
  wingSuccess: '光翼设置成功',
  wingFailed: '光翼设置失败',
  burstSuccess: '炸翼已写入',
  burstFailed: '炸翼写入失败',
  wyFailed: '无翼设置失败',
  flyFailed: '一飞冲天失败',
  shieldNotInit: '能量盾未初始化，无地址',
  magicNotInit: '魔法未初始化，无地址',
  addressInvalid: '地址无效',
  needInit: '请先初始化',
  initSuccess: '初始化成功',
  initFailed: '初始化失败',
  operationFailed: '操作失败',
  allEnabled: '已全部开启',
  allDisabled: '已全部关闭',
  allMagicClosed: '已全部关闭'
})
