/**
 * @file uni-app Promise 适配拦截器。
 * @description 将旧版回调式 API 返回的数组结果转换为 Promise 的 resolve / reject 形式。
 */

uni.addInterceptor({
  /**
   * 拦截返回值，把 thenable 结果转换为 Promise。
   * @param {*} res 原始返回值。
   * @returns {*} 原值或转换后的 Promise。
   */
  returnValue(res) {
    if (!(!!res && (typeof res === 'object' || typeof res === 'function') && typeof res.then === 'function')) {
      return res
    }
    return new Promise((resolve, reject) => {
      res.then((res) => {
        if (!res) return resolve(res)
        return res[0] ? reject(res[0]) : resolve(res[1])
      })
    })
  }
})
