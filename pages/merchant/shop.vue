<template>
	<view class="merchant-shop">
		<!-- 店铺信息卡片 - 固定在顶部 -->
		<view class="shop-header-card">
			<image :src="shopInfo.shopAvatar || '/static/default-shop.png'" class="shop-avatar" mode="aspectFill" @error="handleAvatarError" />
			<view class="shop-info">
				<text class="shop-name">{{ shopInfo.shopName || shopInfo.nickname || '商家' }}</text>
				<text class="shop-desc">品质保证，用心服务</text>
				<view class="shop-stats">
					<text class="stat-item">📦 商品 {{ shopInfo.productCount ?? 0 }}</text>
					<text class="stat-item">⭐ 评分 {{ shopInfo.avgRating ?? '0.0' }}</text>
				</view>
			</view>
		</view>

		<!-- 搜索栏 -->
		<view class="search-bar">
			<view class="search-input-wrapper">
				<text class="search-icon">🔍</text>
				<input 
					class="search-input" 
					v-model="keyword" 
					placeholder="搜索店铺内商品" 
					@confirm="handleSearch"
					@input="handleSearchInput"
				/>
				<text v-if="keyword" class="clear-icon" @click="clearSearch">✕</text>
			</view>
		</view>

		<!-- 主体内容：左菜单 + 右商品 -->
		<view class="shop-content">
			<!-- 左菜单栏 - 分类筛选 -->
			<scroll-view class="category-sidebar" scroll-y>
				<view 
					class="category-item"
					:class="['category-item', currentCategory === 0 ? 'active' : '']"
					@click="selectCategory(0)"
				>
					<text class="category-name">全部</text>
				</view>
				<view 
					class="category-item" 
					v-for="cat in categoryList" 
					:key="cat.id"
					:class="['category-item', currentCategory === cat.id ? 'active' : '']"
					@click="selectCategory(cat.id)"
				>
					<text class="category-name">{{ cat.name }}</text>
				</view>
			</scroll-view>

			<!-- 右侧商品列表 -->
			<scroll-view class="product-list" scroll-y @scrolltolower="loadMore">
				<!-- 分类标题 -->
				<view class="category-header" v-if="currentCategoryName">
					<text class="category-title">{{ currentCategoryName }}</text>
					<text class="category-count">共 {{ productList.length }} 件商品</text>
				</view>

				<!-- 横向商品卡片 -->
				<view class="product-list-horizontal">
					<view class="product-card-horizontal" v-for="item in productList" :key="item.id" @click="goToProduct(item.id)">
						<view class="product-image-wrapper">
							<image :src="getImageUrl(item.coverImg)" class="product-img-horizontal" mode="aspectFill" />
							<view class="product-sale-tag" v-if="item.isBlemish === 1">微瑕</view>
							<view class="product-sale-tag bulk" v-else-if="item.isBulk === 1">散装</view>
						</view>
						<view class="product-info-horizontal">
							<text class="product-name-horizontal">{{ item.name }}</text>
							<view class="product-meta">
								<text class="product-price-horizontal">¥{{ item.price }}</text>
								<text class="product-sales-horizontal">已售 {{ item.sales || 0 }}</text>
							</view>
						</view>
						<view class="product-arrow">›</view>
					</view>
				</view>

				<!-- 加载更多 -->
				<view class="load-more" v-if="loading">加载中...</view>
				<view class="no-more" v-if="noMore && productList.length > 0">— 没有更多了 —</view>

				<!-- 空状态 -->
				<view class="empty" v-if="!loading && productList.length === 0">
					<view class="empty-icon-wrapper">
						<text class="empty-icon">📦</text>
					</view>
					<text class="empty-title">暂无商品</text>
					<text class="empty-desc">该商家暂无商品，逛逛其他店铺吧</text>
				</view>
			</scroll-view>
		</view>
	</view>
</template>

