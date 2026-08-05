// src/config/index.js

//  环境配置 
// 开发环境
const DEV_CONFIG = {
    baseUrl: 'http://localhost:8080',
    wsUrl: 'ws://localhost:8080/ws/chat',
    debug: true,
}

// 生产环境（打包时替换）
const PROD_CONFIG = {
    baseUrl: 'https://your-production-domain.com',
    wsUrl: 'wss://your-production-domain.com/ws/chat',
    debug: false,
}

// 根据环境自动切换
const isDev = process.env.NODE_ENV === 'development'
export const CONFIG = isDev ? DEV_CONFIG : PROD_CONFIG

// 直接导出常用配置
export const BASE_URL = CONFIG.baseUrl
export const IMAGE_BASE_URL = CONFIG.baseUrl  
export const WS_URL = CONFIG.wsUrl
export const IS_DEBUG = CONFIG.debug

// 导出 API 配置
export const API_CONFIG = {
    baseUrl: BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
}

//  聊天配置 
export const CHAT_CONFIG = {
    // 消息撤回时间限制（毫秒）
    recallTimeLimit: 2 * 60 * 1000, // 2分钟
    // 消息加载数量
    pageSize: 20,
    // 消息状态
    messageStatus: {
        SENDING: 0,
        SENT: 1,
        FAILED: 2,
        CANCELLED: 3,
    },
    // 消息类型
    messageType: {
        TEXT: 1,
        IMAGE: 2,
        VIDEO: 3,
        ORDER: 4,
        PRODUCT: 5,
    },
}

//  图片处理 
export const getFullImageUrl = (url) => {
    if (!url) return '/static/default-product.png'
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url
    }
    return BASE_URL + url
}