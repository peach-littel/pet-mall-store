<template>
	<view class="product-list">
		<!-- 筛选栏 -->
		<view class="filter-bar">
			<view class="filter-item" :class="{ active: sortType !== 'default' }" @click="showSortPopup">
				<text>综合排序</text>
				<text class="arrow" :class="{ active: sortType !== 'default' }">▼</text>
			</view>
			<view class="filter-item" :class="{ active: sortType === 'price_asc' || sortType === 'price_desc' }"
				@click="sortByPrice">
				<text>价格</text>
				<view class="price-arrow">
					<text class="up" :class="{ active: sortType === 'price_asc' }">▲</text>
					<text class="down" :class="{ active: sortType === 'price_desc' }">▼</text>
				</view>
			</view>
		</view>

		<!-- 分类水平滚动栏 -->
		<scroll-view class="category-scroll" scroll-x :show-scrollbar="false">
			<view class="category-list">
				<view class="category-tag" :class="currentCategoryId === null ? 'active' : ''"
					@click="selectCategory(null)">
					全部
				</view>
				<view v-for="category in allCategories" :key="category.id" class="category-tag"
					:class="currentCategoryId === category.id ? 'active' : ''" @click="selectCategory(category.id)">
					{{ category.name }}
				</view>
			</view>
		</scroll-view>

		<!-- 商品网格 -->
		<view class="product-grid" v-if="productList.length > 0">
			<view class="product-card" v-for="product in productList" :key="product.id"
				@click="goToProduct(product.id)">
				<image :src="getFirstImage(product.coverImg)" mode="aspectFill" class="product-img" />
				<view class="product-info">
					<text class="product-name">{{ product.name }}</text>
					<text class="product-price">¥{{ product.price }}</text>
					<text class="product-sales">已售 {{ product.sales || 0 }}</text>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view class="empty-state" v-else-if="!loading">
			<view class="empty-icon">📦</view>
			<text class="empty-title">暂无商品</text>
			<text class="empty-tip">换个分类试试吧~</text>
		</view>

		<!-- 加载状态 -->
		<view class="load-more" v-if="loading">加载中...</view>
		<view class="no-more" v-if="noMore && productList.length > 0">没有更多了</view>
	</view>
</template>

