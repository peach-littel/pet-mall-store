// main.js
import App from './App'
import { createSSRApp } from 'vue'

export function createApp() {
  const app = createSSRApp(App)
  
  // #ifdef MP-WEIXIN
  // 微信小程序云开发初始化
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({
      env: 'cloud1-d0gktrbty53b9dadf',  // 云环境ID
      traceUser: true
    })
    console.log('云开发初始化完成')
  }
  // #endif
  
  return {
    app
  }
}