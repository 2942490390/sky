/**
 * @file 原地页（PageYuanDi）参数配置。
 * @description 包含切图跑图路线、提示文案、原地光翼默认间隔与季节任务扫描参数。
 */

/**
 * 切图跑图路线，按顺序执行。
 * @type {ReadonlyArray<{warpId: string, name: string}>}
 */
export const PAGE_YUANDI_RUN_ROUTE = Object.freeze([
  // 晨岛
  { warpId: 'Dawn', name: '晨岛' },
  { warpId: 'DawnCave', name: '预言山谷' },
  { warpId: 'Dawn_TrialsWater', name: '水之试炼' },
  { warpId: 'Dawn_TrialsEarth', name: '土之试炼' },
  { warpId: 'Dawn_TrialsAir', name: '风之试炼' },
  { warpId: 'Dawn_TrialsFire', name: '火之试炼' },
  // 云野
  { warpId: 'Prairie_ButterflyFields', name: '云野一图' },
  { warpId: 'Prairie_Cave', name: '云野左图' },
  { warpId: 'Prairie_NestAndKeeper', name: '云野右图' },
  { warpId: 'Prairie_Island', name: '圣域群岛' },
  { warpId: 'Prairie_Village', name: '云野三塔' },
  { warpId: 'DayHubCave', name: '中央神坛' },
  { warpId: 'DayEnd', name: '云野神殿' },
  // 雨林
  { warpId: 'Rain', name: '雨林一图' },
  { warpId: 'Skyway', name: '风行网道' },
  { warpId: 'RainForest', name: '雨林二图' },
  { warpId: 'RainShelter', name: '雨林副本' },
  { warpId: 'Rain_Cave', name: '雨林副本洞穴' },
  { warpId: 'RainMid', name: '雨林水母图' },
  { warpId: 'RainEnd', name: '雨林神殿' },
  // 霞谷
  { warpId: 'Sunset', name: '霞谷一图' },
  { warpId: 'Sunset_Citadel', name: '霞光城' },
  { warpId: 'SunsetColosseum', name: '落日竞技场' },
  { warpId: 'SunsetEnd2', name: '霞谷神殿' },
  { warpId: 'SunsetVillage', name: '圆梦村' },
  { warpId: 'Sunset_YetiPark', name: '雪隐峰' },
  // 墓土
  { warpId: 'DuskStart', name: '墓土起点' },
  { warpId: 'Dusk', name: '墓土破庙' },
  { warpId: 'DuskOasis', name: '失落方舟' },
  { warpId: 'DuskGraveyard', name: '墓土龙图' },
  { warpId: 'Dusk_CrabField', name: '墓土沉船' },
  { warpId: 'DuskMid', name: '墓土古战场' },
  { warpId: 'DuskEnd', name: '墓土神殿' },
  // 禁阁
  { warpId: 'Night', name: '禁阁低层' },
  { warpId: 'Night2', name: '禁阁高层' },
  { warpId: 'NightEnd', name: '禁阁神殿' },
  { warpId: 'NightDesert', name: '星光沙漠' }
])

/** 原地页配置。 */
export const PAGE_YUANDI_CONFIG = Object.freeze({
  defaultDelaySec: 50,
  modalToastDuration: 1200,
  progressToastDuration: 800,
  seasonTaskFeatureI32: '27491',
  seasonTaskSearchFrom: '0x130000000',
  seasonTaskSearchTo: '0x170000000',
  seasonTaskEditValue: '0',
  seasonTaskEditType: 'I32'
})

/** 原地页提示文案。 */
export const PAGE_YUANDI_TEXT = Object.freeze({
  stopRunTitle: '停止跑图',
  stopRunContent: '是否停止当前的跑图任务？',
  stopRunConfirm: '停止',
  cancelText: '取消',
  stoppedRunToast: '已停止跑图',
  startRunTitle: '切图跑图',
  startRunContent: '将自动前往遇境，开启自燃、炸花，并按顺序传送吸火。是否开始？',
  startRunConfirm: '开始',
  runFinishToast: '跑图完成',
  runCancelledToast: '已中断跑图',
  runFailPrefix: '跑图失败: ',
  runStartPrefix: '开始跑图，共 ',
  runStartSuffix: ' 个点',
  wingRunningTitle: '原地光翼运行中',
  wingRunningContent: '是否停止当前任务？',
  wingStopConfirm: '停止',
  wingContinueCancel: '继续',
  wingStoppedToast: '已停止原地光翼',
  wingTitle: '原地光翼',
  wingPlaceholder: '默认50秒，可填5',
  wingDefaultContent: '50',
  wingStartPrefix: '开始，间隔 ',
  wingStartSuffix: ' 秒',
  wingCompletePrefix: '完成 ',
  wingStoppedPrefix: '已停止 ',
  wingPtrFailed: '指针链获取失败',
  wingAlreadyRunning: '已在运行中',
  seasonTaskToast: '快去领取'
})
