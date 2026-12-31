/**
 * @file 神龛 / 全动作发包（Submit 结构体）。
 * @description
 * 通过 Submit 结构体向游戏提交动作包，采用递归 setTimeout + 空闲检测 + 周期重解析，
 * 停止时只置标志不抢写，避免 native 崩溃。参数与动作清单来自 `config/packetSender.config.js`。
 */

import { showToast } from '@/utils/toast.js'
import { setAddr } from '../core/addressRegistry.js'
import {
  ARR_SHRINE,
  ARR_ALL_ACTIONS,
  PACKET_SENDER_CONFIG as CFG,
  PACKET_SENDER_TEXT as TEXT
} from '../../config/packetSender.config.js'

export { ARR_SHRINE, ARR_ALL_ACTIONS }

// ============================================================
// 内部工具
// ============================================================

/**
 * 将地址统一转换为正整数。
 * @private
 * @param {*} v 地址值。
 * @returns {number} 合法地址，否则 0。
 */
function toAddrNum(v) {
  if (v === null || v === undefined) return 0
  if (typeof v === 'bigint') return Number(v)
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}


/**
 * 显示自定义 toast。
 * @private
 * @param {string} msg 文案。
 * @returns {void}
 */
function toast(msg) {
  try {
    showToast(String(msg), CFG.toastDuration)
  } catch (e) {}
}

/**
 * 异步等待指定毫秒。
 * @private
 * @param {number} ms 毫秒。
 * @returns {Promise<void>} 等待完成。
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 地址是否可读（读一次 I32 不抛异常即视为可读）。
 * @private
 * @param {number} addr 地址。
 * @returns {boolean} 是否可读。
 */
function isReadable(addr) {
  const a = toAddrNum(addr)
  if (!a || a < CFG.minReadableAddr) return false
  try {
    h5gg.getValue('0x' + a.toString(16), CFG.readType)
    return true
  } catch (e) {
    return false
  }
}

/**
 * 将字符串按 ASCII 写入地址（最多 27 字节，尾部补 0，按 U32 写入 28 字节）。
 * @private
 * @param {number} addr 目标地址。
 * @param {string} str 字符串。
 * @returns {boolean} 是否成功。
 */
function writeStringBytes(addr, str) {
  const a = toAddrNum(addr)
  if (!a) return false
  try {
    const bytes = new Array(CFG.stringBlockSize).fill(0)
    for (let i = 0; i < str.length && i < CFG.stringMaxBytes; i++) bytes[i] = str.charCodeAt(i) & 0xFF
    for (let j = 0; j < CFG.stringBlockSize; j += CFG.stringWordSize) {
      const w = (bytes[j] | (bytes[j + 1] << 8) | (bytes[j + 2] << 16) | (bytes[j + 3] << 24)) >>> 0
      h5gg.setValue('0x' + (a + j).toString(16), w, CFG.stringWriteType)
    }
    return true
  } catch (e) {
    return false
  }
}

// ============================================================
// Submit 地址解析
// ============================================================
/** @type {number} Submit 结构地址缓存 */
let _submitCache = 0

/**
 * 解析 Submit 结构地址并上报注册表。
 * @private
 * @returns {Promise<number>} Submit 地址，失败返回 0。
 */
async function resolveSubmitAddr() {
  try {
    const mainBase = Number(h5gg.getRangesList(CFG.mainBaseKey)[0].start)
    if (!mainBase) return 0
    const L0 = Number(h5gg.getValue(mainBase + CFG.l0Offset, CFG.l0ReadType))
    if (!L0) return 0
    const P1 = Number(h5gg.getValue(L0 + CFG.p1Offset, CFG.l0ReadType))
    if (!P1) return 0
    const _a = Number(h5gg.getValue(P1 + CFG.submitAOffset, CFG.l0ReadType))
    if (!_a) return 0
    const _b = Number(h5gg.getValue(_a + CFG.submitBOffset, CFG.l0ReadType))
    if (!_b) return 0
    _submitCache = _b + CFG.submitCOffset
    setAddr(CFG.submitAddrKey, _submitCache, { type: 'BASE' })
    return _submitCache
  } catch (e) {
    return 0
  }
}

