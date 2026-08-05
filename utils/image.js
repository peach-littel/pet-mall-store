// utils/image.js
import { BASE_URL as CONFIG_BASE_URL } from '@/config'

// 使用配置中的 BASE_URL
const BASE_URL = CONFIG_BASE_URL

// 清理图片URL，统一使用配置的BASE_URL
export const cleanImageUrl = (url) => {
    if (!url) return ''
    
    let cleanUrl = url.trim()
    
    // 如果是完整URL
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
        // 只保留 localhost 和 127.0.0.1 的替换，删除具体 IP
        const ipPatterns = [
            '127.0.0.1',
            'localhost'
        ]
        
        let replaced = false
        for (const ip of ipPatterns) {
            if (cleanUrl.includes(ip)) {
                // 提取路径部分
                try {
                    const urlObj = new URL(cleanUrl)
                    // 使用配置的BASE_URL替换
                    cleanUrl = `${BASE_URL}${urlObj.pathname}${urlObj.search || ''}`
                    replaced = true
                    break
                } catch (e) {
                    // URL解析失败，使用正则替换
                    cleanUrl = cleanUrl.replace(ip, 'localhost')
                    replaced = true
                    break
                }
            }
        }
        
        // 如果没有匹配任何IP，但host不是localhost，也替换
        if (!replaced) {
            try {
                const urlObj = new URL(cleanUrl)
                if (urlObj.host !== 'localhost:8080' && urlObj.host !== 'localhost') {
                    cleanUrl = `${BASE_URL}${urlObj.pathname}${urlObj.search || ''}`
                }
            } catch (e) {
                // 解析失败，保持原样
            }
        }
        
        return cleanUrl
    }
    
    // 如果是相对路径，拼接BASE_URL
    if (cleanUrl.startsWith('/uploads/')) {
        return BASE_URL + cleanUrl
    }
    
    if (cleanUrl.startsWith('uploads/')) {
        return BASE_URL + '/' + cleanUrl
    }
    
    if (cleanUrl.startsWith('/')) {
        return BASE_URL + cleanUrl
    }
    
    // 其他情况
    if (cleanUrl && !cleanUrl.startsWith('http')) {
        return BASE_URL + '/uploads/' + cleanUrl
    }
    
    return cleanUrl
}

// 批量清理图片URL
export const cleanImageList = (images) => {
    if (!images) return []
    if (Array.isArray(images)) {
        return images.map(img => cleanImageUrl(img)).filter(Boolean)
    }
    if (typeof images === 'string') {
        try {
            const parsed = JSON.parse(images)
            if (Array.isArray(parsed)) {
                return parsed.map(img => cleanImageUrl(img)).filter(Boolean)
            }
        } catch (e) {
            // 不是JSON，尝试逗号分隔
            if (images.includes(',')) {
                return images.split(',').map(img => cleanImageUrl(img.trim())).filter(Boolean)
            }
            const cleaned = cleanImageUrl(images)
            return cleaned ? [cleaned] : []
        }
    }
    return []
}

// 原有的 getImageUrl 保持不变，但内部使用 cleanImageUrl
export const getImageUrl = (img, defaultImg = '/static/icon/logo.png') => {
    if (!img) return defaultImg

    // 如果是数组，取第一个
    if (Array.isArray(img)) {
        if (img.length === 0) return defaultImg
        return getImageUrl(img[0], defaultImg)
    }

    if (typeof img !== 'string') {
        return defaultImg
    }

    // 1. 处理 JSON 数组字符串
    if (img.startsWith('[') || img.includes('\\"')) {
        try {
            let cleanStr = img
            if (cleanStr.includes('\\"')) {
                cleanStr = cleanStr.replace(/\\"/g, '"')
            }
            const parsed = JSON.parse(cleanStr)
            if (Array.isArray(parsed) && parsed.length > 0) {
                return getImageUrl(parsed[0], defaultImg)
            }
        } catch (e) {
            // 不是有效的JSON，继续
        }
    }

    // 2. 处理逗号分隔的字符串
    if (img.includes(',') && !img.startsWith('http')) {
        const firstImg = img.split(',')[0].trim()
        if (firstImg) {
            return getImageUrl(firstImg, defaultImg)
        }
    }

    // 3.使用 cleanImageUrl 统一处理
    const cleanedUrl = cleanImageUrl(img)
    if (cleanedUrl) {
        return cleanedUrl
    }

    return defaultImg
}

/**
 * 获取图片列表（用于多图展示）
 */
export const getImageList = (images) => {
    if (!images) return []

    // 如果已经是数组
    if (Array.isArray(images)) {
        return images.map(img => getImageUrl(img)).filter(Boolean)
    }

    if (typeof images === 'string') {
        // 1. 尝试解析 JSON 数组
        try {
            let cleanStr = images
            if (cleanStr.includes('\\"')) {
                cleanStr = cleanStr.replace(/\\"/g, '"')
            }
            const parsed = JSON.parse(cleanStr)
            if (Array.isArray(parsed)) {
                return parsed.map(img => getImageUrl(img)).filter(Boolean)
            }
        } catch (e) {
            // 不是JSON，尝试逗号分隔
        }

        // 2. 逗号分隔
        if (images.includes(',')) {
            return images.split(',').map(img => getImageUrl(img.trim())).filter(Boolean)
        }

        // 3. 单张图片
        const singleImg = getImageUrl(images)
        return singleImg ? [singleImg] : []
    }

    return []
}

/**
 * 检查是否是有效的图片URL
 */
export const isValidImage = (url) => {
    if (!url) return false
    if (typeof url !== 'string') return false
    const cleaned = cleanImageUrl(url)
    return cleaned.startsWith('http://') ||
        cleaned.startsWith('https://') ||
        cleaned.startsWith('/uploads/') ||
        cleaned.startsWith('uploads/')
}

/**
 * 清理富文本HTML中的图片URL
 */
export const cleanHtmlImageUrls = (html) => {
    if (!html) return html
    
    return html.replace(/<img[^>]+src=["']([^"']+)["']/gi, (match, url) => {
        const cleanUrl = cleanImageUrl(url)
        return match.replace(url, cleanUrl)
    })
}

/**
 * 从HTML中提取图片列表
 */
export const extractImagesFromHtml = (html) => {
    if (!html) return []
    
    const images = []
    const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi
    let match
    while ((match = imgRegex.exec(html)) !== null) {
        if (match[1]) {
            images.push(cleanImageUrl(match[1]))
        }
    }
    return [...new Set(images)] // 去重
}