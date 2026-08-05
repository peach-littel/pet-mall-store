<template>
	<view class="product-detail">
		<!-- 轮播图 -->
		<swiper class="swiper" :autoplay="true" circular :indicator-dots="true" indicator-color="rgba(0,0,0,0.3)"
			indicator-active-color="#FF6B35">
			<swiper-item v-for="(img, index) in imageList" :key="index">
				<image :src="img" mode="aspectFill" class="swiper-img" @click="previewImage(index)" />
			</swiper-item>
		</swiper>

		<!-- 价格区域 -->
		<view class="price-card">
			<view class="price-row">
				<text class="price">¥{{ product.price }}</text>
				<view class="sales-info">
					<text>销量 {{ product.sales || 0 }}</text>
					<text class="divider">|</text>
					<text>库存 {{ product.stock || 0 }}</text>
				</view>
			</view>
			<text class="product-name">{{ product.name }}</text>
			<view class="product-status-row">
				<text class="status-tag" :class="product.status === 1 ? 'online' : 'offline'">
					{{ product.status === 1 ? '已上架' : '已下架' }}
				</text>
				<text class="category-tag">🏷️ {{ product.categoryName || '未分类' }}</text>
			</view>
		</view>

		<!-- 规格选择 -->
		<view class="sku-card" @click="showSkuPopup">
			<text class="label">已选</text>
			<text class="value">{{ selectedSkuText || '请选择规格' }}</text>
			<image src="/static/icon/arrow-right.png" class="arrow" />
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
					<image src="/static/icon/arrow-right.png" class="more-arrow" />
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
						<image :src="getImageUrl(comment.user?.avatar)" class="comment-avatar" />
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
					<!--评价图片显示 -->
					<view class="comment-images" v-if="comment.images">
						<image v-for="(img, idx) in getCommentImages(comment.images)" :key="idx" :src="getImageUrl(img)"
							mode="aspectFill" @click="previewImageFromComment(idx, getCommentImages(comment.images))" />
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

		<!-- 商品详情 - 自定义渲染 -->
		<view class="detail-card">
			<view class="title">商品详情</view>
			<view v-if="contentLoaded && parsedContent.length > 0" class="custom-content">
				<!-- 遍历解析后的内容片段 -->
				<block v-for="(item, index) in parsedContent" :key="index">
					<!-- 文本片段 -->
					<text v-if="item.type === 'text'" class="content-text">{{ item.value }}</text>
					<!-- 图片片段 -->
					<image v-else-if="item.type === 'image'" :src="item.value" mode="widthFix" class="content-image"
						@click="previewContentImage(index)" />
				</block>
			</view>
			<view class="empty-detail" v-else-if="contentLoaded && parsedContent.length === 0">
				<text class="empty-text">暂无商品详情</text>
			</view>
			<view class="empty-detail" v-else>
				<text class="empty-text">加载中...</text>
			</view>
		</view>

		<!-- 底部操作栏 -->
		<view class="footer">
			<view class="action-item" @click="goBack">
				<text class="action-icon">🔙</text>
				<text class="action-text">返回</text>
			</view>
			<view class="action-item" @click="goToEdit">
				<text class="action-icon">✏️</text>
				<text class="action-text">编辑</text>
			</view>
			<button class="cart-btn" @click="toggleStatus">
				{{ product.status === 1 ? '下架商品' : '上架商品' }}
			</button>
			<button class="buy-btn" @click="goToProductList">商品列表</button>
		</view>

		<!-- SKU选择弹窗（自定义遮罩） -->
		<view class="sku-mask" v-if="showSku" @click="closeSkuPopup">
			<view class="sku-popup" @click.stop>
				<view class="popup-header">
					<image :src="currentSkuImage" class="sku-img" @click="previewSkuImage" />
					<view class="sku-price-info">
						<text class="sku-price">¥{{ selectedSku?.skuPrice || product.price }}</text>
						<text class="sku-stock">库存 {{ selectedSku?.skuStock || 0 }}件</text>
					</view>
					<view class="close-btn" @click="closeSkuPopup">×</view>
				</view>

				<scroll-view class="sku-list" scroll-y>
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
	import {
		getImageUrl,
		getImageList,
		cleanImageUrl,
		cleanHtmlImageUrls,
		extractImagesFromHtml
	} from '@/utils/image'

	const product = ref({
		id: null,
		name: '',
		title: '',
		price: 0,
		marketPrice: 0,
		coverImg: '',
		images: [],
		stock: 0,
		sales: 0,
		skuList: [],
		categoryName: '',
		status: 1
	})
	const imageList = ref([])
	const skuList = ref([])
	const selectedSku = ref(null)
	const quantity = ref(1)
	const showSku = ref(false)
	// 解析后的内容片段
	const parsedContent = ref([])

	// 评价相关
	const commentList = ref([])
	const commentTotal = ref(0)
	const avgScore = computed(() => {
		if (commentList.value.length === 0) return '0.0'
		const total = commentList.value.reduce((sum, item) => sum + item.score, 0)
		return (total / commentList.value.length).toFixed(1)
	})

	// 商品详情内容（独立加载）
	const productContent = ref('')
	const contentLoaded = ref(false)

	//获取评价图片列表
	const getCommentImages = (images) => {
		if (!images) return []
		return getImageList(images)
	}

	/**
	 * 解析富文本 HTML，提取文本和图片
	 * 使用工具函数清理URL
	 */
	const parseRichText = (html) => {
		if (!html) return []

		const result = []

		// 提取文本内容
		let textContent = html.replace(/<img[^>]+>/g, '')
							  .replace(/<[^>]+>/g, '')
							  .trim()

		if (textContent) {
			const paragraphs = textContent.split(/\n+/).filter(p => p.trim())
			paragraphs.forEach(p => {
				result.push({
					type: 'text',
					value: p.trim()
				})
			})
		}

		// 🔥 使用工具函数提取图片并清理URL
		const images = extractImagesFromHtml(html)
		images.forEach(url => {
			result.push({
				type: 'image',
				value: url
			})
		})

		return result
	}

	/**
	 * 预览富文本中的图片
	 */
	const previewContentImage = (index) => {
		const urls = parsedContent.value
			.filter(item => item.type === 'image')
			.map(item => item.value)

		if (urls.length === 0) {
			uni.showToast({
				title: '暂无图片',
				icon: 'none'
			})
			return
		}

		const currentItem = parsedContent.value[index]
		let currentIndex = 0

		if (currentItem && currentItem.type === 'image') {
			const imageItems = parsedContent.value.filter(item => item.type === 'image')
			const foundIndex = imageItems.findIndex(item => item.value === currentItem.value)
			if (foundIndex !== -1) {
				currentIndex = foundIndex
			}
		}

		uni.previewImage({
			urls: urls,
			current: currentIndex,
			indicator: 'number'
		})
	}

	// 单独加载商品详情内容
	const loadProductContent = async (productId) => {
		try {
			const res = await request({
				url: `/product/content/${productId}`
			})

			let content = ''
			if (res && res.data) {
				content = res.data
			} else if (typeof res === 'string') {
				content = res
			} else if (res && res.code === 200) {
				content = res.data || ''
			}

			// 🔥 清理HTML中的图片URL
			const cleanedContent = cleanHtmlImageUrls(content)
			productContent.value = cleanedContent
			parsedContent.value = parseRichText(cleanedContent)

		} catch (error) {
			productContent.value = ''
			parsedContent.value = []
		} finally {
			contentLoaded.value = true
		}
	}

	const selectedSkuText = computed(() => {
		if (selectedSku.value) {
			return selectedSku.value.skuName
		}
		return ''
	})

	// 当前显示的SKU图片
	const currentSkuImage = computed(() => {
		if (selectedSku.value?.skuImg) {
			return getImageUrl(selectedSku.value.skuImg)
		}
		if (imageList.value && imageList.value.length > 0) {
			return imageList.value[0]
		}
		return getImageUrl(product.value.coverImg) || ''
	})

	// 格式化时间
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
			urls: imageList.value,
			current: index
		})
	}

	//预览评价中的图片
	const previewImageFromComment = (index, images) => {
		if (!images || images.length === 0) {
			uni.showToast({
				title: '暂无图片',
				icon: 'none'
			})
			return
		}
		const fullUrls = images.map(img => getImageUrl(img))
		uni.previewImage({
			urls: fullUrls,
			current: index,
			indicator: 'number'
		})
	}

	// 预览SKU图片
	const previewSkuImage = () => {
		const imgUrl = currentSkuImage.value
		if (imgUrl) {
			uni.previewImage({
				urls: [imgUrl],
				current: 0
			})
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
				url: `/merchant/product/${id}`
			})
			const data = res.data

			product.value = data

			// 🔥 使用 getImageList 处理图片列表
			let images = getImageList(data.coverImg)
			if (images.length === 0 && data.coverImg) {
				images = [getImageUrl(data.coverImg)]
			}
			imageList.value = images

			skuList.value = product.value.skuList || []

			if (skuList.value.length > 0) {
				selectedSku.value = skuList.value[0]
				quantity.value = 1
			}

			await loadComments()

			uni.hideLoading()

			// 异步加载商品详情内容
			loadProductContent(id)

		} catch (error) {
			uni.hideLoading()
			console.error('❌ 加载商品失败:', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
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

	// 切换上下架状态
	const toggleStatus = async () => {
		if (!product.value) return

		const newStatus = product.value.status === 1 ? 0 : 1
		const action = newStatus === 1 ? '上架' : '下架'

		try {
			uni.showLoading({
				title: '处理中...',
				mask: true
			})
			await request({
				url: `/merchant/product/${product.value.id}/status`,
				method: 'PUT',
				data: {
					status: newStatus
				}
			})
			product.value.status = newStatus
			uni.hideLoading()
			uni.showToast({
				title: `${action}成功`,
				icon: 'success'
			})
		} catch (error) {
			uni.hideLoading()
			uni.showToast({
				title: error.msg || '操作失败',
				icon: 'none'
			})
		}
	}

	// 跳转编辑
	const goToEdit = () => {
		uni.navigateTo({
			url: `/pages/merchant/product/edit?id=${product.value.id}`
		})
	}

	// 跳转商品列表
	const goToProductList = () => {
		uni.navigateBack()
	}

	// 返回上一页
	const goBack = () => {
		uni.navigateBack()
	}

	// 跳转评价列表页
	const goToCommentList = () => {
		uni.navigateTo({
			url: `/pages/comment/list?productId=${product.value.id}`
		})
	}

	onLoad((options) => {
	    const id = options.id
	    
	    if (id) {
	        loadProduct(id)
	    } else {
	        uni.showToast({
	            title: '参数错误',
	            icon: 'none'
	        })
	        setTimeout(() => uni.navigateBack(), 1500)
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
	.comment-section {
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

	.product-status-row {
		display: flex;
		gap: 16rpx;
		margin-top: 8rpx;
	}

	.status-tag {
		font-size: 22rpx;
		padding: 4rpx 20rpx;
		border-radius: 20rpx;
	}

	.status-tag.online {
		background: #E6F7E6;
		color: #52C41A;
	}

	.status-tag.offline {
		background: #F5F5F5;
		color: #999;
	}

	.category-tag {
		font-size: 22rpx;
		color: #999;
		padding: 4rpx 0;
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
		margin-top: 12rpx;
	}

	.comment-images image {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		background-color: #f5f5f5;
	}

	.view-more-btn {
		text-align: center;
		padding: 20rpx 0 10rpx;
		font-size: 26rpx;
		color: #FF6B35;
	}

	/* 商品详情区域 */
	.detail-card {
		background-color: white;
		margin-bottom: 20rpx;
		padding: 24rpx;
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

	/* 自定义渲染内容样式 */
	.custom-content {
		padding: 4rpx 0;
		overflow: hidden;
	}

	.content-text {
		font-size: 28rpx;
		color: #555;
		line-height: 1.8;
		display: block;
		margin-bottom: 16rpx;
		word-break: break-all;
	}

	.content-image {
		width: 100%;
		height: auto;
		border-radius: 12rpx;
		margin: 16rpx 0;
		background-color: #f5f5f5;
		display: block;
	}

	.empty-detail {
		padding: 60rpx 0;
		text-align: center;
	}

	.empty-text {
		font-size: 26rpx;
		color: #999;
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
		background-color: #f5f6fa;
		color: #666;
		border: 2rpx solid #e8e8e8;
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
		background-color: #f5f5f5;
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
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		padding: 12rpx 24rpx;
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