// ============================================================
// 发包核心
// ============================================================

/**
 * 提交一个包（先写指针与类型，清结果后置标志）。
 * @private
 * @param {number} addr 动作数据地址。
 * @param {number} [timeoutMs] 等待超时（毫秒）。
 * @returns {Promise<boolean>} 是否提交成功。
 */
async function submitPacket(addr, timeoutMs) {
  if (_batchStop) return false

  const submit = await resolveSubmitAddr()
  if (!submit) return false
  if (!addr || addr <= 0) return false

  // 空闲检测：+0 必须为 0（游戏未在提交）
  try {
    const busy = Number(h5gg.getValue('0x' + submit.toString(16), CFG.readType))
    if (busy !== 0) return false
  } catch (e) {
    return false
  }

  try {
    const lo = ((addr % 4294967296) + 4294967296) % 4294967296
    const hi = Math.floor(addr / 4294967296)
    h5gg.setValue('0x' + (submit + CFG.submitPtrLowOffset).toString(16), lo, CFG.pointerWriteType)
    h5gg.setValue('0x' + (submit + CFG.submitPtrHighOffset).toString(16), hi, CFG.pointerWriteType)
    h5gg.setValue('0x' + (addr + CFG.packetTypeOffset).toString(16), CFG.packetTypeValue, CFG.readType)
    h5gg.setValue('0x' + (submit + CFG.submitResultOffset).toString(16), 0, CFG.readType)
    h5gg.setValue('0x' + submit.toString(16), 1, CFG.readType)
  } catch (e) {
    return false
  }

  const t0 = Date.now()
  const TO = timeoutMs || CFG.defaultTimeoutMs
  while (true) {
    if (_batchStop) return false

    if ((Date.now() - t0) > TO) {
      try {
        h5gg.setValue('0x' + submit.toString(16), CFG.timeoutFlagValue, CFG.readType)
        h5gg.setValue('0x' + (submit + CFG.submitResultOffset).toString(16), CFG.timeoutResultValue, CFG.readType)
      } catch (e) {}
      return false
    }

    try {
      const r = Number(h5gg.getValue('0x' + (submit + CFG.submitResultOffset).toString(16), CFG.readType))
      if (r === CFG.resultDoneValue) return true
    } catch (e) {
      return false
    }

    await sleep(CFG.busyWaitMs)
  }
}

// ============================================================
// 批量发包状态
// ============================================================
/** @type {?ReturnType<typeof setTimeout>} 批量定时器 */
let _batchTimer = null
/** @type {boolean} 是否运行中 */
let _batchRunning = false
/** @type {boolean} 是否请求停止 */
let _batchStop = false
/** @type {boolean} 是否已结束（防重入） */
let _batchFinished = false
/** @type {string} 任务名 */
let _batchName = ''
/** @type {Array<{addr: number, writeFn?: Function}>} 任务项 */
let _batchItems = []
/** @type {number} 当前索引 */
let _batchIndex = 0
/** @type {number} 成功数量 */
let _batchOk = 0
/** @type {number} 失败数量 */
let _batchFail = 0
/** @type {number} 周期间隔 */
let _batchInterval = CFG.defaultIntervalMs
/** @type {?Function} 完成回调 */
let _batchOnDone = null
/** @type {'send'|'cooldown'} 当前阶段 */
let _batchPhase = 'send'
/** @type {number} 冷却剩余轮数 */
let _batchCooldown = 0
/** @type {number} 距上次重解析已发包数 */
let _batchSinceRefresh = 0

/**
 * 是否已有发包任务在运行。
 * @returns {boolean} 运行状态。
 */
export function isBatchRunning() {
  return _batchRunning
}

// ============================================================
// 批量发包控制
// ============================================================

/**
 * 启动批量发包任务。
 * @param {string} name 任务名。
 * @param {Array<{addr: number, writeFn?: Function}>} items 任务项。
 * @param {Function} [onDone] 完成回调 `(ok, fail, total) => void`。
 * @param {number} [interval] 周期间隔（毫秒）。
 * @returns {boolean} 是否启动成功。
 */
