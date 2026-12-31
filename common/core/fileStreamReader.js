/**
 * @file H5 端流式读取 File 对象的工具。
 * @description 优先使用 `File.stream()`，不支持时降级为 `FileReader + slice` 分片读取。
 */

import { FILE_READER_CONFIG } from '../../config/app.config.js'

/**
 * 流式读取 File 内容（分片、带进度、异步）。
 * @param {File} file 浏览器原生 File 对象。
 * @param {Function} [onProgress] 进度回调 `(readBytes, totalBytes) => void`。
 * @param {number} [chunkSize=65536] 每片字节数。
 * @returns {Promise<string>} 文件文本内容。
 */
export function readFileStream(file, onProgress, chunkSize = FILE_READER_CONFIG.defaultChunkSize) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('file 为空'))
      return
    }

    const total = file.size || 0

    if (typeof file.stream === 'function' && typeof TextDecoder !== 'undefined') {
      const reader = file.stream().getReader()
      const decoder = new TextDecoder(FILE_READER_CONFIG.utf8Encoding)
      let text = ''
      let read = 0

      /**
       * 递归读取流分片。
       * @returns {void}
       */
      function pump() {
        reader.read().then(({ done, value }) => {
          if (done) {
            // flush 尾部残留字节
            text += decoder.decode()
            if (onProgress) onProgress(read, total || read)
            resolve(text)
            return
          }
          read += value.byteLength
          text += decoder.decode(value, { stream: true })
          if (onProgress) onProgress(read, total || read)
          pump()
        }).catch(reject)
      }
      pump()
      return
    }

    const reader = new FileReader()
    let offset = 0
    let text = ''

    reader.onload = (e) => {
      text += e.target.result
      offset += chunkSize
      if (onProgress) onProgress(Math.min(offset, total), total)
      if (offset < total) {
        readNext()
      } else {
        resolve(text)
      }
    }
    reader.onerror = () => reject(reader.error || new Error('FileReader error'))

    /**
     * 读取下一分片。
     * @returns {void}
     */
    function readNext() {
      const slice = file.slice(offset, Math.min(offset + chunkSize, total))
      reader.readAsText(slice, FILE_READER_CONFIG.utf8Encoding)
    }
    readNext()
  })
}

/**
 * 使用 FileReader 一次性读取 ArrayBuffer（小文件兜底）。
 * @param {File} file 文件对象。
 * @returns {Promise<ArrayBuffer>} 文件二进制内容。
 */
export function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error || new Error('FileReader error'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * 从 uni.chooseFile 等返回的 tempFile 中提取 File 对象（兼容不同版本）。
 * @param {Object} tempFile 文件包装对象。
 * @returns {File|null} 提取到的 File；无法提取时返回 null（由调用方走 fetch 分支）。
 */
export function extractFile(tempFile) {
  if (!tempFile) return null

  // 不依赖 instanceof，跨 iframe 时更稳定
  const isFileLike = (value) => value && typeof value === 'object' &&
    typeof value.size === 'number' && typeof value.slice === 'function' &&
    typeof value.name === 'string'
  if (isFileLike(tempFile)) return tempFile
  if (isFileLike(tempFile.file)) return tempFile.file
  if (isFileLike(tempFile.raw)) return tempFile.raw
  if (isFileLike(tempFile.originFileObj)) return tempFile.originFileObj

  return null
}