<script setup>
	import { ref, computed } from 'vue'
	import { onLoad } from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getImageUrl } from '@/utils/image'

	const merchantId = ref(null)
	const shopInfo = ref({})
	const productList = ref([])
	const categoryList = ref([])
	const loading = ref(false)
	const noMore = ref(false)
	const pageNum = ref(1)
	const pageSize = ref(10)
	const keyword = ref('')
	const currentCategory = ref(0)

	// 当前分类名称
	const currentCategoryName = computed(() => {
		if (currentCategory.value === 0) return '全部商品'
		const cat = categoryList.value.find(c => c.id === currentCategory.value)
		return cat ? cat.name : '全部商品'
	})

	// 头像加载失败时使用默认头像
	const handleAvatarError = () => {
		shopInfo.value.shopAvatar = '/static/default-shop.png'
	}

	// 加载商家信息 - 使用公开接口
	const loadShopInfo = async () => {
		try {
			// 使用公开接口 /merchant/info/{merchantId}
			const res = await request({
				url: `/merchant/info/${merchantId.value}`
			})
			shopInfo.value = res.data || {}

		} catch (error) {
			console.error('加载商家信息失败', error)
		}
	}

	// 加载分类列表
	const loadCategories = async () => {
		try {
			const res = await request({
				url: '/category/list'
			})
			categoryList.value = res.data || []
		} catch (error) {
			console.error('加载分类失败', error)
		}
	}

	// 加载商品列表
	const loadProducts = async (reset = false) => {
		if (loading.value) return
		if (!reset && noMore.value) return

		if (reset) {
			pageNum.value = 1
			noMore.value = false
		}

		loading.value = true
		try {
			const params = {
				merchantId: merchantId.value,
				pageNum: pageNum.value,
				pageSize: pageSize.value
			}
			if (keyword.value.trim()) {
				params.keyword = keyword.value.trim()
			}
			if (currentCategory.value > 0) {
				params.categoryId = currentCategory.value
			}

			const res = await request({
				url: `/product/merchant/list`,
				params
			})

			const records = res.data.records || []

			if (reset) {
				productList.value = records
			} else {
				productList.value = [...productList.value, ...records]
			}
			noMore.value = records.length < pageSize.value
			if (records.length > 0) pageNum.value++
		} catch (error) {
			console.error('加载商品失败', error)
		} finally {
			loading.value = false
		}
	}

	// 搜索
	const handleSearch = () => {
		loadProducts(true)
	}

	// 输入搜索（防抖）
	let searchTimer = null
	const handleSearchInput = () => {
		clearTimeout(searchTimer)
		searchTimer = setTimeout(() => {
			loadProducts(true)
		}, 500)
	}

	// 清除搜索
	const clearSearch = () => {
		keyword.value = ''
		loadProducts(true)
	}

	// 选择分类
	const selectCategory = (id) => {
		currentCategory.value = id
		loadProducts(true)
	}

	// 加载更多
	const loadMore = () => {
		if (!loading.value && !noMore.value) {
			loadProducts()
		}
	}

	// 跳转商品详情
	const goToProduct = (id) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${id}`
		})
	}

	onLoad((options) => {
		if (options.merchantId) {
			merchantId.value = parseInt(options.merchantId)
		}
		loadShopInfo()
		loadCategories()
		loadProducts(true)
	})
</script>

<style scoped>
	.merchant-shop {
		height: 100vh;
		background: #f5f5f5;
		display: flex;
		flex-direction: column;
	}

	/* 店铺信息卡片 */
	.shop-header-card {
		display: flex;
		align-items: center;
		gap: 20rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		padding: 30rpx 30rpx 24rpx;
		flex-shrink: 0;
	}

	.shop-avatar {
		width: 100rpx;
		height: 100rpx;
		border-radius: 50%;
		border: 4rpx solid rgba(255, 255, 255, 0.3);
		background: #f0f0f0;
		flex-shrink: 0;
	}

	.shop-info {
		flex: 1;
		color: white;
	}

	.shop-name {
		font-size: 34rpx;
		font-weight: bold;
		display: block;
	}

	.shop-desc {
		font-size: 24rpx;
		opacity: 0.85;
		display: block;
		margin-top: 4rpx;
	}

	.shop-stats {
		display: flex;
		gap: 30rpx;
		margin-top: 8rpx;
	}

	.stat-item {
		font-size: 22rpx;
		opacity: 0.9;
	}

	/* 搜索栏 */
	.search-bar {
		background: white;
		padding: 16rpx 20rpx;
		flex-shrink: 0;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.search-input-wrapper {
		display: flex;
		align-items: center;
		background: #f5f5f5;
		border-radius: 40rpx;
		padding: 0 20rpx;
		height: 72rpx;
	}

	.search-icon {
		font-size: 28rpx;
		color: #999;
		margin-right: 12rpx;
	}

	.search-input {
		flex: 1;
		font-size: 28rpx;
		height: 72rpx;
	}

	.clear-icon {
		font-size: 28rpx;
		color: #999;
		padding: 8rpx;
	}

	/* 主体 */
	.shop-content {
		flex: 1;
		display: flex;
		overflow: hidden;
	}

	/* 左菜单栏 - 修复间距 */
	.category-sidebar {
		width: 160rpx;
		background: #f8f8f8;
		flex-shrink: 0;
		height: 100%;
		padding-top: 8rpx;
		padding-bottom: 30rpx;
		box-sizing: border-box;
	}

	.category-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 12rpx 0;
		text-align: center;
		position: relative;
		min-height: 56rpx;
	}

	.category-item.active {
		background: white;
	}

	.category-item.active::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		width: 4rpx;
		height: 32rpx;
		background: #FF6B35;
		border-radius: 0 4rpx 4rpx 0;
	}

	.category-name {
		font-size: 24rpx;
		color: #666;
		line-height: 1.2;
	}

	.category-item.active .category-name {
		color: #FF6B35;
		font-weight: 600;
	}

	/* 右侧商品列表 */
	.product-list {
		flex: 1;
		padding: 16rpx 20rpx 120rpx 20rpx;
		background: #f5f5f5;
	}

	/* 分类标题 */
	.category-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16rpx;
		padding: 0 4rpx;
	}

	.category-title {
		font-size: 28rpx;
		font-weight: 700;
		color: #1a1a1a;
		position: relative;
		padding-left: 16rpx;
	}

	.category-title::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		width: 4rpx;
		height: 24rpx;
		background: linear-gradient(180deg, #FF6B35, #FF8C42);
		border-radius: 4rpx;
	}

	.category-count {
		font-size: 22rpx;
		color: #999;
		background: #f0f0f0;
		padding: 4rpx 14rpx;
		border-radius: 30rpx;
	}

	/* 横向商品卡片 */
	.product-list-horizontal {
		padding: 0;
	}

	.product-card-horizontal {
		display: flex;
		align-items: center;
		background: white;
		border-radius: 14rpx;
		margin-bottom: 14rpx;
		padding: 14rpx 16rpx 14rpx 14rpx;
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.04);
		transition: all 0.2s ease;
	}

	.product-card-horizontal:active {
		transform: scale(0.98);
		opacity: 0.85;
	}

	.product-image-wrapper {
		position: relative;
		flex-shrink: 0;
	}

	.product-img-horizontal {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		background: #f5f5f5;
	}

	.product-sale-tag {
		position: absolute;
		top: 8rpx;
		left: 8rpx;
		background: linear-gradient(135deg, #FF4D4F, #FF7875);
		color: white;
		font-size: 18rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
		font-weight: 500;
	}

	.product-sale-tag.bulk {
		background: linear-gradient(135deg, #FAAD14, #FFC53D);
	}

	.product-info-horizontal {
		flex: 1;
		padding: 0 16rpx 0 20rpx;
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		min-width: 0;
	}

	.product-name-horizontal {
		font-size: 26rpx;
		font-weight: 500;
		color: #1a1a1a;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.product-meta {
		display: flex;
		align-items: baseline;
		gap: 16rpx;
	}

	.product-price-horizontal {
		color: #FF6B35;
		font-size: 32rpx;
		font-weight: 700;
	}

	.product-price-horizontal::before {
		content: '¥';
		font-size: 22rpx;
	}

	.product-sales-horizontal {
		font-size: 22rpx;
		color: #b0b0b0;
	}

	.product-arrow {
		font-size: 36rpx;
		color: #d0d0d0;
		padding: 0 4rpx;
		flex-shrink: 0;
		font-weight: 300;
	}

	/* 加载状态 */
	.load-more {
		text-align: center;
		padding: 30rpx 0;
		font-size: 24rpx;
		color: #999;
	}

	.no-more {
		text-align: center;
		padding: 30rpx 0;
		font-size: 24rpx;
		color: #d0d0d0;
	}

	/* 空状态 */
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 120rpx 0;
	}

	.empty-icon-wrapper {
		width: 140rpx;
		height: 140rpx;
		background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 24rpx;
		box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.04);
	}

	.empty-icon {
		font-size: 72rpx;
		opacity: 0.7;
	}

	.empty-title {
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
		margin-bottom: 8rpx;
	}

	.empty-desc {
		font-size: 24rpx;
		color: #b0b0b0;
	}
</style>