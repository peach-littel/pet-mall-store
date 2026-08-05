// api/chat.js
import request from '@/utils/request'

/**
 * 获取会话列表
 */
export function getSessionList(userId) {
    return request({
        url: '/chat/sessions',
        method: 'GET',
        params: { userId }
    })
}

/**
 * 获取会话消息列表（分页）
 */
export function getMessages(sessionId, userId, pageNum = 1, pageSize = 20) {
    return request({
        url: '/chat/messages',
        method: 'GET',
        params: { sessionId, userId, pageNum, pageSize }
    })
}

/**
 * 发送消息
 */
export function sendMessage(data) {
    return request({
        url: '/chat/send',
        method: 'POST',
        data
    })
}

/**
 * 创建或获取会话
 */
export function createSession(userId, merchantId) {
    return request({
        url: '/chat/session/create',
        method: 'POST',
        params: { userId, merchantId }
    })
}

/**
 * 标记消息为已读
 */
export function markAsRead(sessionId, userId) {
    return request({
        url: '/chat/read',
        method: 'PUT',
        params: { sessionId, userId }
    })
}

/**
 * 获取未读消息总数
 */
export function getUnreadCount(userId) {
    return request({
        url: '/chat/unread/count',
        method: 'GET',
        params: { userId }
    })
}

/**
 * 获取会话未读消息数
 */
export function getSessionUnreadCount(sessionId, userId) {
    return request({
        url: '/chat/unread/session',
        method: 'GET',
        params: { sessionId, userId }
    })
}

/**
 * 检查用户在线状态
 */
export function checkOnline(userId) {
    return request({
        url: '/chat/online/check',
        method: 'GET',
        params: { userId }
    })
}

/**
 * 获取商家客服配置
 */
export function getMerchantConfig(merchantId) {
    return request({
        url: '/chat/config/merchant',
        method: 'GET',
        params: { merchantId }
    })
}

/**
 * 撤回消息
 */
export function recallMessage(data) {
    return request({
        url: '/chat/recall',
        method: 'PUT',
        data
    })
}

/**
 * 取消发送消息
 */
export function cancelSending(data) {
    return request({
        url: '/chat/cancel',
        method: 'PUT',
        data
    })
}

/**
 * 删除消息
 */
export function deleteMessage(data) {
    return request({
        url: '/chat/delete',
        method: 'DELETE',
        data
    })
}