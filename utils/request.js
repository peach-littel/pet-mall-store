// utils/request.js
import { BASE_URL as CONFIG_BASE_URL, IMAGE_BASE_URL as CONFIG_IMAGE_URL } from '@/config'

// 使用配置文件中的地址
const BASE_URL = CONFIG_BASE_URL + '/api'
const IMAGE_BASE_URL = CONFIG_IMAGE_URL

// 递归处理图片URL
const processImageUrls = (obj, path = 'root') => {
    if (!obj) return obj

    if (typeof obj === 'string') {
        if (obj.startsWith('/uploads/')) {
            return IMAGE_BASE_URL + obj
        }
        // 只保留 localhost 和 127.0.0.1 的替换，删除具体 IP
        if (obj.includes('127.0.0.1') || obj.includes('localhost')) {
            return obj.replace(/http:\/\/127\.0\.0\.1|http:\/\/localhost/g, IMAGE_BASE_URL)
        }
        if (obj.includes('localhost:8080')) {
            return obj.replace(/http:\/\/localhost:8080/g, IMAGE_BASE_URL)
        }
        if (obj.includes('uploads/') && !obj.startsWith('http')) {
            return IMAGE_BASE_URL + (obj.startsWith('/') ? obj : '/' + obj)
        }
        return obj
    }

    if (Array.isArray(obj)) {
        return obj.map((item, index) => processImageUrls(item, `${path}[${index}]`))
    }

    if (typeof obj === 'object') {
        const imageFields = [
            'imgUrl', 'coverImg', 'avatar', 'skuImg', 
            'productImg', 'productImage', 'avatarUrl',
            'image', 'imageUrl', 'picture', 'photo',
            'icon', 'logo', 'banner', 'thumbnail',
            'url', 'picUrl', 'img', 'cover'
        ]

        for (let key in obj) {
            if (obj.hasOwnProperty(key)) {
                const isImageField = imageFields.includes(key) || 
                                     key.toLowerCase().includes('img') || 
                                     key.toLowerCase().includes('pic') ||
                                     key.toLowerCase().includes('avatar') ||
                                     key.toLowerCase().includes('photo') ||
                                     key.toLowerCase().includes('cover')
                
                if (isImageField && typeof obj[key] === 'string') {
                    let value = obj[key]
                    
                    if (value) {
                        if (value.startsWith('[') || value.includes('\\"')) {
                            try {
                                let cleanStr = value
                                if (cleanStr.includes('\\"')) {
                                    cleanStr = cleanStr.replace(/\\"/g, '"')
                                }
                                const parsed = JSON.parse(cleanStr)
                                if (Array.isArray(parsed) && parsed.length > 0) {
                                    obj[key] = parsed.map(img => processImageUrls(img, `${key}`))
                                    continue
                                }
                            } catch (e) {
                                console.log(`[图片处理] JSON解析失败: ${value}`)
                            }
                        }
                        
                        if (value.startsWith('http://') || value.startsWith('https://')) {
                            // 只替换 localhost 和 127.0.0.1
                            const ipPattern = /http:\/\/127\.0\.0\.1|http:\/\/localhost/g
                            if (ipPattern.test(value)) {
                                obj[key] = value.replace(ipPattern, IMAGE_BASE_URL)
                            } else if (value.includes('localhost:8080')) {
                                obj[key] = value.replace(/http:\/\/localhost:8080/g, IMAGE_BASE_URL)
                            }
                        } else if (value.startsWith('/uploads/') || value.startsWith('uploads/')) {
                            const newValue = IMAGE_BASE_URL + (value.startsWith('/') ? value : '/' + value)
                            obj[key] = newValue
                        } else if (value.includes('uploads')) {
                            const newValue = IMAGE_BASE_URL + '/' + value.replace(/^\.?\//, '')
                            obj[key] = newValue
                        }
                    }
                } else if (typeof obj[key] === 'object') {
                    obj[key] = processImageUrls(obj[key], `${path}.${key}`)
                }
            }
        }
    }

    return obj
}

// 过滤无效参数
const filterParams = (params) => {
    if (!params) return {}
    const result = {}
    Object.keys(params).forEach(key => {
        const val = params[key]
        // 过滤 undefined、null、空字符串
        if (val !== undefined && val !== null && val !== '') {
            result[key] = val
        }
    })
    return result
}

// 请求拦截器
const request = (options) => {
    return new Promise((resolve, reject) => {
        const token = uni.getStorageSync('token')

        let url = BASE_URL + options.url
        let data = null

        // 处理 params（GET 请求参数）
        if (options.params) {
            const filteredParams = filterParams(options.params)
            if (Object.keys(filteredParams).length > 0) {
                const queryString = Object.keys(filteredParams)
                    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(filteredParams[key])}`)
                    .join('&')
                if (queryString) {
                    // 如果 URL 中已经有 ?，则用 & 连接，否则用 ?
                    url += (url.includes('?') ? '&' : '?') + queryString
                }
            }
        }

        // 处理 data（POST/PUT 请求体）
        if (options.data) {
            data = options.data
        }

        const timeout = setTimeout(() => {
            uni.hideLoading()
            reject(new Error('请求超时'))
        }, 30000)

        uni.request({
            url: url,
            method: options.method || 'GET',
            data: data,
            timeout: 15000,
            header: {
                'Authorization': token || '',
                'Content-Type': 'application/json',
                ...options.header
            },
            success: (res) => {
                clearTimeout(timeout)
                if (res.statusCode === 200) {
                    if (res.data.code === 200) {
                        const processedData = processImageUrls(res.data)
                        resolve(processedData)
                    } else if (res.data.code === 401) {
                        if (options.url.includes('/merchant/apply/status')) {
                            reject(res.data)
                            return
                        }
                        if (options.url.includes('/merchant/apply')) {
                            reject(res.data)
                            return
                        }
                        uni.removeStorageSync('token')
                        uni.removeStorageSync('userInfo')
                        const pages = getCurrentPages()
                        const currentPage = pages[pages.length - 1]
                        if (currentPage && currentPage.route !== 'pages/login/index') {
                            uni.showToast({
                                title: '登录已过期，请重新登录',
                                icon: 'none'
                            })
                            setTimeout(() => {
                                uni.reLaunch({
                                    url: '/pages/login/index'
                                })
                            }, 1500)
                        }
                        reject(res.data)
                    } else {
                        uni.showToast({
                            title: res.data.msg || '请求失败',
                            icon: 'none'
                        })
                        reject(res.data)
                    }
                } else {
                    uni.showToast({
                        title: '网络错误',
                        icon: 'none'
                    })
                    reject(res)
                }
            },
            fail: (err) => {
                clearTimeout(timeout)
                uni.hideLoading()
                console.error('请求失败:', err)
                reject(err)
            }
        })
    })
}

// 导出 
export const get = (url, params) => request({
    url,
    method: 'GET',
    params
})

export const post = (url, data) => request({
    url,
    method: 'POST',
    data
})

export const put = (url, data) => request({
    url,
    method: 'PUT',
    data
})

export const del = (url, data) => request({
    url,
    method: 'DELETE',
    data
})

export default request