/**
 * @file 神龛 / 全动作发包参数配置。
 * @description
 * 包含 Submit 结构指针链、发包时序、冷却、刷新频率、字符串长度与动作名单。
 * 数据表沿用原项目清单，调整时可只改本文件。
 */

/** 神龛解锁动作（传送点名称）清单。 */
export const ARR_SHRINE = Object.freeze([
  'CandleSpace', 'StormLight', 'Dawn_Start', 'Dawn', 'Dawn_Shrine', 'Dawn_Plateau',
  'DawnCave', 'Dawn_TrialsAir', 'Dawn_TrialsEarth', 'Dawn_TrialsFire', 'Dawn_TrialsWater',
  'Prairie_ButterflyFields_Town', 'Prairie_ButterflyFields', 'Prairie_Cave', 'Prairie_Village',
  'DayHubCave', 'Prairie_NestAndKeeper', 'Prairie_Island', 'Prairie_Village_Shrine',
  'Rain_Town', 'Rain', 'Skyway', 'Rain_BaseCamp', 'RainForest', 'RainShelter',
  'Rain_Cave', 'RainMid', 'RainEnd', 'RainEnd_Pond', 'Sunset_Town', 'Sunset',
  'Sunset_Citadel', 'Sunset_FlyRace', 'SunsetRace', 'SunsetColosseum', 'SunsetVillage',
  'SunsetVillage_MusicShop', 'Sunset_Theater', 'Sunset_YetiPark', 'DuskStart', 'Dusk',
  'DuskGraveyard', 'Dusk_CrabField', 'DuskMid', 'DuskEnd', 'DuskOasis', 'Dusk_Triangle',
  'Night', 'NightArchive', 'Night_ThirdFloor', 'Night2', 'Night2_SecondFloor',
  'NightDesert', 'TGCOffice', 'StormStart', 'Storm', 'StormEnd', 'CandleSpaceEnd'
])

/** 全动作发包动作清单。 */
export const ARR_ALL_ACTIONS = Object.freeze([
  'frustration', 'slowwalk', 'bask', 'draw', 'balltrick', 'breakdance', 'approve',
  'write', 'come', 'nothanks', 'point', 'yawn', 'wave', 'butterfly', 'laugh', 'bird',
  'thumbsup', 'wipe', 'beacon', 'ohno', 'cry', 'shy', 'seek', 'cold', 'sorry', 'pout',
  'whale', 'strong', 'bow', 'backflip', 'proud', 'cheer', 'handstand', 'manta',
  'lookaround', 'salute', 'scared', 'brave', 'die', 'sneaky', 'force', 'float', 'ghost',
  'love', 'pray', 'sass', 'salutation', 'sarcastic', 'joy', 'acknowledge', 'kungfu',
  'doublefive', 'lazycool', 'tripleaxel', 'crabvoice', 'shh', 'carry', 'celebrate',
  'loopdance', 'sparkler', 'wise', 'dontgo', 'hairtousle', 'dance', 'juggle', 'kiss',
  'welcome', 'respect', 'think', 'nod', 'scare', 'playfight', 'shrug', 'crabwalk',
  'doze', 'jelly', 'timid', 'rally', 'grumpy', 'gratitude', 'bellyscratch', 'deepbreath',
  'dustoff', 'balance', 'chestpound', 'peek', 'spintrick', 'bearhug', 'showdance', 'eww',
  'chuckle', 'marching', 'tsktsk', 'bubbles', 'facepalm', 'beckon', 'gloat', 'stretch',
  'slouch', 'sneeze', 'scheme', 'voila', 'pointup', 'babymanta', 'nerdy', 'anxious',
  'wait', 'ouch', 'evillaugh', 'headbob', 'duetdance', 'handshake', 'awww',
  'darkvoidspace02', 'darkvoidspace01', 'lightvoidspace01', 'lightvoidspace02',
  'armwave', 'raisetheroof', 'twirl', 'rhythmicclap', 'conduct', 'silentclap', 'skip',
  'plead', 'tiptoe', 'grief', 'injured', 'hackysack', 'roll', 'mope', 'pullup',
  'sidehug', 'jollydance', 'windpose', 'nightbird',
  'ap20_haberdasher', 'ap20_cobbler', 'ap20_modiste', 'ap20_lapidary',
  'whistle', 'muscle', 'princesscarry', 'floatdance',
  'ap22_carpenter', 'ap22_upholsterer', 'ap22_weaver', 'ap22_mason',
  'ap23_pianist_stage01', 'ap23_cello_stage01', 'ap23_pianist_stage02', 'ap23_cello_stage02',
  'ap23_instrument_shop', 'ap24_home', 'ap24_friend', 'ap24_wanderer', 'ap24_family',
  'hearthands', 'cartwheel', 'hypedance',
  'ap26_cousin', 'ap26_mourner', 'ap26_lumberjack', 'ap26_future',
  'amazed', 'cough', 'manatee', 'guard',
  'ap27_caretaker', 'ap27_oldman', 'ap27_memory1', 'ap27_memory2',
  'ap27_memory3', 'ap27_memory4',
  'flag', 'airplanearms', 'jellydance', 'dizzy', 'lighthorn',
  'revolvingdance', 'cuteclap', 'secrethandshake', 'whisper', 'duetbownfc'
])

