/**
 * @file 地图名 / 任意门字符串读取工具。
 * @description 从指定内存地址按字节读取，只接受字母、数字与下划线。
 */

/** 地图名字符最大读取长度。 */
const MAX_LEN = 32

/**
 * 判断字节是否为合法地图名字符（0-9 / A-Z / a-z / _）。
 * @param {number} b 字节值。
 * @returns {boolean} 是否合法。
 */
function isMapChar(b) {
  return (b >= 0x30 && b <= 0x39) ||
    (b >= 0x41 && b <= 0x5A) ||
    (b >= 0x61 && b <= 0x7A) ||
    b === 0x5F
}

/**
 * 从指定内存地址读取地图名称。
 * @param {string} addrStr 内存地址字符串，例如 `"0x12345678"`。
 * @param {number} [maxBytes=32] 最大读取字节数。
 * @returns {string} 读取到的地图名称；读取失败或环境缺失时返回空字符串。
 */
export function readMapName(addrStr, maxBytes = MAX_LEN) {
  if (typeof h5gg === 'undefined') return ''
  if (!addrStr) return ''

  let addr
  try {
    addr = BigInt(addrStr)
  } catch (e) {
    return ''
  }

  let out = ''
  for (let i = 0; i < maxBytes; i++) {
    let b
    try {
      b = Number(h5gg.getValue('0x' + (addr + BigInt(i)).toString(16), 'U8'))
    } catch (e) {
      break
    }
    if (!Number.isFinite(b)) break
    b &= 0xFF
    if (b === 0) break
    if (!isMapChar(b)) break
    out += String.fromCharCode(b)
  }
  return out
}