export function startPacketBatch(name, items, onDone, interval) {
  console.log('[batch] start:', name, 'items:', items.length, 'interval:', interval)
  if (_batchRunning) {
    toast(TEXT.batchRunning + _batchName)
    return false
  }
  _batchRunning = true
  _batchStop = false
  _batchFinished = false
  _batchName = name
  _batchItems = items
  _batchIndex = 0
  _batchOk = 0
  _batchFail = 0
  _batchInterval = interval || CFG.defaultBatchIntervalFallbackMs
  _batchOnDone = onDone
  _batchPhase = 'send'
  _batchCooldown = 0
  _batchSinceRefresh = 0
  schedule()

  console.log('[batch] 已启动:', name)
  return true
}

/**
 * 调度下一轮 tick。
 * @private
 * @returns {void}
 */
function schedule() {
  if (!_batchRunning || _batchStop) {
    doFinish()
    return
  }
  console.log('_batchInterval', _batchInterval)
  _batchTimer = setTimeout(tick, _batchInterval)
}

/**
 * 单轮发包调度。
 * @private
 * @returns {Promise<void>} 无返回值。
 */
async function tick() {
  if (!_batchRunning || _batchStop) {
    doFinish()
    return
  }

  try {
    if (_batchPhase === 'cooldown') {
      _batchCooldown--
      if (_batchCooldown > 0) {
        schedule()
        return
      }
      _batchPhase = 'send'
    }

    if (_batchSinceRefresh >= CFG.refreshEveryPackets) {
      _batchSinceRefresh = 0
      await resolveSubmitAddr()
      if (_batchStop) {
        doFinish()
        return
      }
    }

    if (_batchIndex >= _batchItems.length) {
      doFinish()
      return
    }

    const item = _batchItems[_batchIndex]
    if (item.writeFn) {
      const w = item.writeFn()
      if (w === false) {
        _batchFail++
        _batchIndex++
        schedule()
        return
      }
    }

    const ok = await submitPacket(item.addr, CFG.defaultTimeoutMs)

    if (_batchStop) {
      doFinish()
      return
    }

    if (ok) _batchOk++
    else _batchFail++
    _batchIndex++
    _batchSinceRefresh++

    _batchPhase = 'cooldown'
    _batchCooldown = CFG.cooldownTicks
    schedule()
  } catch (e) {
    if (_batchStop) {
      doFinish()
      return
    }
    _batchFail++
    _batchIndex++
    schedule()
  }
}

/**
 * 真正的结束逻辑（只由 tick / schedule 调用，用 _batchFinished 防重入）。
 * @private
 * @returns {void}
 */
function doFinish() {
  console.log('[batch] doFinish: running=', _batchRunning, 'stop=', _batchStop, 'finished=', _batchFinished, 'name=',
    _batchName, 'index=', _batchIndex, 'ok=', _batchOk, 'fail=', _batchFail)
  if (_batchFinished) return
  _batchFinished = true

  if (_batchTimer) {
    clearTimeout(_batchTimer)
    _batchTimer = null
  }

  const wasStop = _batchStop
  const ok = _batchOk
  const fail = _batchFail
  const total = _batchItems.length
  const onDone = _batchOnDone
  const name = _batchName

  _batchRunning = false
  _batchStop = false
  _batchItems = []
  _batchOnDone = null

  // 清理 Submit 残状态，写前确认地址可读，避免野指针导致 native 崩溃
  try {
    if (isReadable(_submitCache)) {
      h5gg.setValue('0x' + _submitCache.toString(16), CFG.finishFlagValue, CFG.readType)
      h5gg.setValue('0x' + (_submitCache + CFG.submitResultOffset).toString(16), CFG.finishResultValue, CFG.readType)
    }
  } catch (e) {}

  if (wasStop) {
    toast(TEXT.batchStopped + name)
  } else if (typeof onDone === 'function') {
    try {
      onDone(ok, fail, total)
    } catch (e) {}
  }
}

/**
 * 请求停止批量发包任务。
 * @returns {void}
 */
