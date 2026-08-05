// api/product.js
import request from '@/utils/request'

/**
 * 获取商品列表
 */
export function getProductList(params = {}) {
    return request({
        url: '/product/list',
        method: 'GET',
        params: params 
    })
}

/**
 * 获取商品详情
 */
export function getProductDetail(id) {
    return request({
        url: `/product/detail/${id}`,
        method: 'GET'
    })
}

/**
 * 获取推荐商品
 */
export function getRecommendProducts(limit = 10, merchantId = null) {
    const params = { limit }
    if (merchantId) {
        params.merchantId = merchantId
    }
    return request({
        url: '/product/recommend',
        method: 'GET',
        params: params 
    })
}

/**
 * 获取商品详情内容
 */
export function getProductContent(id) {
    return request({
        url: `/product/content/${id}`,
        method: 'GET'
    })
}

/**
 * 获取特价商品列表
 */
export function getSaleProductList(limit = 100, type = null, merchantId = null) {
    const params = { limit }
    if (type) {
        params.type = type
    }
    if (merchantId) {
        params.merchantId = merchantId
    }
    return request({
        url: '/product/sale/list',
        method: 'GET',
        params: params 
    })
}

/**
 * 获取商家商品列表
 */
export function getMerchantProductList(merchantId, pageNum = 1, pageSize = 10) {
    return request({
        url: '/product/merchant/list',
        method: 'GET',
        params: { merchantId, pageNum, pageSize } 
    })
}