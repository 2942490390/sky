/**
 * @file 原地光翼核心流程。
 * @description 读取 `insituWing` 指针链地址，按光翼数据表顺序逐个写入光翼名与固定标志。
 */

import { getPtr, writeSafe, customDelay } from '../core/h5gg.js'
import { setAddr } from '../core/addressRegistry.js'
import { flattenWings } from '../../config/wingData.config.js'
import { IN_PLACE_CONFIG as CFG, IN_PLACE_TEXT } from '../../config/inPlace.config.js'

/** @type {boolean} 是否正在运行 */
let _running = false

/**
 * 是否正在执行原地光翼任务。
 * @returns {boolean} 运行状态。
 */
export function isInPlaceWingRunning() {
  return _running
}

/**
 * 请求停止原地光翼任务。
 * @returns {boolean} 之前是否正在运行。
 */
export function stopInPlaceWing() {
  const was = _running
  _running = false
  return was
}

/**
 * 向原地光翼结构体写入一个光翼名。
 * @private
 * @param {number} addr 结构体基址。
 * @param {string} wingName 光翼名（ASCII）。
 * @returns {void}
 */
function writeOneWing(addr, wingName) {
  const bytes = []
  for (let i = 0; i < wingName.length; i++) bytes.push(wingName.charCodeAt(i))

  writeSafe(addr, CFG.writeEnableValue, CFG.writeEnableType)
  for (let v = 0; v < CFG.nameBufferSize; v++) {
    writeSafe(addr + CFG.nameOffset + v, bytes[v] || 0, CFG.nameWriteType)
  }
  writeSafe(addr + CFG.tailOffsetA, CFG.tailValueA, CFG.tailTypeA)
  writeSafe(addr + CFG.tailOffsetB, CFG.tailValueB, CFG.tailTypeB)
}

/**
 * 开始原地光翼任务。
 * @param {Object} [opts={}] 选项。
 * @param {number} [opts.delaySec=50] 每个光翼写入间隔（秒）。
 * @param {(msg: string) => void} [opts.onProgress] 进度回调。
 * @param {() => boolean} [opts.isCancelled] 取消检测回调。
 * @returns {Promise<{ok: boolean, reason: string, written: number, total: number}>} 执行结果。
 */
export async function startInPlaceWing(opts = {}) {
  if (_running) {
    return { ok: false, reason: 'already-running', written: 0, total: 0 }
  }

  const delaySec = Number(opts.delaySec) > 0 ? Number(opts.delaySec) : CFG.defaultDelaySec
  const delayMs = delaySec * CFG.delayMsPerSec
  const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null
  const isCancelled = typeof opts.isCancelled === 'function'
    ? opts.isCancelled
    : () => !_running

  _running = true

  // 1. 获取指针链地址
  let addr = 0
  try {
    addr = await getPtr(CFG.pointerKey)
  } catch (e) {
    addr = 0
  }

  if (!addr || addr <= 0) {
    _running = false
    return { ok: false, reason: 'ptr-failed', written: 0, total: 0 }
  }

  // 2. 同步注册地址
  setAddr(CFG.addrKey, addr, { type: CFG.addrType, note: CFG.addrNote })

  const list = flattenWings()
  const total = list.length
  let written = 0
  let lastMapName = ''

  try {
    for (let i = 0; i < total; i++) {
      if (isCancelled()) {
        return { ok: false, reason: 'cancelled', written, total }
      }

      const item = list[i]

      if (item.mapName !== lastMapName) {
        lastMapName = item.mapName
        if (onProgress) onProgress(IN_PLACE_TEXT.mapPrefix + item.mapName)
      }

      if (onProgress) onProgress(item.wingName)

      // 先等待再写入，保持与原始流程相同的顺序
      await customDelay(delayMs)

      if (isCancelled()) {
        return { ok: false, reason: 'cancelled', written, total }
      }

      writeOneWing(addr, item.wingName)
      written++
    }
  } finally {
    _running = false
  }

  return { ok: true, reason: 'done', written, total }
}