<script setup>
	import {ref} from 'vue'
	import {onLoad} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {getImageUrl} from '@/utils/image' 
	import { getProductList } from '@/api/product'

	const productList = ref([])
	const pageNum = ref(1)
	const pageSize = ref(10)
	const loading = ref(false)
	const noMore = ref(false)

	const currentCategoryId = ref(null)
	const allCategories = ref([])
	const sortType = ref('default')

	//获取第一张图片 - 使用 getImageUrl
	const getFirstImage = (coverImg) => {
		if (!coverImg) return ''

		// 如果是数组，取第一个
		if (Array.isArray(coverImg)) {
			if (coverImg.length === 0) return ''
			return getImageUrl(coverImg[0])
		}

		if (typeof coverImg === 'string') {
			// 1. 尝试 JSON 解析
			try {
				let cleanStr = coverImg
				if (cleanStr.includes('\\"')) {
					cleanStr = cleanStr.replace(/\\"/g, '"')
				}
				const parsed = JSON.parse(cleanStr)
				if (Array.isArray(parsed) && parsed.length > 0) {
					return getImageUrl(parsed[0])
				}
			} catch (e) {
				// JSON解析失败，继续
			}

			// 2. 如果是逗号分隔的字符串
			if (coverImg.includes(',') && !coverImg.startsWith('http')) {
				const first = coverImg.split(',')[0].trim()
				return getImageUrl(first)
			}

			// 3. 直接使用 getImageUrl 处理
			return getImageUrl(coverImg)
		}

		return ''
	}

	const loadProducts = async (reset = false) => {
	    if (loading.value) return
	    if (reset) {
	        pageNum.value = 1
	        noMore.value = false
	        loading.value = true
	    } else if (noMore.value) {
	        return
	    } else {
	        loading.value = true
	    }
	
	    try {
	        const userInfo = wx.getStorageSync('userInfo')
	        let user = null
	        try {
	            user = userInfo ? JSON.parse(userInfo) : null
	        } catch (e) {
	            user = null
	        }
	        
	        const params = {
	            pageNum: pageNum.value,
	            pageSize: pageSize.value,
	            sortType: sortType.value
	        }
	        if (currentCategoryId.value) {
	            params.categoryId = currentCategoryId.value
	        }
	        if (user && user.role === 1) {
	            params.merchantId = user.id
	        }
	
	        const res = await getProductList(params)
	        const newList = res.data.records || []
	        if (reset) {
	            productList.value = newList
	        } else {
	            productList.value = [...productList.value, ...newList]
	        }
	
	        noMore.value = newList.length < pageSize.value
	        if (newList.length > 0) {
	            pageNum.value++
	        }
	    } catch (error) {
	        console.error('加载商品失败', error)
	    } finally {
	        loading.value = false
	    }
	}
	const loadCategories = async () => {
		try {
			const res = await request({
				url: '/category/list'
			})
			allCategories.value = res.data || []
		} catch (error) {
			console.error('加载分类失败', error)
		}
	}

	// 选择分类
	const selectCategory = (categoryId) => {
		currentCategoryId.value = categoryId
		loadProducts(true)
	}

	const showSortPopup = () => {
		uni.showActionSheet({
			itemList: ['综合排序', '价格升序', '价格降序'],
			success: (res) => {
				if (res.tapIndex === 0) {
					sortType.value = 'default'
				} else if (res.tapIndex === 1) {
					sortType.value = 'price_asc'
				} else if (res.tapIndex === 2) {
					sortType.value = 'price_desc'
				}
				console.log('排序类型:', sortType.value)
				loadProducts(true)
			}
		})
	}

	const sortByPrice = () => {
		if (sortType.value === 'price_asc') {
			sortType.value = 'price_desc'
		} else {
			sortType.value = 'price_asc'
		}
		console.log('排序类型:', sortType.value)
		loadProducts(true)
	}

	const goToProduct = (id) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${id}`
		})
	}

	onLoad((options) => {
		if (options && options.id) {
			currentCategoryId.value = parseInt(options.id)
		}
		loadCategories()
		loadProducts(true)
	})
</script>

<style scoped>
	.product-list {
		min-height: 100vh;
		background-color: #f5f5f5;
	}

	.filter-bar {
		display: flex;
		background-color: white;
		padding: 24rpx 0;
		position: sticky;
		top: 0;
		z-index: 10;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.filter-item {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 28rpx;
		color: #666;
	}

	.filter-item.active {
		color: #FF6B35;
	}

	.filter-item.active .arrow {
		color: #FF6B35;
	}

	.arrow {
		font-size: 24rpx;
		color: #999;
		transition: color 0.3s;
	}

	.arrow.active {
		color: #FF6B35;
	}

	.price-arrow {
		display: flex;
		flex-direction: column;
		font-size: 16rpx;
		line-height: 1.2;
	}

	.price-arrow .up,
	.price-arrow .down {
		color: #999;
		transition: color 0.3s;
	}

	.price-arrow .up.active,
	.price-arrow .down.active {
		color: #FF6B35;
	}

	.category-scroll {
		background-color: white;
		padding: 16rpx 0;
		border-bottom: 1rpx solid #f0f0f0;
		white-space: nowrap;
	}

	.category-list {
		display: inline-flex;
		padding: 0 20rpx;
		gap: 20rpx;
	}

	.category-tag {
		display: inline-block;
		padding: 12rpx 32rpx;
		font-size: 26rpx;
		color: #666;
		background-color: #f5f5f5;
		border-radius: 60rpx;
		transition: all 0.3s;
	}

	.category-tag.active {
		background-color: #FF6B35;
		color: white;
	}

	.product-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 20rpx;
		padding: 20rpx;
	}

	.product-card {
		background-color: white;
		border-radius: 16rpx;
		overflow: hidden;
	}

	.product-img {
		width: 100%;
		height: 320rpx;
	}

	.product-info {
		padding: 16rpx;
	}

	.product-name {
		font-size: 26rpx;
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		display: block;
	}

	.product-price {
		color: #FF6B35;
		font-size: 32rpx;
		font-weight: bold;
		margin-top: 8rpx;
		display: block;
	}

	.product-sales {
		font-size: 22rpx;
		color: #999;
		margin-top: 8rpx;
		display: block;
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 150rpx 60rpx;
		background-color: #f5f5f5;
	}

	.empty-icon {
		font-size: 120rpx;
		color: #ccc;
		margin-bottom: 30rpx;
		opacity: 0.6;
	}

	.empty-title {
		font-size: 32rpx;
		color: #999;
		margin-bottom: 16rpx;
	}

	.empty-tip {
		font-size: 26rpx;
		color: #ccc;
	}

	.load-more,
	.no-more {
		text-align: center;
		padding: 30rpx;
		font-size: 24rpx;
		color: #999;
	}
</style>