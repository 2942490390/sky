/**
 * @file 版本检查 Worker。
 * @description 在 Worker 线程中定时拉取入口 JS 并比较 hash，检测到更新后通知主线程并停止轮询。
 */

/** @type {string} 入口 JS 地址 */
let ENTRY_JS_URL = ''
/** @type {number} 检查间隔（毫秒） */
let CHECK_INTERVAL = 30 * 1000
/** @type {?string} 当前记录的 hash */
let currentHash = null
/** @type {?ReturnType<typeof setInterval>} 轮询定时器 */
let timer = null

/**
 * 计算字符串的 32 位简单 hash。
 * @param {string} str 输入字符串。
 * @returns {string} 十六进制 hash。
 */
function simpleHash(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash |= 0
  }
  return (hash >>> 0).toString(16)
}

/**
 * 拉取 JS 内容并计算 hash（跳过缓存）。
 * @param {string} url 脚本地址。
 * @returns {Promise<string|null>} hash 值，请求失败返回 null。
 */
async function fetchHash(url) {
  try {
    const res = await fetch(url + '?t=' + Date.now(), {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' }
    })
    if (!res.ok) return null
    const text = await res.text()
    return simpleHash(text)
  } catch (e) {
    return null
  }
}

/**
 * 执行一次版本检测。
 * @returns {Promise<void>} 无返回值。
 */
async function checkOnce() {
  if (!ENTRY_JS_URL) return
  const newHash = await fetchHash(ENTRY_JS_URL)
  if (!newHash) return

  if (currentHash === null) {
    currentHash = newHash
    self.postMessage({ type: 'init', hash: newHash })
    return
  }

  if (newHash !== currentHash) {
    self.postMessage({
      type: 'changed',
      oldHash: currentHash,
      newHash: newHash
    })
    currentHash = newHash
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

/**
 * 启动版本检测（首次延迟 5 秒）。
 * @returns {void}
 */
function start() {
  if (timer) clearInterval(timer)
  setTimeout(() => {
    checkOnce()
    timer = setInterval(checkOnce, CHECK_INTERVAL)
  }, 5000)
}

/**
 * 停止版本检测。
 * @returns {void}
 */
function stop() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

self.onmessage = (e) => {
  const msg = e.data
  if (!msg || !msg.type) return

  switch (msg.type) {
    case 'start':
      ENTRY_JS_URL = msg.url || ''
      CHECK_INTERVAL = msg.interval || 30 * 1000
      start()
      break
    case 'stop':
      stop()
      break
    case 'checkNow':
      checkOnce()
      break
  }
}