export function stopPacketBatch() {
  if (!_batchRunning) return
  _batchStop = true
  if (_batchTimer) {
    clearTimeout(_batchTimer)
    _batchTimer = null
  }

  setTimeout(() => {
    if (_batchRunning && _batchStop) {
      doFinish()
    }
  }, CFG.stopFinishDelayMs)
}

// ============================================================
// 业务封装
// ============================================================

/**
 * 启动神龛解包任务。
 * @returns {boolean} 任务是否成功启动。
 */
export function startShrineUnlock() {
  const shrineAddr = getShrineAddr()
  console.log('shrineAddr', shrineAddr ? '0x' + shrineAddr.toString(16) : '0')
  if (!shrineAddr) {
    toast(TEXT.shrineAddrMissing)
    return false
  }
  const names = ARR_SHRINE.filter(n => n.length <= CFG.stringMaxBytes)
  const items = names.map(nm => ({
    addr: shrineAddr,
    writeFn: () => writeStringBytes(shrineAddr + CFG.stringOffset, nm)
  }))
  return startPacketBatch(CFG.taskNameShrine, items, (ok, fail, total) => {
    toast(TEXT.shrineDonePrefix + ok + TEXT.shrineDoneMiddle + fail + TEXT.shrineDoneSuffix + total)
  }, CFG.shrineIntervalMs)
}

/**
 * 启动全动作发包任务。
 * @returns {boolean} 任务是否成功启动。
 */
export function startAllActions() {
  const xzdzAddr = getXZDZAddr()
  console.log('xzdzAddr', xzdzAddr ? '0x' + xzdzAddr.toString(16) : '0')
  toast((xzdzAddr ? '0x' + xzdzAddr.toString(16) : '0'))
  if (!xzdzAddr) {
    toast(TEXT.xzdzAddrMissing)
    return false
  }
  const names = ARR_ALL_ACTIONS
    .filter(n => n.length <= CFG.stringMaxBytes)
    .filter(n => !CFG.excludePrefixPattern.test(n))
  const items = names.map(nm => ({
    addr: xzdzAddr,
    writeFn: () => writeStringBytes(xzdzAddr + CFG.stringOffset, nm)
  }))
  return startPacketBatch(CFG.taskNameAllActions, items, (ok, fail, total) => {
    toast(TEXT.allActionsDonePrefix + ok + TEXT.allActionsDoneMiddle + fail + TEXT.allActionsDoneSuffix + total)
  }, CFG.allActionIntervalMs)
}

/**
 * 解析神龛结构地址。
 * @private
 * @returns {number} 神龛地址，失败返回 0。
 */
function getShrineAddr() {
  try {
    const mainBase = Number(h5gg.getRangesList(CFG.mainBaseKey)[0].start)
    const L0 = Number(h5gg.getValue(mainBase + CFG.l0Offset, CFG.l0ReadType))
    if (!L0) return 0
    const P1 = Number(h5gg.getValue(L0 + CFG.p1Offset, CFG.l0ReadType))
    if (!P1) return 0
    const v = Number(h5gg.getValue(P1 + CFG.shrineP1Offset, CFG.l0ReadType))
    if (!v) return 0
    const a = v + CFG.shrineOffset
    setAddr(CFG.shrineAddrKey, a, { type: 'BASE' })
    return a
  } catch (e) {
    return 0
  }
}

/**
 * 解析全动作结构地址。
 * @private
 * @returns {number} 全动作地址，失败返回 0。
 */
function getXZDZAddr() {
  try {
    const mainBase = Number(h5gg.getRangesList(CFG.mainBaseKey)[0].start)
    const L0 = Number(h5gg.getValue(mainBase + CFG.l0Offset, CFG.l0ReadType))
    if (!L0) return 0
    const P1 = Number(h5gg.getValue(L0 + CFG.p1Offset, CFG.l0ReadType))
    if (!P1) return 0
    const v = Number(h5gg.getValue(P1 + CFG.xzdzP1Offset, CFG.l0ReadType))
    if (!v) return 0
    setAddr(CFG.xzdzAddrKey, v, { type: 'BASE' })
    return v
  } catch (e) {
    return 0
  }
}
