<template>
	<view class="index">
		<!-- 公告栏 -->
		<view class="notice-bar" v-if="noticeList.length > 0" @click="goToSaleList">
			<view class="notice-content">
				<swiper class="notice-swiper" vertical autoplay circular interval="3000" duration="300">
					<swiper-item v-for="(notice, index) in noticeList" :key="index">
						<text class="notice-text">{{ notice.title }}</text>
					</swiper-item>
				</swiper>
			</view>
			<view class="notice-more">
				<text>详情</text>
				<image src="/static/enter.png" class="notice-arrow" />
			</view>
		</view>

		<!-- 搜索栏 -->
		<view class="search-bar" @click="goToSearch">
			<text class="search-icon">🔍</text>
			<text class="search-placeholder">搜索商品</text>
		</view>

		<!-- 轮播图 -->
		<swiper class="swiper" :autoplay="true" circular :indicator-dots="true" indicator-color="rgba(255,255,255,0.4)"
			indicator-active-color="#ffffff">
			<swiper-item v-for="item in carouselList" :key="item.id" @click="goToProduct(item.productId)">
				<image :src="item.imgUrl" mode="aspectFill" class="swiper-image" />
			</swiper-item>
		</swiper>

		<!-- 分类导航【重点优化：放宽间距，告别拥挤】 -->
		<view class="category-nav">
			<view class="nav-item" v-for="item in categories" :key="item.id" @click="goToCategory(item.id)">
				<image v-if="item.icon && (item.icon.startsWith('http') || item.icon.startsWith('/uploads'))"
					:src="getImageUrl(item.icon)" class="nav-icon-img" mode="aspectFill" />
				<text v-else class="nav-icon-emoji">{{ item.icon || '🐾' }}</text>
				<text class="nav-name">{{ item.name }}</text>
			</view>
		</view>

		<!-- 热门推荐 -->
		<view class="section">
			<view class="section-header">
				<text class="title">热门推荐</text>
				<view class="more" @click="goToProductList">
					<text>查看更多</text>
					<image src="/static/enter.png" class="enter-icon" mode="aspectFit" />
				</view>
			</view>
			<view class="product-grid">
				<view class="product-card" v-for="item in recommendList" :key="item.id" @click="goToProduct(item.id)">
					<image :src="getFirstImage(item.coverImg)" mode="aspectFill" class="product-img" />
					<view class="product-info">
						<text class="product-name">{{ item.name }}</text>
						<text class="product-price">¥{{ item.price }}</text>
						<text class="product-sales">已售{{ item.sales || 0 }}</text>
					</view>
					<!-- 评分区域 -->
					<view class="rating-info" v-if="item.avgRating">
						<view class="stars">
							<text v-for="i in 5" :key="i"
								:class="['star', i <= Math.floor(item.avgRating) ? 'active' : '']">★</text>
						</view>
						<text class="rating-score">{{ item.avgRating }}分</text>
					</view>
					<!-- 购物车按钮 -->
					<view class="cart-btn" @click.stop="openSkuPopup(item)">
						<text class="cart-icon">🛒</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 特价活动专区【重点优化：强化视觉，更醒目】 -->
		<view class="section sale-section" v-if="saleProductList.length > 0">
			<view class="section-header sale-header">
				<view class="title-with-badge">
					<text class="sale-badge">限时捡漏</text>
					<text class="title">特价活动</text>
				</view>
				<view class="more" @click="goToSaleList">
					<text>查看更多</text>
					<image src="/static/enter.png" class="enter-icon" mode="aspectFit" />
				</view>
			</view>
			<view class="sale-grid">
				<view class="sale-card" v-for="item in saleProductList" :key="item.id" @click="goToProduct(item.id)">
					<image :src="getFirstImage(item.coverImg)" mode="aspectFill" class="sale-img" />
					<view class="sale-info">
						<text class="product-name">{{ item.name }}</text>
						<view class="sale-tag" v-if="item.type === 'nearExpiry'">⏰临期特卖</view>
						<view class="sale-tag blemish" v-else-if="item.type === 'blemish'">✨微瑕清仓</view>
						<view class="sale-tag bulk" v-else-if="item.type === 'bulk'">📦应急散装</view>
						<view class="price-row">
							<text class="product-price origin-price"
								v-if="item.originPrice">¥{{ item.originPrice }}</text>
							<text class="product-price sale-price">¥{{ item.price }}</text>
						</view>
						<view class="sale-footer">
							<text class="product-sales">已售{{ item.sales || 0 }}</text>
							<view class="rating" @click.stop="goToComment(item.id)">
								<text class="star">⭐</text>
								<text class="rate-num">{{ item.avgRating || 0 }}分</text>
								<text class="comment-count">({{ item.commentCount || 0 }})</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!--SKU选择弹窗 -->
		<view class="sku-mask" v-if="showSkuPopup" @click="closeSkuPopup">
			<view class="sku-popup" @click.stop>
				<view class="popup-header">
					<image :src="popupProduct.coverImg || popupProduct.images?.[0] || ''" class="sku-img"
						mode="aspectFill" />
					<view class="sku-info">
						<text class="sku-price">¥{{ selectedSku?.skuPrice || popupProduct.price }}</text>
						<text class="sku-stock">库存 {{ selectedSku?.skuStock || 0 }}件</text>
					</view>
					<view class="close-btn" @click="closeSkuPopup">×</view>
				</view>

				<scroll-view class="sku-list" scroll-y>
					<view class="sku-section">
						<text class="sku-label">选择规格</text>
						<view class="sku-options">
							<view v-for="sku in popupSkuList" :key="sku.id"
								:class="['sku-option', selectedSku?.id === sku.id ? 'active' : '']"
								@click="selectSku(sku)">
								{{ sku.skuName }}
								<text class="sku-option-price">¥{{ sku.skuPrice }}</text>
							</view>
						</view>
					</view>

					<view class="quantity-section">
						<text class="label">数量</text>
						<view class="quantity-control">
							<view class="btn" @click="updateQuantity(-1)">-</view>
							<text class="num">{{ popupQuantity }}</text>
							<view class="btn" @click="updateQuantity(1)">+</view>
						</view>
					</view>
				</scroll-view>

				<button class="confirm-btn" @click="confirmAddToCart">加入购物车</button>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed
	} from 'vue'
	import {
		onLoad,
		onShow,
		onUnload,
		onPullDownRefresh
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		getSaleProductList,
		getRecommendProducts
	} from '@/api/product'
	import {
		getImageUrl
	} from '@/utils/image'

	const carouselList = ref([])
	const categories = ref([])
	const recommendList = ref([])
	const saleProductList = ref([])
	const noticeList = ref([])

	const isMerchant = ref(false)

	//SKU弹窗相关
	const showSkuPopup = ref(false)
	const popupProduct = ref({})
	const popupSkuList = ref([])
	const selectedSku = ref(null)
	const popupQuantity = ref(1)

	//购物车数量
	const cartCount = ref(0)

	// 添加获取用户信息函数
	const getCurrentUser = () => {
		try {
			const userInfo = uni.getStorageSync('userInfo')
			if (!userInfo) {
				isMerchant.value = false
				return null
			}
			const user = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo
			isMerchant.value = user.role === 1
			return user
		} catch (e) {
			isMerchant.value = false
			return null
		}
	}

	// 是否有特价商品
	const hasSaleProduct = computed(() => {
		return saleProductList.value.length > 0
	})

	//更新底部导航栏购物车角标
	const updateTabBarBadge = (count) => {
		try {
			if (count > 0) {
				const badgeText = count > 99 ? '99+' : String(count)
				uni.setTabBarBadge({
					index: 3,
					text: badgeText
				})
			} else {
				// 购物车数量为0时，移除角标
				uni.removeTabBarBadge({
					index: 3
				})
			}
		} catch (e) {
			console.log('更新角标失败:', e)
		}
	}

	//加载购物车数量
	const loadCartCount = async () => {
		if (isMerchant.value) {
			cartCount.value = 0
			updateTabBarBadge(0)
			return
		}
		try {
			const res = await request({
				url: '/cart/list'
			})
			const cartList = res.data || []
			cartCount.value = cartList.reduce((sum, item) => sum + (item.num || 0), 0)
			// 更新底部导航栏角标
			updateTabBarBadge(cartCount.value)
		} catch (error) {
			console.error('加载购物车失败', error)
			cartCount.value = 0
			updateTabBarBadge(0)
		}
	}

	// 获取第一张图片
	const getFirstImage = (coverImg) => {
		if (!coverImg) return ''

		if (typeof coverImg === 'string') {
			try {
				let cleanStr = coverImg
				if (cleanStr.includes('\\"')) {
					cleanStr = cleanStr.replace(/\\"/g, '"')
				}
				const match = cleanStr.match(/\[.*\]/)
				if (match) {
					const parsed = JSON.parse(match[0])
					if (Array.isArray(parsed) && parsed.length > 0) {
						return parsed[0]
					}
				}
			} catch (e) {
				console.log('JSON解析失败，尝试其他方式:', e)
			}

			const urlMatch = coverImg.match(/https?:\/\/[^"\\]+\.(png|jpg|jpeg|gif|webp)/i)
			if (urlMatch) {
				return urlMatch[0]
			}

			if (coverImg.startsWith('http')) {
				return coverImg
			}
		}

		return coverImg
	}

	const loadCarousel = async () => {
		try {
			const res = await request({
				url: '/carousel/list'
			})
			carouselList.value = res.data || []
		} catch (error) {
			console.error('加载轮播图失败', error)
		}
	}

	const loadCategories = async () => {
		try {
			const res = await request({
				url: '/category/list',
				params: {
					_t: Date.now()
				}
			})
			categories.value = (res.data || []).slice(0, 8)
		} catch (error) {
			console.error('加载分类失败', error)
		}
	}

	const loadRecommend = async () => {
		try {
			const user = getCurrentUser()

			let merchantId = null
			if (user && user.role === 1) {
				merchantId = user.id
			}

			const res = await getRecommendProducts(6, merchantId)
			recommendList.value = res.data || []
		} catch (error) {
			console.error('加载推荐商品失败', error)
		}
	}

	const loadSaleProducts = async () => {
		try {
			const user = getCurrentUser()

			let merchantId = null
			if (user && user.role === 1) {
				merchantId = user.id
			}

			const res = await getSaleProductList(3, null, merchantId)
			saleProductList.value = (res.data || []).map(item => ({
				...item,
				avgRating: item.avgRating || 0,
				commentCount: item.commentCount || 0
			}))
		} catch (error) {
			console.error('加载特价商品失败', error)
		}
	}

	// 加载公告
	const loadNotices = async () => {
		try {
			const user = getCurrentUser()
			if (user && user.role === 1) {
				await loadSaleProducts()
				if (saleProductList.value && saleProductList.value.length > 0) {
					noticeList.value = [{
						id: 1,
						title: '🔥 您的特价商品正在热卖中！'
					}, {
						id: 2,
						title: '📦 快去查看您的特价活动商品'
					}]
				} else {
					noticeList.value = []
				}
				return
			}

			await loadSaleProducts()

			if (saleProductList.value && saleProductList.value.length > 0) {
				noticeList.value = [{
					id: 1,
					title: '🔥 特价活动火热进行中，微瑕清仓低至5折！'
				}, {
					id: 2,
					title: '📦 应急散装商品上线，解决燃眉之急！'
				}]
				return
			}

			const res = await request({
				url: '/notice/list'
			})
			noticeList.value = res.data || []
		} catch (error) {
			console.error('加载公告失败', error)
			if (saleProductList.value && saleProductList.value.length > 0) {
				noticeList.value = [{
					id: 1,
					title: '🔥 特价活动火热进行中！'
				}]
			}
		}
	}

	//打开SKU选择弹窗
	const openSkuPopup = async (product) => {
		// 商家不能购买
		if (isMerchant.value) {
			uni.showToast({
				title: '商家无法购买商品',
				icon: 'none'
			})
			return
		}

		try {
			uni.showLoading({
				title: '加载中...',
				mask: true
			})

			const res = await request({
				url: `/product/detail/${product.id}`
			})
			const detail = res.data

			popupProduct.value = detail
			popupSkuList.value = detail.skuList || []

			if (popupSkuList.value.length > 0) {
				selectedSku.value = popupSkuList.value[0]
			} else {
				// 如果没有SKU，创建一个默认的
				selectedSku.value = {
					id: null,
					skuName: '默认',
					skuPrice: detail.price,
					skuStock: detail.stock || 999
				}
			}
			popupQuantity.value = 1

			uni.hideLoading()
			showSkuPopup.value = true

		} catch (error) {
			uni.hideLoading()
			console.error('加载商品详情失败', error)
			uni.showToast({
				title: '加载失败，请重试',
				icon: 'none'
			})
		}
	}

	//关闭SKU弹窗
	const closeSkuPopup = () => {
		showSkuPopup.value = false
		selectedSku.value = null
		popupQuantity.value = 1
	}

	//选择SKU
	const selectSku = (sku) => {
		selectedSku.value = sku
	}

	//更新数量
	const updateQuantity = (delta) => {
		const newVal = popupQuantity.value + delta
		const maxStock = selectedSku.value?.skuStock || 999
		if (newVal >= 1 && newVal <= maxStock) {
			popupQuantity.value = newVal
		} else if (newVal > maxStock) {
			uni.showToast({
				title: `库存不足，最多购买${maxStock}件`,
				icon: 'none'
			})
		}
	}

	//确认加入购物车
	const confirmAddToCart = async () => {
		if (!selectedSku.value) {
			uni.showToast({
				title: '请选择规格',
				icon: 'none'
			})
			return
		}

		try {
			uni.showLoading({
				title: '加入购物车...',
				mask: true
			})

			await request({
				url: '/cart/add',
				method: 'POST',
				data: {
					productId: popupProduct.value.id,
					skuId: selectedSku.value.id,
					num: popupQuantity.value
				}
			})

			uni.hideLoading()
			uni.showToast({
				title: '已加入购物车',
				icon: 'success'
			})
			closeSkuPopup()

			//刷新购物车数量并更新角标
			await loadCartCount()

			// 触发购物车数量更新
			uni.$emit('updateCartCount')

		} catch (error) {
			uni.hideLoading()
			console.error('加入购物车失败', error)
			uni.showToast({
				title: error.msg || '加入购物车失败',
				icon: 'none'
			})
		}
	}

	// 跳转到评价页面
	const goToComment = (productId) => {
		uni.navigateTo({
			url: `/pages/product/comment?productId=${productId}`
		})
	}

	// 跳转到特价商品列表
	const goToSaleList = () => {
		uni.navigateTo({
			url: '/pages/product/saleList'
		})
	}

	const goToSearch = () => {
		uni.navigateTo({
			url: '/pages/search/index'
		})
	}

	const goToProduct = (id) => {
		if (id) {
			uni.navigateTo({
				url: `/pages/product/detail?id=${id}`
			})
		}
	}

	const goToCategory = (id) => {
		uni.navigateTo({
			url: `/pages/product/list?id=${id}`
		})
	}

	const goToProductList = () => {
		uni.navigateTo({
			url: '/pages/product/list'
		})
	}

	const loadAllData = async () => {
		getCurrentUser()
		await Promise.all([
			loadCarousel(),
			loadCategories(),
			loadRecommend(),
			loadCartCount(), //加载购物车数量并更新角标
		])

		await loadSaleProducts()
		await loadNotices()
	}

	const handleRefreshHome = () => {
		loadAllData()
	}

	//监听购物车更新事件
	const handleCartUpdate = () => {
		loadCartCount()
	}

	onLoad(() => {
		uni.$on('refreshHome', handleRefreshHome)
		uni.$on('updateCartCount', handleCartUpdate)
		loadAllData()
	})

	onShow(() => {
		loadAllData()
		loadCategories()
		loadCartCount() // 每次显示页面时刷新角标
	})

	onUnload(() => {
		uni.$off('refreshHome', handleRefreshHome)
		uni.$off('updateCartCount', handleCartUpdate)
	})

	onPullDownRefresh(async () => {
		await Promise.all([
			loadCarousel(),
			loadCategories(),
			loadRecommend(),
			loadSaleProducts(),
			loadNotices(),
			loadCartCount() //下拉刷新时也更新角标
		])
		uni.stopPullDownRefresh()
	})
</script>

<style scoped>
	/* 全局基础规范 - UI作品集友好：柔和中性、统一圆角、轻量化阴影 */
	.index {
		padding-bottom: 100rpx;
		background-color: #f7f8fa;
	}

	/* 公告栏 */
	.notice-bar {
		background: #ffffff;
		margin: 24rpx 32rpx 16rpx;
		padding: 20rpx 28rpx;
		border-radius: 16rpx;
		display: flex;
		align-items: center;
		gap: 16rpx;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
	}

	.notice-content {
		flex: 1;
		height: 40rpx;
		overflow: hidden;
	}

	.notice-swiper {
		height: 100%;
	}

	.notice-text {
		font-size: 26rpx;
		color: #444;
		line-height: 40rpx;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.notice-more {
		display: flex;
		align-items: center;
		gap: 6rpx;
		font-size: 24rpx;
		color: #666;
	}

	.notice-arrow {
		width: 24rpx;
		height: 24rpx;
		opacity: 0.6;
	}

	/* 搜索栏 */
	.search-bar {
		background-color: #ffffff;
		margin: 16rpx 32rpx;
		padding: 24rpx 32rpx;
		border-radius: 999rpx;
		display: flex;
		align-items: center;
		gap: 12rpx;
		box-shadow: 0 2rpx 14rpx rgba(0, 0, 0, 0.05);
	}

	.search-icon {
		font-size: 30rpx;
		color: #888;
	}

	.search-placeholder {
		color: #999;
		font-size: 28rpx;
	}

	/* 轮播图 */
	.swiper {
		height: 340rpx;
		margin: 0 32rpx;
		border-radius: 20rpx;
		overflow: hidden;
	}

	.swiper-image {
		width: 100%;
		height: 100%;
	}

	/* ========== 分类导航 优化：大幅加宽间距，解决拥挤 ========== */
	.category-nav {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		background-color: #ffffff;
		margin: 24rpx 32rpx;
		padding: 48rpx 16rpx;
		border-radius: 20rpx;
		box-shadow: 0 2rpx 14rpx rgba(0, 0, 0, 0.04);
		row-gap: 36rpx;
	}

	.nav-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
	}

	.nav-icon-emoji {
		font-size: 64rpx;
		width: 96rpx;
		height: 96rpx;
		text-align: center;
		line-height: 96rpx;
		background: #f7f8fa;
		border-radius: 50%;
	}

	.nav-icon-img {
		width: 76rpx;
		height: 76rpx;
		border-radius: 50%;
		flex-shrink: 0;
		background: #f7f8fa;
	}

	.nav-name {
		font-size: 26rpx;
		color: #333;
	}

	/* 通用区块 */
	.section {
		background-color: #ffffff;
		margin: 24rpx 32rpx;
		border-radius: 20rpx;
		padding: 32rpx;
		box-shadow: 0 2rpx 14rpx rgba(0, 0, 0, 0.04);
	}

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 28rpx;
	}

	.section-header .title {
		font-size: 34rpx;
		font-weight: 600;
		color: #222;
	}

	.more {
		display: flex;
		align-items: center;
		gap: 8rpx;
		font-size: 24rpx;
		color: #777;
	}

	.enter-icon {
		width: 24rpx;
		height: 24rpx;
		opacity: 0.6;
	}

	/* 热门推荐网格 */
	.product-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 24rpx;
	}

	.product-card {
		background-color: #f7f8fa;
		border-radius: 20rpx;
		overflow: hidden;
		position: relative;
	}

	.product-img {
		width: 100%;
		height: 340rpx;
	}

	.product-info {
		padding: 20rpx;
		padding-right: 80rpx;
	}

	.product-name {
		font-size: 26rpx;
		font-weight: 500;
		color: #222;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		display: block;
	}

	.product-price {
		color: #333;
		font-size: 30rpx;
		font-weight: 600;
		margin-top: 8rpx;
		display: block;
	}

	.product-sales {
		font-size: 22rpx;
		color: #888;
		margin-top: 4rpx;
		display: block;
	}

	/* 评分标签 */
	.rating-info {
		position: absolute;
		top: 290rpx;
		right: 12rpx;
		display: flex;
		align-items: center;
		gap: 6rpx;
		background-color: #ffffff;
		padding: 8rpx 14rpx;
		border-radius: 999rpx;
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.08);
	}

	.stars {
		display: flex;
		gap: 3rpx;
	}

	.stars .star {
		font-size: 20rpx;
		color: #e2e4e8;
	}

	.stars .star.active {
		color: #ffb84c;
	}

	.rating-score {
		font-size: 22rpx;
		color: #333;
		font-weight: 600;
		margin-left: 2rpx;
	}

	/* 购物车悬浮按钮 */
	.cart-btn {
		position: absolute;
		bottom: 24rpx;
		right: 24rpx;
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		background: #222;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.12);
		transition: transform 0.2s ease;
	}

	.cart-btn:active {
		transform: scale(0.94);
	}

	.cart-icon {
		font-size: 34rpx;
		color: white;
	}

	/* ========== 特价专区 强化醒目优化 ========== */
	.sale-section {
		background-color: #fff9f5;
		border: 2rpx solid #ff7d31;
	}
	.sale-header {
		margin-bottom: 36rpx;
	}
	.title-with-badge {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.sale-badge {
		background: #ff3c3c;
		color: #fff;
		font-size: 24rpx;
		padding: 6rpx 18rpx;
		border-radius: 999rpx;
		font-weight: 600;
	}
	.sale-header .title {
		font-size: 38rpx;
		font-weight: 700;
		color: #111;
	}

	.sale-grid {
		display: flex;
		flex-direction: column;
		gap: 32rpx;
	}

	.sale-card {
		display: flex;
		background-color: #ffffff;
		border-radius: 24rpx;
		overflow: hidden;
		box-shadow: 0 4rpx 16rpx rgba(255, 100, 50, 0.08);
	}

	.sale-img {
		width: 260rpx;
		height: 260rpx;
		flex-shrink: 0;
	}

	.sale-info {
		flex: 1;
		padding: 28rpx 32rpx;
	}
	.sale-info .product-name {
		font-size: 30rpx;
		font-weight: 600;
	}

	.sale-tag {
		display: inline-block;
		background-color: #eef0f4;
		color: #444;
		font-size: 22rpx;
		padding: 6rpx 16rpx;
		border-radius: 999rpx;
		margin-top: 10rpx;
	}

	.sale-tag.blemish {
		background-color: #eef4fc;
		color: #2b66cc;
		font-weight: 500;
	}

	.sale-tag.bulk {
		background-color: #f0f7ee;
		color: #3b8c41;
	}

	.price-row {
		margin-top: 14rpx;
	}

	.sale-price {
		color: #ff3c3c;
		font-size: 36rpx;
		font-weight: 700;
	}

	.origin-price {
		font-size: 26rpx;
		color: #999;
		text-decoration: line-through;
		margin-right: 16rpx;
		font-weight: normal;
	}

	.sale-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 20rpx;
	}

	.rating {
		display: flex;
		align-items: center;
		gap: 6rpx;
		background-color: #fff2e8;
		padding: 6rpx 14rpx;
		border-radius: 999rpx;
	}

	.rating .star {
		font-size: 26rpx;
	}

	.rate-num {
		font-size: 24rpx;
		color: #333;
		font-weight: 600;
	}

	.comment-count {
		font-size: 22rpx;
		color: #888;
	}

	/* SKU弹窗 */
	.sku-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background-color: rgba(0, 0, 0, 0.55);
		z-index: 999;
		display: flex;
		align-items: flex-end;
		animation: fadeIn 0.3s ease;
	}

	.sku-popup {
		background-color: white;
		border-radius: 32rpx 32rpx 0 0;
		padding: 36rpx 32rpx calc(36rpx + env(safe-area-inset-bottom));
		width: 100%;
		max-height: 72vh;
		animation: slideUp 0.3s ease;
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}

		to {
			opacity: 1;
		}
	}

	@keyframes slideUp {
		from {
			transform: translateY(100%);
		}

		to {
			transform: translateY(0);
		}
	}

	.popup-header {
		display: flex;
		gap: 24rpx;
		margin-bottom: 32rpx;
		position: relative;
	}

	.sku-img {
		width: 170rpx;
		height: 170rpx;
		border-radius: 20rpx;
		background-color: #f7f8fa;
		flex-shrink: 0;
	}

	.sku-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	.sku-price {
		color: #222;
		font-size: 44rpx;
		font-weight: 600;
	}

	.sku-stock {
		font-size: 24rpx;
		color: #888;
		margin-top: 8rpx;
	}

	.close-btn {
		position: absolute;
		right: 0;
		top: 0;
		font-size: 48rpx;
		color: #888;
		line-height: 1;
		padding: 8rpx;
	}

	.sku-list {
		max-height: 420rpx;
	}

	.sku-section {
		margin-bottom: 28rpx;
	}

	.sku-label {
		font-size: 30rpx;
		color: #222;
		margin-bottom: 20rpx;
		display: block;
		font-weight: 500;
	}

	.sku-options {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
	}

	.sku-option {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		padding: 14rpx 28rpx;
		background-color: #f7f8fa;
		border-radius: 999rpx;
		font-size: 26rpx;
		color: #555;
		border: 2rpx solid transparent;
		transition: all 0.2s ease;
	}

	.sku-option.active {
		background-color: #222;
		color: #ffffff;
		border-color: #222;
	}

	.sku-option-price {
		font-size: 22rpx;
	}

	.quantity-section {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin: 32rpx 0 24rpx;
	}

	.quantity-section .label {
		font-size: 30rpx;
		color: #222;
		font-weight: 500;
	}

	.quantity-control {
		display: flex;
		align-items: center;
		gap: 28rpx;
	}

	.quantity-control .btn {
		width: 60rpx;
		height: 60rpx;
		background-color: #f7f8fa;
		border-radius: 12rpx;
		text-align: center;
		line-height: 60rpx;
		font-size: 36rpx;
		color: #333;
		transition: background 0.2s;
	}

	.quantity-control .btn:active {
		background-color: #e2e4e8;
	}

	.quantity-control .num {
		font-size: 34rpx;
		min-width: 64rpx;
		text-align: center;
		font-weight: 500;
	}

	.confirm-btn {
		background: #222222;
		color: white;
		border-radius: 999rpx;
		height: 92rpx;
		line-height: 92rpx;
		font-size: 34rpx;
		font-weight: 500;
		margin: 0;
		width: 100%;
		border: none;
		box-shadow: 0 4rpx 18rpx rgba(0, 0, 0, 0.12);
		transition: all 0.2s ease;
	}

	.confirm-btn:active {
		opacity: 0.88;
		transform: scale(0.98);
	}
</style>