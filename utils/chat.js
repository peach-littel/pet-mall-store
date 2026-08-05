/**
 * 聊天工具函数
 */

/**
 * 格式化消息时间
 */
export function formatMessageTime(timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
    const diff = now.getTime() - date.getTime()

    if (diff < 60 * 1000) {
        return '刚刚'
    } else if (diff < 60 * 60 * 1000) {
        return Math.floor(diff / 60000) + '分钟前'
    } else if (date >= today) {
        return padZero(date.getHours()) + ':' + padZero(date.getMinutes())
    } else if (date >= yesterday) {
        return '昨天 ' + padZero(date.getHours()) + ':' + padZero(date.getMinutes())
    } else {
        const month = date.getMonth() + 1
        const day = date.getDate()
        return month + '/' + day + ' ' + padZero(date.getHours()) + ':' + padZero(date.getMinutes())
    }
}

/**
 * 格式化会话时间
 */
export function formatSessionTime(timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    if (date >= today) {
        return padZero(date.getHours()) + ':' + padZero(date.getMinutes())
    } else {
        const month = date.getMonth() + 1
        const day = date.getDate()
        return month + '/' + day
    }
}

/**
 * 补零
 */
function padZero(num) {
    return num < 10 ? '0' + num : '' + num
}

/**
 * 获取消息类型名称
 */
export function getMessageTypeName(type) {
    const map = {
        1: '文本',
        2: '图片',
        3: '视频',
        4: '订单卡片',
        5: '商品卡片'
    }
    return map[type] || '未知'
}

/**
 * 获取消息预览文本
 */
export function getMessagePreview(msg) {
    if (!msg) return ''
    const type = msg.messageType || 1
    switch (type) {
        case 1:
            return msg.content || ''
        case 2:
            return '[图片]'
        case 3:
            return '[视频]'
        case 4:
            return '[订单] ' + (msg.content || '')
        case 5:
            return '[商品] ' + (msg.content || '')
        default:
            return msg.content || ''
    }
}

/**
 * 生成会话ID
 */
export function generateSessionId(userId, merchantId) {
    return `user_${userId}_merchant_${merchantId}`
}

/**
 * 判断是否是自己发送的消息
 */
export function isOwnMessage(senderId, userId) {
    return senderId === userId
}

/**
 * 获取订单状态文本
 */
export function getOrderStatusText(status) {
    const map = {
        0: '待支付',
        1: '待发货',
        2: '待收货',
        3: '已完成',
        4: '已取消'
    }
    return map[status] || '未知状态'
}

/**
 * 图片处理 - 获取第一张图片
 */
export function getFirstImage(coverImg) {
    if (!coverImg) return ''
    try {
        const data = JSON.parse(coverImg)
        if (Array.isArray(data) && data.length > 0) {
            return data[0]
        }
    } catch (e) {
        // 不是 JSON 格式，直接返回
    }
    return coverImg
}