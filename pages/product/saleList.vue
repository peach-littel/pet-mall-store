<template>
	<view class="sale-list">
		<!-- 分类筛选 -->
		<view class="tabs">
			<view v-for="tab in tabs" :key="tab.type" class="tab-item" :class="{ active: activeTab === tab.type }"
				@click="switchTab(tab.type)">
				{{ tab.name }}
			</view>
		</view>

		<!-- 商品列表 -->
		<view class="product-list" v-if="list.length">
			<view class="product-card" v-for="item in list" :key="item.id" @click="goToDetail(item.id)">
				<image :src="getFirstImage(item.coverImg)" mode="aspectFill" class="product-img" />
				<view class="product-info">
					<text class="product-name">{{ item.name }}</text>
					<view class="sale-tag" v-if="item.type === 'nearExpiry'">⏰临期特卖</view>
					<view class="sale-tag blemish" v-else-if="item.type === 'blemish'">✨微瑕清仓</view>
					<view class="sale-tag bulk" v-else-if="item.type === 'bulk'">📦应急散装</view>
					<view class="price-row">
						<text class="origin-price" v-if="item.originPrice">¥{{ item.originPrice }}</text>
						<text class="sale-price">¥{{ item.price }}</text>
					</view>
					<view class="sale-footer">
						<text class="sales">已售{{ item.sales || 0 }}</text>
						<view class="rating">
							<text class="star">⭐</text>
							<text class="rate">{{ item.avgRating || 0 }}分</text>
							<text class="count">({{ item.commentCount || 0 }})</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view class="empty" v-else>
			<text>暂无活动商品</text>
		</view>
	</view>
</template>

<script setup>
	import {ref} from 'vue'
	import {onLoad} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {getImageUrl} from '@/utils/image'
	import { getSaleProductList } from '@/api/product'

	const tabs = [{
			name: '全部',
			type: 'all'
		},
		{
			name: '临期特卖',
			type: 'nearExpiry'
		},
		{
			name: '微瑕清仓',
			type: 'blemish'
		},
		{
			name: '应急散装',
			type: 'bulk'
		}
	]
	const activeTab = ref('all')
	const list = ref([])

	const switchTab = (type) => {
		activeTab.value = type
		loadData()
	}

	const loadData = async () => {
	    try {
	        const userInfo = wx.getStorageSync('userInfo')
	        let user = null
	        try {
	            user = userInfo ? JSON.parse(userInfo) : null
	        } catch (e) {
	            user = null
	        }
	        
	        const limit = 100
	        const type = activeTab.value !== 'all' ? activeTab.value : null
	        const merchantId = user && user.role === 1 ? user.id : null
	
	        //  使用 getSaleProductList 
	        const res = await getSaleProductList(limit, type, merchantId)
	        list.value = res.data || []
	    } catch (error) {
	        console.error('加载特价商品失败', error)
	    }
	}

	const goToDetail = (id) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${id}`
		})
	}

	//获取第一张图片 - 使用 getImageUrl
	const getFirstImage = (coverImg) => {
	    if (!coverImg) return '/static/default-product.png'
	    
	    // 如果是数组，取第一个
	    if (Array.isArray(coverImg)) {
	        if (coverImg.length === 0) return '/static/default-product.png'
	        return getImageUrl(coverImg[0])
	    }
	    
	    if (typeof coverImg === 'string') {
	        // 1. 尝试 JSON 解析
	        try {
	            let cleanStr = coverImg
	            if (cleanStr.includes('\\"')) {
	                cleanStr = cleanStr.replace(/\\"/g, '"')
	            }
	            // 提取 JSON 数组部分
	            const match = cleanStr.match(/\[.*\]/)
	            if (match) {
	                const parsed = JSON.parse(match[0])
	                if (Array.isArray(parsed) && parsed.length > 0) {
	                    return getImageUrl(parsed[0])
	                }
	            }
	        } catch (e) {
	            console.log('JSON解析失败:', e)
	        }
	        
	        // 2. 如果是逗号分隔的字符串
	        if (coverImg.includes(',') && !coverImg.startsWith('http')) {
	            const first = coverImg.split(',')[0].trim()
	            return getImageUrl(first)
	        }
	        
	        // 3. 直接匹配 URL
	        const urlMatch = coverImg.match(/https?:\/\/[^"\\]+\.(png|jpg|jpeg|gif|webp)/i)
	        if (urlMatch) {
	            let url = urlMatch[0]
	            if (url.includes('localhost')) {
	                url = url.replace('localhost:8080', '10.220.73.5:8080')
	            }
	            return url
	        }
	        
	        // 4. 直接使用 getImageUrl 处理
	        return getImageUrl(coverImg)
	    }
	    
	    return '/static/default-product.png'
	}

	onLoad(() => {
		loadData()
	})
</script>

<style scoped>
	.sale-list {
		min-height: 100vh;
		background-color: #f5f5f5;
	}

	.header {
		display: flex;
		align-items: center;
		padding: 20rpx 30rpx;
		background-color: #fff;
		position: sticky;
		top: 0;
		z-index: 10;
	}

	.back {
		font-size: 40rpx;
		margin-right: 20rpx;
	}

	.title {
		font-size: 34rpx;
		font-weight: bold;
	}

	.tabs {
		display: flex;
		background-color: #fff;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #eee;
	}

	.tab-item {
		flex: 1;
		text-align: center;
		font-size: 28rpx;
		color: #666;
		padding: 10rpx 0;
	}

	.tab-item.active {
		color: #FF6B35;
		font-weight: bold;
		border-bottom: 2px solid #FF6B35;
	}

	.product-list {
		padding: 20rpx 30rpx;
	}

	.product-card {
		display: flex;
		background-color: #fff;
		border-radius: 20rpx;
		margin-bottom: 20rpx;
		overflow: hidden;
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
	}

	.product-img {
		width: 200rpx;
		height: 200rpx;
		flex-shrink: 0;
	}

	.product-info {
		flex: 1;
		padding: 20rpx;
	}

	.product-name {
		font-size: 28rpx;
		font-weight: 500;
		display: block;
	}

	.sale-tag {
		display: inline-block;
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
		margin-top: 10rpx;
		background-color: #FFE4D0;
		color: #FF6B35;
	}

	.sale-tag.blemish {
		background-color: #E6F7FF;
		color: #1890FF;
	}

	.sale-tag.bulk {
		background-color: #F6FFED;
		color: #52C41A;
	}

	.price-row {
		margin-top: 10rpx;
	}

	.origin-price {
		font-size: 24rpx;
		color: #999;
		text-decoration: line-through;
		margin-right: 12rpx;
	}

	.sale-price {
		font-size: 32rpx;
		color: #FF6B35;
		font-weight: bold;
	}

	.sale-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 12rpx;
	}

	.sales {
		font-size: 22rpx;
		color: #999;
	}

	.rating {
		display: flex;
		align-items: center;
		gap: 4rpx;
		background-color: #f0f0f0;
		padding: 4rpx 12rpx;
		border-radius: 30rpx;
	}

	.star {
		font-size: 22rpx;
	}

	.rate {
		font-size: 22rpx;
		color: #FF6B35;
		font-weight: bold;
	}

	.count {
		font-size: 20rpx;
		color: #999;
	}

	.empty {
		text-align: center;
		padding: 100rpx 0;
		color: #999;
	}
</style>