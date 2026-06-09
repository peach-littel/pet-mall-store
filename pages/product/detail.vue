<template>
	<view class="product-detail">
		<!-- 轮播图 -->
		<swiper class="swiper" :autoplay="true" circular :indicator-dots="true" indicator-color="rgba(0,0,0,0.3)"
			indicator-active-color="#FF6B35">
			<swiper-item v-for="(img, index) in product.images" :key="index">
				<image :src="img" mode="aspectFill" class="swiper-img" @click="previewImage(index)" />
			</swiper-item>
		</swiper>

		<!-- 价格区域 -->
		<view class="price-card">
			<view class="price-row">
				<text class="price">¥{{ product.price }}</text>
				<text class="market-price" v-if="product.marketPrice">¥{{ product.marketPrice }}</text>
				<view class="sales-info">
					<text>销量 {{ product.sales || 0 }}</text>
					<text class="divider">|</text>
					<text>库存 {{ product.stock || 0 }}</text>
				</view>
			</view>
			<text class="product-name">{{ product.name }}</text>
			<text class="product-title">{{ product.title }}</text>
		</view>

		<!-- 规格选择 -->
		<view class="sku-card" @click="showSkuPopup">
			<text class="label">已选</text>
			<text class="value">{{ selectedSkuText || '请选择规格' }}</text>
			<image src="/static/enter.png" class="arrow" />
		</view>

		<!-- 服务保障 -->
		<view class="service-card">
			<view class="service-item">🚚 全国包邮</view>
			<view class="service-item">🔄 7天无理由退货</view>
			<view class="service-item">✅ 正品保证</view>
		</view>

		<!-- 用户评价区域 -->
		<view class="comment-section">
			<view class="section-header">
				<text class="section-title">用户评价</text>
				<view class="section-more" @click="goToCommentList" v-if="commentTotal > 0">
					<text>查看全部{{ commentTotal }}条</text>
					<image src="/static/enter.png" class="more-arrow" />
				</view>
			</view>

			<!-- 有评价时显示评分统计和评价列表 -->
			<template v-if="commentList.length > 0">
				<!-- 评分统计 -->
				<view class="rating-summary">
					<view class="rating-score">
						<text class="score-value">{{ avgScore }}</text>
						<text class="score-total">/5</text>
					</view>
					<view class="rating-stars">
						<text v-for="i in 5" :key="i"
							:class="['star', i <= Math.floor(avgScore) ? 'active' : '']">★</text>
					</view>
					<text class="rating-count">{{ commentTotal }}条评价</text>
				</view>

				<!-- 评价列表（只显示前3条） -->
				<view class="comment-item" v-for="comment in commentList.slice(0, 3)" :key="comment.id">
					<view class="comment-header">
						<image :src="comment.user?.avatar || '/static/default-avatar.png'" class="comment-avatar" />
						<view class="comment-user-info">
							<text class="comment-nickname">{{ comment.user?.nickname || '匿名用户' }}</text>
							<view class="comment-score">
								<text v-for="i in 5" :key="i"
									:class="['star-small', i <= comment.score ? 'active' : '']">★</text>
							</view>
						</view>
						<text class="comment-time">{{ formatTime(comment.createTime) }}</text>
					</view>
					<view class="comment-content">
						<text>{{ comment.content }}</text>
					</view>
					<view class="comment-images" v-if="comment.images && comment.images.length > 0">
						<image v-for="(img, idx) in comment.images" :key="idx" :src="img" mode="aspectFill"
							@click="previewImageFromComment(idx, comment.images)" />
					</view>
				</view>

				<view class="view-more-btn" v-if="commentTotal > 3" @click="goToCommentList">
					查看全部{{ commentTotal }}条评价
				</view>
			</template>

			<!-- 没有评价时显示空状态 -->
			<template v-else>
				<view class="empty-comment">
					<view class="empty-comment-icon">📝</view>
					<text class="empty-comment-title">暂无评价</text>
					<text class="empty-comment-desc">该商品还没有用户评价，快来成为第一个评价的人吧~</text>
				</view>
			</template>
		</view>

		<!-- 商品详情 -->
		<view class="detail-card">
			<view class="title">商品详情</view>
			<rich-text :nodes="product.content" class="content" v-if="product.content" />
			<image v-for="(img, index) in product.detailImgs" :key="index" :src="img" mode="widthFix"
				class="detail-img" />
		</view>

		<!-- 底部操作栏 -->
		<view class="footer">
			<view class="action-item" @click="goToHome">
				<text class="action-icon">🏠</text>
				<text class="action-text">首页</text>
			</view>
			<view class="action-item" @click="goToCart">
				<text class="action-icon">🛒</text>
				<text class="action-text">购物车</text>
				<view class="cart-badge" v-if="cartCount > 0">{{ cartCount > 99 ? '99+' : cartCount }}</view>
			</view>
			<view class="action-item" @click="toggleCollect">
				<text class="action-icon">{{ isCollected ? '❤️' : '🤍' }}</text>
				<text class="action-text">{{ isCollected ? '已收藏' : '收藏' }}</text>
			</view>
			<button class="cart-btn" @click="addToCart">加入购物车</button>
			<button class="buy-btn" @click="buyNow">立即购买</button>
		</view>

		<!-- SKU选择弹窗（自定义遮罩） -->
		<view class="sku-mask" v-if="showSku" @click="closeSkuPopup">
			<view class="sku-popup" @click.stop>
				<view class="popup-header">
					<image :src="product.coverImg" class="sku-img" />
					<view class="sku-price-info">
						<text class="sku-price">¥{{ selectedSku?.skuPrice || product.price }}</text>
						<text class="sku-stock">库存 {{ selectedSku?.skuStock || 0 }}件</text>
					</view>
					<view class="close-btn" @click="closeSkuPopup">×</view>
				</view>

				<scroll-view class="sku-list" scroll-y>
					<!-- 直接显示SKU列表 -->
					<view class="sku-section">
						<text class="sku-label">选择规格</text>
						<view class="sku-options">
							<view v-for="sku in skuList" :key="sku.id"
								:class="['sku-option', selectedSku?.id === sku.id ? 'active' : '']"
								@click="selectSku(sku)">
								{{ sku.skuName }}
							</view>
						</view>
					</view>
				</scroll-view>

				<view class="quantity-section">
					<text class="label">数量</text>
					<view class="quantity-control">
						<view class="btn" @click="updateQuantity(-1)">-</view>
						<text class="num">{{ quantity }}</text>
						<view class="btn" @click="updateQuantity(1)">+</view>
					</view>
				</view>

				<button class="confirm-btn" @click="confirmSku">确定</button>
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
		onLoad
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

	const product = ref({
		id: null,
		name: '',
		title: '',
		price: 0,
		marketPrice: 0,
		coverImg: '',
		images: [],
		content: '',
		stock: 0,
		sales: 0,
		skuList: []
	})
	const skuList = ref([])
	const selectedSku = ref(null)
	const quantity = ref(1)
	const isCollected = ref(false)
	const cartCount = ref(0)
	const showSku = ref(false)

	// 评价相关
	const commentList = ref([])
	const commentTotal = ref(0)
	const avgScore = computed(() => {
		if (commentList.value.length === 0) return '0.0'
		const total = commentList.value.reduce((sum, item) => sum + item.score, 0)
		return (total / commentList.value.length).toFixed(1)
	})

	const selectedSkuText = computed(() => {
		if (selectedSku.value) {
			return selectedSku.value.skuName
		}
		return ''
	})

	// 格式化时间（友好显示）
	const formatTime = (dateTimeStr) => {
		if (!dateTimeStr) return ''

		const date = new Date(dateTimeStr)
		if (isNaN(date.getTime())) return ''

		const now = new Date()
		const diff = Math.floor((now - date) / 1000)

		if (diff < 60) return '刚刚'
		if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
		if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
		if (diff < 604800) return `${Math.floor(diff / 86400)}天前`

		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')

		return `${year}-${month}-${day}`
	}

	// 预览图片
	const previewImage = (index) => {
		uni.previewImage({
			urls: product.value.images,
			current: index
		})
	}

	// 预览评价中的图片
	const previewImageFromComment = (index, images) => {
		uni.previewImage({
			urls: images,
			current: index
		})
	}

	// 添加浏览记录
	const addBrowseRecord = async () => {
		const token = uni.getStorageSync('token')
		if (!token) {
			console.log('用户未登录，不保存浏览记录')
			return
		}

		if (!product.value.id) {
			console.log('商品ID不存在')
			return
		}

		try {
			await request({
				url: '/browse/add',
				method: 'POST',
				data: {
					productId: product.value.id,
					productName: product.value.name,
					productImage: product.value.coverImg || product.value.images?.[0] || '',
					productPrice: product.value.price
				}
			})
			console.log('浏览记录保存成功', product.value.id)
		} catch (error) {
			console.error('添加浏览记录失败', error)
		}
	}

	// 加载商品评价
	const loadComments = async () => {
		try {
			const res = await request({
				url: '/comment/list',
				data: {
					productId: product.value.id,
					pageNum: 1,
					pageSize: 10
				}
			})
			console.log('商品评价列表:', res.data)
			commentList.value = res.data.records || []
			commentTotal.value = res.data.total || 0
		} catch (error) {
			console.error('加载评价失败', error)
		}
	}

	// 加载商品详情
	const loadProduct = async (id) => {
		uni.showLoading({
			title: '加载中...',
			mask: true
		})
		try {
			const res = await request({
				url: `/product/detail/${id}`
			})
			product.value = res.data
			if (product.value.coverImg) {
				product.value.images = [product.value.coverImg, ...(product.value.images || [])]
			}
			skuList.value = product.value.skuList || []

			// 默认选中第一个SKU
			if (skuList.value.length > 0) {
				selectedSku.value = skuList.value[0]
				quantity.value = 1
			}

			// 商品信息加载完成后，保存浏览记录
			await addBrowseRecord()

			// 加载商品评价
			await loadComments()
		} catch (error) {
			console.error('加载商品失败', error)
		} finally {
			uni.hideLoading()
		}
	}

	// 检查收藏状态
	const checkCollect = async (id) => {
		try {
			const res = await request({
				url: `/collect/isCollect?productId=${id}`
			})
			isCollected.value = res.data
		} catch (error) {
			console.error('检查收藏失败', error)
		}
	}

	// 加载购物车数量
	const loadCartCount = async () => {
		try {
			const res = await request({
				url: '/cart/list'
			})
			cartCount.value = (res.data || []).reduce((sum, item) => sum + item.num, 0)
		} catch (error) {
			console.error('加载购物车失败', error)
		}
	}

	// 显示SKU弹窗
	const showSkuPopup = () => {
		showSku.value = true
	}

	// 关闭SKU弹窗
	const closeSkuPopup = () => {
		showSku.value = false
	}

	// 选择SKU
	const selectSku = (sku) => {
		selectedSku.value = sku
		quantity.value = 1
	}

	// 更新数量
	const updateQuantity = (delta) => {
		const newVal = quantity.value + delta
		const maxStock = selectedSku.value?.skuStock || product.value.stock || 999
		if (newVal >= 1 && newVal <= maxStock) {
			quantity.value = newVal
		} else if (newVal > maxStock) {
			uni.showToast({
				title: `库存不足，最多购买${maxStock}件`,
				icon: 'none'
			})
		}
	}

	// 确认SKU
	const confirmSku = () => {
		if (!selectedSku.value) {
			uni.showToast({
				title: '请选择规格',
				icon: 'none'
			})
			return
		}
		closeSkuPopup()
	}

	// 加入购物车
	const addToCart = async () => {
		if (!selectedSku.value) {
			showSkuPopup()
			return
		}

		try {
			await request({
				url: '/cart/add',
				method: 'POST',
				data: {
					productId: product.value.id,
					skuId: selectedSku.value.id,
					num: quantity.value
				}
			})
			uni.showToast({
				title: '已加入购物车',
				icon: 'success'
			})
			loadCartCount()
		} catch (error) {
			console.error('加入购物车失败', error)
		}
	}

	// 立即购买
	const buyNow = () => {
		if (!selectedSku.value) {
			showSkuPopup()
			return
		}

		console.log('立即购买参数:', {
			skuId: selectedSku.value.id,
			num: quantity.value,
			productId: product.value.id
		})

		uni.navigateTo({
			url: `/pages/order/confirm?skuId=${selectedSku.value.id}&num=${quantity.value}&productId=${product.value.id}`
		})
	}

	// 切换收藏
	const toggleCollect = async () => {
		try {
			if (isCollected.value) {
				await request({
					url: `/collect/cancel/${product.value.id}`,
					method: 'DELETE'
				})
				isCollected.value = false
				uni.showToast({
					title: '已取消收藏',
					icon: 'none'
				})
			} else {
				await request({
					url: `/collect/add?productId=${product.value.id}`,
					method: 'POST'
				})
				isCollected.value = true
				uni.showToast({
					title: '收藏成功',
					icon: 'success'
				})
			}
		} catch (error) {
			console.error('收藏操作失败', error)
		}
	}

	// 跳转评价列表页
	const goToCommentList = () => {
		uni.navigateTo({
			url: `/pages/comment/list?productId=${product.value.id}`
		})
	}

	// 跳转
	const goToHome = () => {
		uni.switchTab({
			url: '/pages/index/index'
		})
	}

	// 跳转购物车
	const goToCart = () => {
		uni.showLoading({
			title: '加载中...',
			mask: true
		})
		request({
				url: '/cart/list'
			})
			.then(res => {
				uni.hideLoading()
				const cartList = res.data || []
				if (cartList.length === 0) {
					uni.showModal({
						title: '购物车',
						content: '购物车还是空的，去逛逛吧~',
						confirmText: '去逛逛',
						success: (modalRes) => {
							if (modalRes.confirm) {
								uni.switchTab({
									url: '/pages/index/index'
								})
							}
						}
					})
					return
				}

				let totalPrice = 0
				let itemsHtml = cartList.slice(0, 3).map(item => {
					totalPrice += item.skuPrice * item.num
					return `${item.productName} x${item.num}  ¥${item.skuPrice * item.num}`
				}).join('\n')

				if (cartList.length > 3) {
					itemsHtml += `\n...共${cartList.length}件商品`
				}

				uni.showModal({
					title: `购物车 (${cartList.length}件商品)`,
					content: `${itemsHtml}\n\n总计：¥${totalPrice.toFixed(2)}`,
					confirmText: '去结算',
					cancelText: '继续逛逛',
					success: (modalRes) => {
						if (modalRes.confirm) {
							uni.switchTab({
								url: '/pages/cart/index'
							})
						}
					}
				})
			})
			.catch(err => {
				uni.hideLoading()
				console.error('获取购物车失败', err)
			})
	}

	onLoad((options) => {
		const id = options.id
		if (id) {
			loadProduct(id)
			checkCollect(id)
			loadCartCount()
		}
	})
