<template>
	<view class="category">
		<!-- 左侧分类 - 设计优化 -->
		<scroll-view class="left-menu" scroll-y>
			<view v-for="(item, index) in categories" :key="item.id"
			    :class="['menu-item', currentIndex === index ? 'active' : '']" @click="switchCategory(index, item.id)">
			    <view class="menu-icon-wrap">
			        <image 
			            v-if="item.icon && (item.icon.startsWith('http') || item.icon.startsWith('/uploads'))"
			            :src="getImageUrl(item.icon)" 
			            class="menu-icon-img"
			            mode="aspectFill"
			        />
			        <text v-else class="menu-icon-emoji">{{ item.icon || '📦' }}</text>
			    </view>
			    <text class="menu-name">{{ item.name }}</text>
			</view>
		</scroll-view>

		<!-- 右侧商品列表 -->
		<scroll-view class="right-content" scroll-y @scrolltolower="loadMore">
			<!-- 分类标题 - 优化 -->
			<view class="category-header" v-if="currentCategory">
				<view class="header-left">
					<text class="category-title">{{ currentCategory.name }}</text>
					<text class="category-subtitle">精选好物</text>
				</view>
				<text class="category-count">共 {{ productList.length }} 件商品</text>
			</view>

			<!-- 商品列表 - 优化卡片设计 -->
			<view class="product-list">
				<view class="product-card" v-for="product in productList" :key="product.id"
					@click="goToProduct(product.id)">
					<view class="product-image-wrapper">
						<image :src="getFirstImage(product.coverImg)" mode="aspectFill"
							class="product-img" />
						<view class="product-sale-tag" v-if="product.isBlemish === 1">微瑕</view>
					</view>
					<view class="product-info">
						<text class="product-name">{{ product.name }}</text>
						<text class="product-sub" v-if="product.subtitle">{{ product.subtitle }}</text>
						<view class="product-meta">
							<view class="price-group">
								<text class="product-price">¥{{ product.price }}</text>
								<text class="product-price-original" v-if="product.originalPrice">¥{{ product.originalPrice }}</text>
							</view>
							<text class="product-sales">已售 {{ product.sales || 0 }}</text>
						</view>
					</view>
					<view class="product-arrow">›</view>
				</view>
			</view>

			<!-- 加载状态 -->
			<view class="load-more" v-if="loading">加载中...</view>
			<view class="no-more" v-if="noMore && productList.length > 0">— 没有更多了 —</view>
			
			<!-- 空状态 -->
			<view class="empty" v-if="!loading && productList.length === 0 && !loadingMore">
				<view class="empty-icon-wrapper">
					<text class="empty-icon">📦</text>
				</view>
				<text class="empty-title">暂无商品</text>
				<text class="empty-desc">该分类下还没有商品，去其他分类看看吧~</text>
			</view>
		</scroll-view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed,
		onMounted
	} from 'vue'
	import {
		onLoad,
		onShow
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getProductList } from '@/api/product'
	import { getImageUrl } from '@/utils/image'

	const categories = ref([])
	const currentIndex = ref(0)
	const currentCategoryId = ref(0)
	const productList = ref([])
	const pageNum = ref(1)
	const pageSize = ref(10)
	const loading = ref(false)
	const loadingMore = ref(false)
	const noMore = ref(false)
	const hasMore = ref(true)
	
	const isInitialized = ref(false)

	const currentCategory = computed(() => {
		return categories.value[currentIndex.value] || null
	})

	const getFirstImage = (coverImg) => {
		if (!coverImg) return ''
		if (typeof coverImg === 'string' && !coverImg.startsWith('[')) {
			return coverImg
		}
		try {
			const images = JSON.parse(coverImg)
			if (Array.isArray(images) && images.length > 0) {
				return images[0]
			}
			return coverImg
		} catch (e) {
			return coverImg
		}
	}

	const loadCategories = async () => {
		try {
			const res = await request({
				url: '/category/list',
				params: { _t: Date.now() }
			})
			categories.value = res.data || []
			
			if (!isInitialized.value && categories.value.length > 0) {
				if (currentCategoryId.value > 0) {
					const index = categories.value.findIndex(c => c.id === currentCategoryId.value)
					if (index !== -1) {
						currentIndex.value = index
					} else {
						currentCategoryId.value = categories.value[0].id
						currentIndex.value = 0
					}
				} else {
					currentCategoryId.value = categories.value[0].id
					currentIndex.value = 0
				}
				isInitialized.value = true
				await loadProducts(true)
			}
		} catch (error) {
			console.error('加载分类失败', error)
		}
	}

	const loadProducts = async (reset = false) => {
	    if (loading.value || loadingMore.value) return
	
	    if (reset) {
	        pageNum.value = 1
	        noMore.value = false
	        hasMore.value = true
	        loading.value = true
	    } else {
	        if (!hasMore.value) return
	        loadingMore.value = true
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
	            categoryId: currentCategoryId.value,
	            pageNum: pageNum.value,
	            pageSize: pageSize.value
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
	
	        hasMore.value = newList.length === pageSize.value
	        noMore.value = !hasMore.value && productList.value.length > 0
	        if (newList.length > 0) {
	            pageNum.value++
	        }
	    } catch (error) {
	        console.error('加载商品失败', error)
	    } finally {
	        loading.value = false
	        loadingMore.value = false
	    }
	}

	const switchCategory = (index, categoryId) => {
		if (currentIndex.value === index) return
		currentIndex.value = index
		currentCategoryId.value = categoryId
		loadProducts(true)
	}

	const loadMore = () => {
		if (!noMore.value && hasMore.value && !loading.value && !loadingMore.value) {
			loadProducts()
		}
	}

	const goToProduct = (id) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${id}`
		})
	}

	const refreshCurrentCategory = async () => {
		if (currentCategoryId.value > 0) {
			await loadProducts(true)
		}
	}

	onLoad((options) => {
		if (options && options.id) {
			currentCategoryId.value = parseInt(options.id)
		}
		loadCategories()
	})
	
	onShow(() => {
		if (isInitialized.value && currentCategoryId.value > 0) {
			refreshCurrentCategory()
		} else {
			if (!isInitialized.value) {
				loadCategories()
			}
		}
	})
</script>

<style scoped>
	/* ============================================
	   全局 - 干净通透
	   ============================================ */
	.category {
		display: flex;
		height: 100vh;
		background: #f5f5f7;
	}

	/* ============================================
	   左侧分类 - 圆润清新
	   ============================================ */
	.left-menu {
	    width: 200rpx;
	    background: #ffffff;
	    height: 100%;
	    flex-shrink: 0;
	    padding-top: 32rpx;
	    box-shadow: 2rpx 0 24rpx rgba(0, 0, 0, 0.02);
	}
	
	.menu-item {
	    display: flex;
	    flex-direction: column;
	    align-items: center;
	    justify-content: center;
	    padding: 28rpx 0;
	    text-align: center;
	    position: relative;
	    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	    min-height: 110rpx;
	    margin: 0 16rpx;
	    border-radius: 20rpx;
	}
	
	/* 图标容器 - 圆形柔和 */
	.menu-icon-wrap {
	    width: 72rpx;
	    height: 72rpx;
	    display: flex;
	    align-items: center;
	    justify-content: center;
	    background: #f5f5f7;
	    border-radius: 50%;
	    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	    margin-bottom: 8rpx;
	}
	
	.menu-icon-emoji {
	    font-size: 32rpx;
	    line-height: 1;
	}
	
	.menu-icon-img {
	    width: 48rpx;
	    height: 48rpx;
	    border-radius: 50%;
	    flex-shrink: 0;
	}
	
	.menu-name {
	    font-size: 22rpx;
	    color: #8e8e93;
	    font-weight: 500;
	    transition: color 0.3s;
	    letter-spacing: 0.3rpx;
	}
	
	/* Active 状态 - 品牌色强调 */
	.menu-item.active {
	    background: rgba(255, 107, 53, 0.06);
	}
	
	.menu-item.active .menu-icon-wrap {
	    background: #ff6b35;
	    box-shadow: 0 6rpx 20rpx rgba(255, 107, 53, 0.25);
	}
	
	.menu-item.active .menu-icon-emoji {
	    color: #ffffff;
	}
	
	.menu-item.active .menu-name {
	    color: #ff6b35;
	    font-weight: 600;
	}
	
	/* 右侧指示条 - 细腻 */
	.menu-item.active::after {
		content: '';
		position: absolute;
		right: -2rpx;
		top: 50%;
		transform: translateY(-50%);
		width: 4rpx;
		height: 36rpx;
		background: #ff6b35;
		border-radius: 4rpx;
	}

	/* ============================================
	   右侧内容 - 清爽留白
	   ============================================ */
	.right-content {
		flex: 1;
		padding: 32rpx 24rpx 140rpx 24rpx;
		background: #f5f5f7;
	}

	/* 分类标题 - 简洁 */
	.category-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 28rpx;
		padding: 0 4rpx;
	}
	
	.header-left {
		display: flex;
		align-items: baseline;
		gap: 16rpx;
	}
	
	.category-title {
		font-size: 36rpx;
		font-weight: 700;
		color: #1a1a1e;
		letter-spacing: -0.5rpx;
	}
	
	.category-title::before {
		content: '';
		display: inline-block;
		width: 6rpx;
		height: 30rpx;
		background: #ff6b35;
		border-radius: 6rpx;
		margin-right: 16rpx;
		vertical-align: middle;
	}
	
	.category-subtitle {
		font-size: 22rpx;
		color: #8e8e93;
		background: rgba(0, 0, 0, 0.03);
		padding: 4rpx 16rpx;
		border-radius: 30rpx;
	}
	
	.category-count {
		font-size: 22rpx;
		color: #b0b0b0;
	}

	/* ============================================
	   商品卡片 - 圆润干净
	   ============================================ */
	.product-list {
		display: flex;
		flex-direction: column;
		gap: 20rpx;
	}
	
	.product-card {
		display: flex;
		align-items: center;
		background: #ffffff;
		border-radius: 20rpx;
		padding: 18rpx 20rpx 18rpx 18rpx;
		box-shadow: 0 2rpx 16rpx rgba(0, 0, 0, 0.02);
		transition: all 0.3s ease;
		border: 0.5rpx solid rgba(0, 0, 0, 0.02);
	}
	
	.product-card:active {
		transform: scale(0.97);
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
	}
	
	.product-image-wrapper {
		position: relative;
		flex-shrink: 0;
		border-radius: 16rpx;
		overflow: hidden;
	}
	
	.product-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 16rpx;
		background: #f0f0f2;
	}
	
	.product-sale-tag {
		position: absolute;
		top: 8rpx;
		left: 8rpx;
		background: rgba(255, 77, 79, 0.9);
		color: #ffffff;
		font-size: 18rpx;
		padding: 2rpx 14rpx;
		border-radius: 20rpx;
		font-weight: 500;
		backdrop-filter: blur(4px);
	}
	
	.product-info {
		flex: 1;
		padding: 0 0 0 24rpx;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}
	
	.product-name {
		font-size: 28rpx;
		font-weight: 600;
		color: #1a1a1e;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	
	.product-sub {
		font-size: 22rpx;
		color: #8e8e93;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	
	.product-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 4rpx;
	}
	
	.price-group {
		display: flex;
		align-items: baseline;
		gap: 10rpx;
	}
	
	.product-price {
		color: #ff6b35;
		font-size: 34rpx;
		font-weight: 700;
	}
	
	.product-price::before {
		/* content: '¥'; */
		font-size: 22rpx;
		font-weight: 600;
	}
	
	.product-price-original {
		font-size: 20rpx;
		color: #b0b0b0;
		text-decoration: line-through;
	}
	
	.product-sales {
		font-size: 20rpx;
		color: #b0b0b0;
	}
	
	.product-arrow {
		font-size: 32rpx;
		color: #d0d0d0;
		padding: 0 4rpx;
		flex-shrink: 0;
		font-weight: 300;
		opacity: 0.5;
	}

	/* ============================================
	   加载 & 空状态
	   ============================================ */
	.load-more {
		text-align: center;
		padding: 40rpx 0;
		font-size: 22rpx;
		color: #b0b0b0;
	}

	.no-more {
		text-align: center;
		padding: 40rpx 0;
		font-size: 22rpx;
		color: #d0d0d0;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 140rpx 0 120rpx 0;
	}
	
	.empty-icon-wrapper {
		width: 160rpx;
		height: 160rpx;
		background: #f0f0f2;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 30rpx;
	}
	
	.empty-icon {
		font-size: 72rpx;
		opacity: 0.5;
	}
	
	.empty-title {
		font-size: 28rpx;
		font-weight: 500;
		color: #333;
		margin-bottom: 8rpx;
	}
	
	.empty-desc {
		font-size: 22rpx;
		color: #b0b0b0;
	}
</style>