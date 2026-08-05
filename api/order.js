// api/order.js
import { get, post, put } from '@/utils/request'

/**
 * 获取用户订单列表
 */
export function getOrderList(params) {
    // 防御性处理
    const safeParams = params || {}
    return get('/order/myList', {
        status: safeParams.status,
        pageNum: safeParams.pageNum || 1,
        pageSize: safeParams.pageSize || 10
    })
}

/**
 * 获取订单详情
 */
export function getOrderDetail(orderId) {
    return get(`/order/detail/${orderId}`)
}

/**
 * 取消订单
 */
export function cancelOrder(orderNo) {
    return put(`/order/cancel/${orderNo}`)
}

/**
 * 确认收货
 */
export function confirmOrder(orderId) {
    return put(`/order/confirm/${orderId}`)
}

/**
 * 创建订单
 */
export function createOrder(data) {
    return post('/order/create', data)
}

/**
 * 获取订单数量统计
 */
export function getOrderCount() {
    return get('/order/count')
}

/**
 * 获取用户在指定商家购买的订单列表（用于聊天选择订单）
 */
export function getOrdersByMerchant(merchantId, pageNum = 1, pageSize = 10) {
    return get('/order/merchant/orders', {
        merchantId,
        pageNum,
        pageSize
    })
}