</script>

<style scoped>
	.product-detail {
		padding-bottom: 120rpx;
		background-color: #f5f5f5;
	}

	.swiper {
		height: 600rpx;
	}

	.swiper-img {
		width: 100%;
		height: 100%;
	}

	.price-card,
	.sku-card,
	.service-card,
	.comment-section,
	.detail-card {
		background-color: white;
		margin-bottom: 20rpx;
		padding: 24rpx;
	}

	.price-card {
		border-radius: 0 0 20rpx 20rpx;
	}

	.price-row {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 12rpx;
	}

	.price {
		color: #FF6B35;
		font-size: 44rpx;
		font-weight: bold;
	}

	.market-price {
		color: #999;
		font-size: 26rpx;
		text-decoration: line-through;
	}

	.sales-info {
		margin-left: auto;
		font-size: 24rpx;
		color: #999;
	}

	.divider {
		margin: 0 8rpx;
	}

	.product-name {
		font-size: 32rpx;
		font-weight: bold;
		margin: 16rpx 0 8rpx;
		display: block;
	}

	.product-title {
		color: #666;
		font-size: 26rpx;
		display: block;
	}

	.sku-card,
	.service-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.sku-card .label {
		color: #999;
		font-size: 28rpx;
	}

	.sku-card .value {
		flex: 1;
		margin-left: 24rpx;
		color: #333;
		font-size: 28rpx;
	}

	.sku-card .arrow {
		width: 32rpx;
		height: 32rpx;
	}

	.service-card {
		display: flex;
		gap: 30rpx;
		font-size: 24rpx;
		color: #666;
	}

	/* 评价区域样式 */
	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 20rpx;
	}

	.section-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}

	.section-more {
		display: flex;
		align-items: center;
		gap: 8rpx;
		font-size: 24rpx;
		color: #999;
	}

	.more-arrow {
		width: 24rpx;
		height: 24rpx;
		opacity: 0.6;
	}
	
	/* 空评价状态样式 */
	.empty-comment {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 60rpx 40rpx;
		background-color: #f9f9f9;
		border-radius: 16rpx;
	}
	
	.empty-comment-icon {
		font-size: 80rpx;
		color: #ccc;
		margin-bottom: 20rpx;
	}
	
	.empty-comment-title {
		font-size: 28rpx;
		color: #999;
		margin-bottom: 12rpx;
	}
	
	.empty-comment-desc {
		font-size: 24rpx;
		color: #bbb;
		text-align: center;
	}

	.rating-summary {
		display: flex;
		align-items: center;
		gap: 20rpx;
		padding-bottom: 20rpx;
		border-bottom: 1rpx solid #f0f0f0;
		margin-bottom: 20rpx;
	}

	.rating-score {
		display: flex;
		align-items: baseline;
	}

	.score-value {
		font-size: 48rpx;
		font-weight: bold;
		color: #FF6B35;
	}

	.score-total {
		font-size: 28rpx;
		color: #999;
	}

	.rating-stars {
		display: flex;
		gap: 4rpx;
	}

	.rating-stars .star {
		font-size: 28rpx;
		color: #ddd;
	}

	.rating-stars .star.active {
		color: #FFC107;
	}

	.rating-count {
		font-size: 24rpx;
		color: #999;
	}

	.comment-item {
		padding: 20rpx 0;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.comment-item:last-child {
		border-bottom: none;
	}

	.comment-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-bottom: 12rpx;
	}

	.comment-avatar {
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
	}

	.comment-user-info {
		flex: 1;
	}

	.comment-nickname {
		font-size: 26rpx;
		font-weight: 500;
		color: #333;
		display: block;
	}

	.comment-score {
		margin-top: 6rpx;
	}

	.star-small {
		font-size: 22rpx;
		color: #ddd;
		margin-right: 2rpx;
	}

	.star-small.active {
		color: #FFC107;
	}

	.comment-time {
		font-size: 22rpx;
		color: #999;
	}

	.comment-content {
		font-size: 26rpx;
		color: #333;
		line-height: 1.5;
		margin-bottom: 12rpx;
	}

	.comment-images {
		display: flex;
		gap: 12rpx;
		flex-wrap: wrap;
	}

	.comment-images image {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
	}

	.view-more-btn {
		text-align: center;
		padding: 20rpx 0 10rpx;
		font-size: 26rpx;
		color: #FF6B35;
	}

	.detail-card .title {
		font-size: 28rpx;
		font-weight: 500;
		margin-bottom: 20rpx;
		position: relative;
		padding-left: 20rpx;
	}

	.detail-card .title::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		width: 6rpx;
		height: 28rpx;
		background-color: #FF6B35;
		border-radius: 4rpx;
	}

	.detail-img {
		width: 100%;
	}

	.footer {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		background-color: white;
		display: flex;
		align-items: center;
		padding: 16rpx 24rpx;
		border-top: 1rpx solid #f0f0f0;
		gap: 16rpx;
		z-index: 100;
	}

	.action-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		position: relative;
		padding: 8rpx 0;
		min-width: 80rpx;
	}

	.action-icon {
		font-size: 44rpx;
	}

	.action-text {
		font-size: 20rpx;
		color: #666;
		margin-top: 4rpx;
	}

	.cart-badge {
		position: absolute;
		top: -8rpx;
		right: 12rpx;
		background-color: #FF4D4F;
		color: white;
		font-size: 20rpx;
		border-radius: 20rpx;
		padding: 0 8rpx;
		min-width: 32rpx;
		text-align: center;
	}

	.cart-btn,
	.buy-btn {
		flex: 1;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 60rpx;
		font-size: 28rpx;
		border: none;
		margin: 0;
	}

	.cart-btn {
		background-color: #FFF3E8;
		color: #FF6B35;
	}

	.buy-btn {
		background-color: #FF6B35;
		color: white;
	}

	/* SKU弹窗 */
	.sku-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background-color: rgba(0, 0, 0, 0.5);
		z-index: 200;
		display: flex;
		align-items: flex-end;
	}

	.sku-popup {
		background-color: white;
		border-radius: 32rpx 32rpx 0 0;
		padding: 30rpx;
		max-height: 70vh;
		width: 100%;
	}

	.popup-header {
		display: flex;
		gap: 20rpx;
		margin-bottom: 30rpx;
		position: relative;
	}

	.sku-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 16rpx;
	}

	.sku-price-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	.sku-price {
		color: #FF6B35;
		font-size: 40rpx;
		font-weight: bold;
	}

	.sku-stock {
		font-size: 24rpx;
		color: #999;
		margin-top: 8rpx;
	}

	.close-btn {
		position: absolute;
		right: 0;
		top: 0;
		font-size: 48rpx;
		color: #999;
		line-height: 1;
	}

	.sku-list {
		max-height: 400rpx;
	}

	.sku-section {
		margin-bottom: 24rpx;
	}

	.sku-label {
		font-size: 28rpx;
		color: #333;
		margin-bottom: 16rpx;
		display: block;
	}

	.sku-options {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
	}

	.sku-option {
		padding: 16rpx 32rpx;
		background-color: #f5f5f5;
		border-radius: 60rpx;
		font-size: 26rpx;
		color: #666;
	}

	.sku-option.active {
		background-color: #FF6B35;
		color: white;
	}

	.quantity-section {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin: 30rpx 0;
	}

	.quantity-section .label {
		font-size: 28rpx;
		color: #333;
	}

	.quantity-control {
		display: flex;
		align-items: center;
		gap: 24rpx;
	}

	.quantity-control .btn {
		width: 56rpx;
		height: 56rpx;
		background-color: #f5f5f5;
		border-radius: 8rpx;
		text-align: center;
		line-height: 56rpx;
		font-size: 36rpx;
	}

	.quantity-control .num {
		font-size: 32rpx;
		min-width: 60rpx;
		text-align: center;
	}

	.confirm-btn {
		background-color: #FF6B35;
		color: white;
		border-radius: 60rpx;
		height: 88rpx;
		line-height: 88rpx;
		font-size: 32rpx;
		margin: 0;
		width: 100%;
	}
</style>