/** 发包核心配置。 */
export const PACKET_SENDER_CONFIG = Object.freeze({
  mainBaseKey: 0,
  l0Offset: 0x48E06D0,
  l0ReadType: 'I64',
  p1Offset: 0x7ED0,
  submitAOffset: 0xB8,
  submitBOffset: 0x60,
  submitCOffset: 0x2005E8,
  submitFlagOffset: 0,
  submitResultOffset: 4,
  submitPtrLowOffset: 8,
  submitPtrHighOffset: 12,
  packetTypeOffset: 12,
  packetTypeValue: 2,
  busyWaitMs: 5,
  defaultTimeoutMs: 800,
  timeoutFlagValue: 2,
  timeoutResultValue: 31,
  finishFlagValue: 2,
  finishResultValue: 31,
  resultDoneValue: 1,
  refreshEveryPackets: 10,
  defaultIntervalMs: 150,
  defaultBatchIntervalFallbackMs: 1000,
  cooldownTicks: 2,
  stopFinishDelayMs: 80,
  minReadableAddr: 0x100000000,
  readType: 'I32',
  pointerWriteType: 'U32',
  stringOffset: 0x68,
  stringBlockSize: 28,
  stringMaxBytes: 27,
  stringWordSize: 4,
  stringWriteType: 'U32',
  shrineP1Offset: 0x10,
  shrineOffset: 0xD0,
  xzdzP1Offset: 0x80,
  shrineAddrKey: 'shrineAddr',
  xzdzAddrKey: 'xzdzAddr',
  submitAddrKey: 'submitAddr',
  shrineActionPrefix: '神龛',
  allActionPrefix: '全动作',
  shrineIntervalMs: 2000,
  allActionIntervalMs: 2000,
  excludePrefixPattern: /^ap\d+_/,
  toastDuration: 2000,
  maxNameLength: 27,
  taskNameShrine: '神龛',
  taskNameAllActions: '全动作'
})

/** 发包模块提示文案。 */
export const PACKET_SENDER_TEXT = Object.freeze({
  batchRunning: '已有任务进行中: ',
  batchStopped: '已停止: ',
  shrineAddrMissing: '神龛：地址未找到（请先确保游戏已加载）',
  xzdzAddrMissing: '全动作：地址未找到（请先确保游戏已加载）',
  shrineDonePrefix: '神龛完成: 成功',
  shrineDoneMiddle: ' 失败',
  shrineDoneSuffix: ' / 共',
  allActionsDonePrefix: '全动作完成: 成功',
  allActionsDoneMiddle: ' 失败',
  allActionsDoneSuffix: ' / 共'
})
