import request from '@/utils/request'

/**
 * 获取用户通知列表
 */
export const getNotifications = () => {
    return request({
        url: '/notification/list',
        method: 'get'
    })
}

/**
 * 获取未读通知数量
 */
export const getUnreadCount = () => {
    return request({
        url: '/notification/unread/count',
        method: 'get'
    })
}

/**
 * 标记通知为已读
 */
export const markNotificationRead = (id) => {
    return request({
        url: `/notification/read/${id}`,
        method: 'put'
    })
}

/**
 * 标记所有通知为已读
 */
export const markAllNotificationsRead = () => {
    return request({
        url: '/notification/read/all',
        method: 'put'
    })
}