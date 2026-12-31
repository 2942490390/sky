/**
 * @file h5gg 环境下读取本地文件（支持 file:// 路径）的分片异步读取工具。
 */

import { FILE_READER_CONFIG } from '../../config/app.config.js'

/**
 * 使用 XHR 读取文本文件（fetch 不可用或失败时的兜底）。
 * @private
 * @param {string} url 完整 URL（含 file:// 协议）。
 * @param {Function} [onProgress] 进度回调 `(readBytes, totalBytes) => void`。
 * @returns {Promise<string>} 文件文本内容。
 */
function xhrRead(url, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', url, true)
    xhr.responseType = 'text'
    xhr.onprogress = (e) => {
      if (onProgress && e.lengthComputable) {
        onProgress(e.loaded, e.total)
      }
    }
    xhr.onload = () => {
      if (xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300)) {
        resolve(xhr.responseText)
      } else {
        reject(new Error('XHR status ' + xhr.status))
      }
    }
    xhr.onerror = () => reject(new Error('XHR error'))
    xhr.send()
  })
}

/**
 * 读取文件内容（分片、异步、带进度）。
 * @param {string} filePath h5gg.pickScriptFile 返回的路径，例如 `/var/.../xxx.txt`。
 * @param {Function} [onProgress] 进度回调 `(readBytes, totalBytes) => void`。
 * @returns {Promise<string>} 文件文本内容。
 */
export function readFileByPath(filePath, onProgress) {
  return new Promise((resolve, reject) => {
    let url = filePath
    if (!FILE_READER_CONFIG.filePathSchemePattern.test(url)) {
      url = FILE_READER_CONFIG.fileProtocolPrefix + url
    }

    if (typeof fetch === 'function') {
      fetch(url)
        .then(resp => {
          if (!resp.ok) throw new Error('HTTP ' + resp.status)
          const total = Number(resp.headers.get('Content-Length')) || 0
          if (!resp.body || typeof resp.body.getReader !== 'function') {
            return resp.text()
          }
          const reader = resp.body.getReader()
          const decoder = new TextDecoder(FILE_READER_CONFIG.utf8Encoding)
          let text = ''
          let read = 0

          /**
           * 递归读取下一分片。
           * @returns {Promise<string>} 累计文本。
           */
          function pump() {
            return reader.read().then(({ done, value }) => {
              if (done) return text
              text += decoder.decode(value, { stream: true })
              read += value.length
              if (onProgress) onProgress(read, total || read)
              return pump()
            })
          }
          return pump()
        })
        .then(text => resolve(text))
        .catch(err => {
          // fetch 失败时退回 XHR
          xhrRead(url, onProgress).then(resolve).catch(reject)
        })
      return
    }

    xhrRead(url, onProgress).then(resolve).catch(reject)
  })
}
