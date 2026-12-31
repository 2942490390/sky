/**
 * @file 应用入口（main.js）。
 * @description 创建 Vue 2 / Vue 3 应用实例，并在 H5 移动端开发环境按需加载 vConsole。
 */

import App from './App'

// #ifndef VUE3
import Vue from 'vue'
import './uni.promisify.adaptor'
Vue.config.productionTip = false
App.mpType = 'app'
const app = new Vue({
  ...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'

/**
 * 创建 Vue 3 应用实例。
 * @returns {{app: Object}} uni-app 约定的应用实例包装。
 */
export function createApp() {
  const app = createSSRApp(App)
  return {
    app
  }
}
// #endif

/**
 * 判断当前是否运行在 PC 浏览器环境。
 * @returns {boolean} PC 环境返回 true，移动端返回 false。
 */
const isPc = () => {
  const userAgentInfo = navigator.userAgent
  const Agents = ['Android', 'iPhone', 'SymbianOS', 'Windows Phone', 'iPad', 'iPod']
  let flag = true
  for (let v = 0; v < Agents.length; v++) {
    if (userAgentInfo.indexOf(Agents[v]) > 0) {
      flag = false
      break
    }
  }
  return flag
}

// #ifdef H5
if (process.env.NODE_ENV === 'development' && !isPc()) {
  // 只在开发环境引入 vConsole，生产环境不打包
  import('vconsole').then(m => {
    new m.default()
  })
}
// #endif
