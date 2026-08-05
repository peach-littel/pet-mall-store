// utils/env.js
// 开发环境配置
const DEV = {
    BASE_URL: 'http://localhost:8080/api',
    IMAGE_BASE_URL: 'http://localhost:8080',
    UPLOAD_URL: 'http://localhost:8080/api/upload/image'
}

// 生产环境配置
const PROD = {
    BASE_URL: 'https://your-domain.com/api',
    IMAGE_BASE_URL: 'https://your-domain.com',
    UPLOAD_URL: 'https://your-domain.com/api/upload/image'
}

// 切换环境：修改这里
const ENV = 'DEV'

export const config = ENV === 'DEV' ? DEV : PROD
export const BASE_URL = config.BASE_URL
export const IMAGE_BASE_URL = config.IMAGE_BASE_URL
export const UPLOAD_URL = config.UPLOAD_URL