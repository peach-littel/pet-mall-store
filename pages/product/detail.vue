<template>
	<view class="product-detail">
		<!-- 轮播图区域 -->
		<view class="swiper-wrapper">
			<swiper class="swiper" :autoplay="true" circular :indicator-dots="true" indicator-color="rgba(0,0,0,0.3)"
				indicator-active-color="#FF6B35">
				<swiper-item v-for="(img, index) in product.images" :key="index">
					<image :src="img" mode="aspectFill" class="swiper-img" @click="previewImage(index)" />
				</swiper-item>
			</swiper>
			<!-- 分享悬浮按钮 -->
			<view class="share-btn" @click="handleShare">
				<text class="share-icon">📤</text>
				<text class="share-text">分享</text>
			</view>
		</view>

		<!-- 价格卡片 -->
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

		<!-- 规格选择卡片 -->
		<view class="sku-card" @click="showSkuPopup">
			<text class="label">已选</text>
			<text class="value">{{ selectedSkuText || '请选择规格' }}</text>
			<image src="/static/enter.png" class="arrow" />
		</view>

		<!-- 服务保障栏 -->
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

			<template v-if="commentList.length > 0">
				<!-- 评分汇总 -->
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

				<!-- 评价列表 仅展示前3条 -->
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
					<view class="comment-images" v-if="comment.images">
						<image v-for="(img, idx) in getCommentImages(comment.images)" :key="idx" :src="getImageUrl(img)"
							mode="aspectFill" @click="previewImageFromComment(idx, getCommentImages(comment.images))" />
					</view>
				</view>

				<view class="view-more-btn" v-if="commentTotal > 3" @click="goToCommentList">
					查看全部{{ commentTotal }}条评价
				</view>
			</template>

			<!-- 评价空状态 -->
			<template v-else>
				<view class="empty-comment">
					<view class="empty-comment-icon">📝</view>
					<text class="empty-comment-title">暂无评价</text>
					<text class="empty-comment-desc">该商品还没有用户评价，快来成为第一个评价的人吧~</text>
				</view>
			</template>
		</view>

		<!-- 商家店铺入口 -->
		<view class="merchant-entry" v-if="product.merchantId" @click="goToMerchantShop">
			<view class="merchant-left">
				<view class="merchant-avatar-wrapper">
					<image :src="product.merchantAvatar || '/static/default-shop.png'" class="merchant-avatar"
						mode="aspectFill" />
					<view class="merchant-badge">店铺</view>
				</view>
				<view class="merchant-info">
					<view class="merchant-name-row">
						<text class="merchant-name">{{ product.merchantName || '官方自营' }}</text>
						<view class="merchant-verified">✓ 已认证</view>
					</view>
					<view class="merchant-stats">
						<text class="stat-item">⭐评分 {{ product.merchantAvgRating?.toFixed(1) || '0.0' }}</text>
						<text class="stat-divider">|</text>
						<text class="stat-item">📦 好评率 {{ product.merchantGoodRate?.toFixed(1) || 0 }}%</text>
					</view>
				</view>
			</view>
			<view class="merchant-right">
				<text class="merchant-btn">进店逛逛</text>
				<text class="merchant-arrow">›</text>
			</view>
		</view>

		<!-- 商品详情区域 -->
		<view class="detail-card">
			<view class="title">商品详情</view>
			<view v-if="contentLoaded && parsedContent.length > 0" class="custom-content">
				<block v-for="(item, index) in parsedContent" :key="index">
					<text v-if="item.type === 'text'" class="content-text">{{ item.value }}</text>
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

		<!-- 底部固定操作栏 -->
		<view class="footer">
			<view class="action-item" @click="goToHome">
				<text class="action-icon">🏠</text>
				<text class="action-text">首页</text>
			</view>
			<view class="action-item" @click="toggleCollect">
				<text class="action-icon">{{ isCollected ? '❤️' : '🤍' }}</text>
				<text class="action-text">{{ isCollected ? '已收藏' : '收藏' }}</text>
			</view>
			<view class="action-item" v-if="!isMerchant || (isMerchant && product.merchantId !== getUserId())"
				@click="contactMerchant">
				<text class="action-icon">💬</text>
				<text class="action-text">联系商家</text>
			</view>
			<template v-if="!isMerchant">
				<button class="cart-btn" @click="addToCart">加入购物车</button>
				<button class="buy-btn" @click="buyNow">立即购买</button>
			</template>
			<template v-else>
				<view class="merchant-tip">⚠️ 商家无法购买</view>
			</template>
		</view>

		<!-- SKU底部弹窗 -->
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

	<!-- 可拖拽悬浮购物车 -->
	<view v-if="!isMerchant" class="float-cart" @touchstart="onTouchStart($event)" @touchmove="onTouchMove($event)"
		@touchend="onTouchEnd($event)" :style="{ top: floatY + 'px', right: floatRight + 'px' }">
		<text class="float-cart-icon">🛒</text>
		<view class="float-cart-badge" v-if="cartCount > 0">{{ cartCount > 99 ? '99+' : cartCount }}</view>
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
		onUnload
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		getImageUrl
	} from '@/utils/image'
	import {
		sendMessage,
		createSession
	} from '@/api/chat'

	// 商品基础数据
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
		skuList: []
	})
	const skuList = ref([])
	const selectedSku = ref(null)
	const quantity = ref(1)
	const isCollected = ref(false)
	const cartCount = ref(0)
	const showSku = ref(false)
	const parsedContent = ref([])

	// 评价数据
	const commentList = ref([])
	const commentTotal = ref(0)
	const avgScore = computed(() => {
		if (commentList.value.length === 0) return '0.0'
		const total = commentList.value.reduce((sum, item) => sum + item.score, 0)
		return (total / commentList.value.length).toFixed(1)
	})

	// 详情富文本
	const contentLoaded = ref(false)
	// 悬浮购物车拖拽
	const floatY = ref(300)
	const floatRight = ref(20)
	const startY = ref(0)
	const startFloatY = ref(0)
	const isDragging = ref(false)
	const touchStartTime = ref(0)
	const windowHeight = ref(0)
	const footerHeight = ref(120)
	const FLOAT_CART_POSITION_KEY = 'float_cart_position'
	const WELCOME_KEY_PREFIX = 'welcome_sent_merchant_'

	// 加载本地悬浮窗位置
	const loadFloatPosition = () => {
		try {
			const saved = uni.getStorageSync(FLOAT_CART_POSITION_KEY)
			if (saved) {
				const position = typeof saved === 'string' ? JSON.parse(saved) : saved
				if (position.y) floatY.value = position.y
				if (position.right) floatRight.value = position.right
			}
		} catch (e) {
			console.log('读取悬浮窗位置失败', e)
		}
	}
	// 持久化悬浮窗位置
	const saveFloatPosition = () => {
		try {
			uni.setStorageSync(FLOAT_CART_POSITION_KEY, JSON.stringify({
				y: floatY.value,
				right: floatRight.value
			}))
		} catch (e) {
			console.log('保存悬浮窗位置失败', e)
		}
	}

	// 获取屏幕尺寸
	const getWindowInfo = () => {
		const info = uni.getWindowInfo()
		windowHeight.value = info.windowHeight
		loadFloatPosition()
		setTimeout(() => {
			uni.createSelectorQuery().select('.footer').boundingClientRect(res => {
				footerHeight.value = res?.[0]?.height || 120
			}).exec()
		}, 250)
	}

	// 拖拽逻辑
	const onTouchStart = (e) => {
		e.stopPropagation()
		e.preventDefault()
		const touch = e.touches[0]
		if (!touch) return
		startY.value = touch.clientY
		startFloatY.value = floatY.value
		isDragging.value = false
		touchStartTime.value = Date.now()
	}
	const onTouchMove = (e) => {
		e.stopPropagation()
		e.preventDefault()
		const touch = e.touches[0]
		if (!touch) return
		const deltaY = touch.clientY - startY.value
		const newY = startFloatY.value + deltaY
		const bottomLimit = windowHeight.value - footerHeight.value - 20
		floatY.value = Math.max(20, Math.min(newY, bottomLimit))
		isDragging.value = true
	}
	const onTouchEnd = (e) => {
		e.stopPropagation()
		const duration = Date.now() - touchStartTime.value
		const isClick = !isDragging.value && duration < 300
		if (isClick) goToCart()
		if (isDragging.value) saveFloatPosition()
		isDragging.value = false
	}

	// 判断商家身份
	const isMerchant = computed(() => {
		try {
			const userStr = uni.getStorageSync('userInfo')
			if (!userStr) return false
			const user = JSON.parse(userStr)
			return user.role === 1
		} catch {
			return false
		}
	})
	const getUserId = () => {
		try {
			const userStr = uni.getStorageSync('userInfo')
			return userStr ? JSON.parse(userStr).id : null
		} catch {
			return null
		}
	}

	// 解析评论图片
	const getCommentImages = (images) => {
		if (!images) return []
		if (typeof images === 'string') {
			try {
				const arr = JSON.parse(images)
				return Array.isArray(arr) ? arr : [images]
			} catch {
				return images.includes(',') ? images.split(',').filter(Boolean) : [images]
			}
		}
		return Array.isArray(images) ? images : []
	}

	// 富文本解析
	const parseRichText = (html) => {
		if (!html) return []
		const result = []
		const imgList = []
		const regImg = /<img[^>]+src=["']([^"']+)["']/gi
		let match
		while ((match = regImg.exec(html))) imgList.push(match[1].trim())
		const text = html.replace(/<[^>]+>/g, '').trim()
		if (text) result.push({
			type: 'text',
			value: text
		})
		imgList.forEach(url => result.push({
			type: 'image',
			value: url
		}))
		return result
	}

	// 图片预览
	const previewContentImage = (index) => {
		const urls = parsedContent.value.filter(i => i.type === 'image').map(i => i.value)
		if (!urls.length) return uni.showToast({
			title: '暂无图片',
			icon: 'none'
		})
		let current = 0
		const imgArr = parsedContent.value.filter(i => i.type === 'image')
		const item = parsedContent.value[index]
		if (item?.type === 'image') current = imgArr.findIndex(i => i.value === item.value)
		uni.previewImage({
			urls,
			current,
			indicator: 'number'
		})
	}

	// 加载商品详情图文
	const loadProductContent = async (id) => {
		try {
			const res = await request({
				url: `/product/content/${id}`
			})
			const content = res.data || ''
			parsedContent.value = parseRichText(content)
		} catch (err) {
			parsedContent.value = []
		} finally {
			contentLoaded.value = true
		}
	}

	// 计算选中规格文案
	const selectedSkuText = computed(() => selectedSku.value?.skuName || '')
	const currentSkuImage = computed(() => {
		return selectedSku.value?.skuImg || product.value.images?.[0] || product.value.coverImg || ''
	})

	// 时间格式化
	const formatTime = (str) => {
		if (!str) return ''
		const date = new Date(str)
		if (isNaN(date.getTime())) return ''
		const now = new Date()
		const diff = Math.floor((now - date) / 1000)
		if (diff < 60) return '刚刚'
		if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
		if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
		if (diff < 604800) return `${Math.floor(diff / 86400)}天前`
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
	}

	// 图片预览公共方法
	const previewImage = (index) => uni.previewImage({
		urls: product.value.images,
		current: index
	})
	const previewImageFromComment = (index, list) => {
		const urls = list.map(img => getImageUrl(img))
		uni.previewImage({
			urls,
			current: index,
			indicator: 'number'
		})
	}
	const previewSkuImage = () => currentSkuImage.value && uni.previewImage({
		urls: [currentSkuImage.value],
		current: 0
	})

	// 浏览记录、评价、商品详情加载
	const addBrowseRecord = async () => {
		const token = uni.getStorageSync('token')
		if (!token || !product.value.id) return
		try {
			await request({
				url: '/browse/add',
				method: 'POST',
				data: {
					productId: product.value.id,
					productName: product.value.name,
					productImage: product.value.images?.[0] || product.value.coverImg,
					productPrice: product.value.price
				}
			})
		} catch (err) {}
	}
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
		} catch (err) {}
	}
	const loadProduct = async (id) => {
		uni.showLoading({
			title: '加载中',
			mask: true
		})
		try {
			const res = await request({
				url: `/product/detail/${id}`
			})
			const data = res.data
			product.value = data
			// 商家权限校验
			const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
			if (userInfo.role === 1 && data.merchantId !== userInfo.id) {
				uni.hideLoading()
				uni.showToast({
					title: '无权查看',
					icon: 'none'
				})
				return setTimeout(() => uni.navigateBack(), 1500)
			}
			// 图片兼容处理
			if (!product.value.images?.length) {
				try {
					const arr = JSON.parse(product.value.coverImg)
					product.value.images = Array.isArray(arr) ? arr : [product.value.coverImg]
				} catch {
					product.value.images = [product.value.coverImg]
				}
			}
			skuList.value = product.value.skuList || []
			if (skuList.value.length) {
				selectedSku.value = skuList.value[0]
				quantity.value = 1
			}
			await Promise.all([addBrowseRecord(), loadComments()])
			loadProductContent(id)
		} catch (err) {
			console.error('商品加载失败', err)
		} finally {
			uni.hideLoading()
		}
	}

	// 页面跳转
	const goToMerchantShop = () => {
		if (!product.value.merchantId) return uni.showToast({
			title: '暂无商家',
			icon: 'none'
		})
		uni.navigateTo({
			url: `/pages/merchant/shop?merchantId=${product.value.merchantId}`
		})
	}
	const goToCommentList = () => uni.navigateTo({
		url: `/pages/comment/list?productId=${product.value.id}`
	})
	const goToHome = () => uni.switchTab({
		url: '/pages/index/index'
	})
	const goToCart = () => {
		if (isMerchant.value) return uni.showToast({
			title: '商家不可使用购物车',
			icon: 'none'
		})
		uni.switchTab({
			url: '/pages/cart/index'
		})
	}

	// 收藏、购物车、购买、规格弹窗
	const checkCollect = async (id) => {
		try {
			const res = await request({
				url: `/collect/isCollect?productId=${id}`
			})
			isCollected.value = res.data
		} catch {}
	}
	const loadCartCount = async () => {
		if (isMerchant.value) return cartCount.value = 0
		try {
			const res = await request({
				url: '/cart/list'
			})
			cartCount.value = (res.data || []).reduce((sum, item) => sum + item.num, 0)
		} catch {}
	}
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
		} catch {
			uni.showToast({
				title: '操作失败',
				icon: 'none'
			})
		}
	}

	const showSkuPopup = () => showSku.value = true
	const closeSkuPopup = () => showSku.value = false
	const selectSku = (sku) => {
		selectedSku.value = sku
		quantity.value = 1
	}
	const updateQuantity = (delta) => {
		const maxStock = selectedSku.value?.skuStock || product.value.stock || 999
		const newNum = quantity.value + delta
		if (newNum >= 1 && newNum <= maxStock) quantity.value = newNum
		else if (newNum > maxStock) uni.showToast({
			title: `最多购买${maxStock}件`,
			icon: 'none'
		})
	}
	const confirmSku = () => {
		if (!selectedSku.value) return uni.showToast({
			title: '请选择规格',
			icon: 'none'
		})
		closeSkuPopup()
	}

	const addToCart = async () => {
		if (isMerchant.value) return uni.showToast({
			title: '商家不可加入购物车',
			icon: 'none'
		})
		if (!selectedSku.value) return showSkuPopup()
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
				title: '加入购物车成功',
				icon: 'success'
			})
			loadCartCount()
		} catch {
			uni.showToast({
				title: '添加失败',
				icon: 'none'
			})
		}
	}
	const buyNow = () => {
		if (isMerchant.value) return uni.showToast({
			title: '商家无法下单',
			icon: 'none'
		})
		if (!selectedSku.value) return showSkuPopup()
		uni.navigateTo({
			url: `/pages/order/confirm?skuId=${selectedSku.value.id}&num=${quantity.value}&productId=${product.value.id}`
		})
	}

	// 联系商家会话
	const contactMerchant = async () => {
		if (isMerchant.value) return uni.showToast({
			title: '商家无法发起聊天',
			icon: 'none'
		})
		const merchantId = product.value.merchantId
		if (!merchantId) return uni.showToast({
			title: '暂无商家',
			icon: 'none'
		})
		const userId = getUserId()
		uni.showLoading({
			title: '连接会话中'
		})
		try {
			const res = await createSession(userId, merchantId)
			if (res.code === 200) {
				const sessionId = res.data.sessionId
				const key = `${WELCOME_KEY_PREFIX}${merchantId}_${userId}`
				if (!uni.getStorageSync(key)) {
					const shopInfo = await request({
						url: `/merchant/info/${merchantId}`
					})
					const name = shopInfo.data?.shopName || '商家'
					await sendMessage({
						sessionId,
						senderId: merchantId,
						receiverId: userId,
						messageType: 1,
						content: `您好~我是${name}商家，请问有什么可以帮您？🤗`
					})
					uni.setStorageSync(key, true)
				}
				uni.navigateTo({
					url: `/pages/chat/detail?partnerId=${merchantId}&partnerName=${encodeURIComponent('商家')}`
				})
			}
		} catch {
			uni.showToast({
				title: '会话创建失败',
				icon: 'none'
			})
		} finally {
			uni.hideLoading()
		}
	}

	// 分享
	const handleShare = () => uni.showToast({
		title: '点击右上角分享按钮',
		icon: 'none'
	})
	const onShareAppMessage = () => ({
		title: product.value.name || '好物推荐',
		path: `/pages/product/detail?id=${product.value.id}`,
		imageUrl: product.value.images?.[0] || product.value.coverImg
	})

	// 生命周期
	onLoad((options) => {
		const id = options.id
		if (id) {
			getWindowInfo()
			loadProduct(id)
			checkCollect(id)
			loadCartCount()
		}
	})
	onShow(() => loadFloatPosition())
	onUnload(() => saveFloatPosition())
</script>

<style scoped>
	/* 全局基础规范 */
	.product-detail {
		background-color: #f5f5f7;
		padding-bottom: 130rpx;
	}

	/* 轮播图 */
	.swiper-wrapper {
		position: relative;
	}

	.swiper {
		height: 680rpx;
	}

	.swiper-img {
		width: 100%;
		height: 100%;
	}

	.share-btn {
		position: absolute;
		top: 36rpx;
		right: 36rpx;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 14rpx 24rpx;
		background: rgba(0, 0, 0, 0.45);
		backdrop-filter: blur(8rpx);
		border-radius: 60rpx;
		color: #fff;
	}

	.share-icon {
		font-size: 30rpx;
	}

	.share-text {
		font-size: 24rpx;
	}

	/* 卡片通用统一样式 */
	.price-card,
	.sku-card,
	.service-card,
	.comment-section,
	.detail-card {
		background: #ffffff;
		margin-bottom: 20rpx;
		padding: 30rpx;
	}

	.price-card {
		border-radius: 0 0 28rpx 28rpx;
	}

	.sku-card,
	.service-card {
		border-radius: 20rpx;
	}

	.comment-section,
	.detail-card {
		border-radius: 20rpx;
	}

	/* 价格区域 */
	.price-row {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 16rpx;
	}

	.price {
		font-size: 50rpx;
		font-weight: 700;
		color: #FF6B35;
	}

	.market-price {
		font-size: 28rpx;
		color: #999;
		text-decoration: line-through;
	}

	.sales-info {
		margin-left: auto;
		font-size: 26rpx;
		color: #888;
	}

	.divider {
		margin: 0 10rpx;
		color: #ddd;
	}

	.product-name {
		font-size: 36rpx;
		font-weight: 600;
		color: #111;
		margin: 20rpx 0 10rpx;
		display: block;
		line-height: 1.35;
	}

	.product-title {
		font-size: 28rpx;
		color: #666;
		line-height: 1.5;
		display: block;
	}

	/* 规格选择 */
	.sku-card {
		display: flex;
		align-items: center;
	}

	.sku-card .label {
		font-size: 28rpx;
		color: #999;
	}

	.sku-card .value {
		flex: 1;
		margin-left: 26rpx;
		font-size: 30rpx;
		color: #222;
	}

	.sku-card .arrow {
		width: 34rpx;
		height: 34rpx;
		opacity: 0.55;
	}

	/* 服务保障 */
	.service-card {
		display: flex;
		justify-content: space-around;
		gap: 20rpx;
	}

	.service-item {
		font-size: 26rpx;
		color: #555;
		display: flex;
		align-items: center;
	}

	/* 评价模块 */
	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 26rpx;
	}

	.section-title {
		font-size: 34rpx;
		font-weight: 600;
		color: #111;
	}

	.section-more {
		display: flex;
		align-items: center;
		gap: 8rpx;
		font-size: 26rpx;
		color: #999;
	}

	.more-arrow {
		width: 26rpx;
		height: 26rpx;
		opacity: 0.5;
	}

	.empty-comment {
		padding: 70rpx 20rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		background: #f9f9fa;
		border-radius: 20rpx;
	}

	.empty-comment-icon {
		font-size: 90rpx;
		color: #dcdcdc;
		margin-bottom: 24rpx;
	}

	.empty-comment-title {
		font-size: 30rpx;
		color: #888;
		margin-bottom: 12rpx;
	}

	.empty-comment-desc {
		font-size: 26rpx;
		color: #bbb;
		text-align: center;
		line-height: 1.5;
	}

	.rating-summary {
		display: flex;
		align-items: center;
		gap: 24rpx;
		padding-bottom: 24rpx;
		border-bottom: 1rpx solid #efefef;
		margin-bottom: 24rpx;
	}

	.rating-score {
		display: flex;
		align-items: baseline;
	}

	.score-value {
		font-size: 52rpx;
		font-weight: 700;
		color: #FF6B35;
	}

	.score-total {
		font-size: 30rpx;
		color: #999;
	}

	.rating-stars {
		display: flex;
		gap: 4rpx;
	}

	.star {
		font-size: 30rpx;
		color: #ddd;
	}

	.star.active {
		color: #FFC107;
	}

	.rating-count {
		font-size: 26rpx;
		color: #888;
	}

	.comment-item {
		padding: 24rpx 0;
		border-bottom: 1rpx solid #efefef;
	}

	.comment-item:last-child {
		border-bottom: none;
	}

	.comment-header {
		display: flex;
		align-items: center;
		gap: 20rpx;
		margin-bottom: 14rpx;
	}

	.comment-avatar {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background: #eee;
	}

	.comment-user-info {
		flex: 1;
	}

	.comment-nickname {
		font-size: 28rpx;
		color: #222;
		font-weight: 500;
		display: block;
	}

	.comment-score {
		margin-top: 6rpx;
	}

	.star-small {
		font-size: 24rpx;
		color: #ddd;
		margin-right: 2rpx;
	}

	.star-small.active {
		color: #FFC107;
	}

	.comment-time {
		font-size: 24rpx;
		color: #999;
	}

	.comment-content {
		font-size: 28rpx;
		color: #333;
		line-height: 1.6;
		margin-bottom: 16rpx;
	}

	.comment-images {
		display: flex;
		gap: 14rpx;
		flex-wrap: wrap;
	}

	.comment-images image {
		width: 170rpx;
		height: 170rpx;
		border-radius: 14rpx;
		background: #f2f2f2;
	}

	.view-more-btn {
		text-align: center;
		padding: 26rpx 0 10rpx;
		font-size: 28rpx;
		color: #FF6B35;
	}

	/* 店铺卡片 */
	.merchant-entry {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: linear-gradient(135deg, #fff, #fff8f5);
		padding: 36rpx;
		margin-bottom: 24rpx;
		border-radius: 26rpx;
		border: 2rpx solid #ffe8dd;
		box-shadow: 0 4rpx 26rpx rgba(255, 107, 53, 0.12);
		position: relative;
		overflow: hidden;
		transition: all 0.2s ease;
	}

	.merchant-entry:active {
		transform: scale(0.985);
		box-shadow: 0 6rpx 36rpx rgba(255, 107, 53, 0.22);
	}

	.merchant-entry::before {
		content: '';
		position: absolute;
		top: -70rpx;
		left: -70rpx;
		width: 180rpx;
		height: 180rpx;
		background: radial-gradient(circle, rgba(255, 107, 53, 0.07), transparent);
		border-radius: 50%;
	}

	.merchant-entry::after {
		content: '';
		position: absolute;
		bottom: -60rpx;
		right: -60rpx;
		width: 140rpx;
		height: 140rpx;
		background: radial-gradient(circle, rgba(255, 107, 53, 0.05), transparent);
		border-radius: 50%;
	}

	.merchant-left {
		display: flex;
		align-items: center;
		gap: 26rpx;
		flex: 1;
		z-index: 1;
		position: relative;
	}

	.merchant-avatar-wrapper {
		position: relative;
	}

	.merchant-avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		border: 4rpx solid #FF6B35;
		background: #eee;
	}

	.merchant-badge {
		position: absolute;
		bottom: -6rpx;
		left: 50%;
		transform: translateX(-50%);
		background: linear-gradient(135deg, #FF6B35, #ff8c42);
		color: #fff;
		font-size: 20rpx;
		padding: 4rpx 20rpx;
		border-radius: 30rpx;
		font-weight: 400;
		box-shadow: 0 2rpx 12rpx rgba(255, 107, 53, 0.3);
	}

	.merchant-name-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.merchant-name {
		font-size:30rpx;
		font-weight: 500;
		color: #1a1a1a;
	}

	.merchant-verified {
		font-size: 24rpx;
		color: #FF6B35;
		background: #fff3e8;
		padding: 4rpx 20rpx;
		border-radius: 26rpx;
		font-weight: 600;
	}

	.merchant-stats {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin-top: 12rpx;
	}

	.stat-item {
		font-size: 28rpx;
		color: #777;
	}

	.stat-divider {
		color: #ddd;
		font-size: 28rpx;
	}

	.merchant-right {
		display: flex;
		align-items: center;
		gap: 6rpx;
		padding: 18rpx 36rpx;
		background: linear-gradient(135deg, #FF6B35, #ff8c42);
		border-radius: 50rpx;
		box-shadow: 0 4rpx 22rpx rgba(255, 107, 53, 0.32);
		z-index: 1;
	}

	.merchant-btn {
		font-size: 30rpx;
		color: #fff;
		font-weight: 600;
	}

	.merchant-arrow {
		font-size: 40rpx;
		color: #fff;
	}

	/* 商品详情 */
	.detail-card .title {
		font-size: 32rpx;
		font-weight: 600;
		color: #222;
		padding-left: 20rpx;
		position: relative;
		margin-bottom: 26rpx;
	}

	.detail-card .title::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		width: 8rpx;
		height: 32rpx;
		background: #FF6B35;
		border-radius: 4rpx;
	}

	.content-text {
		font-size: 30rpx;
		color: #444;
		line-height: 1.8;
		display: block;
		margin-bottom: 20rpx;
		word-break: break-all;
	}

	.content-image {
		width: 100%;
		height: auto;
		border-radius: 16rpx;
		margin: 20rpx 0;
		background: #f2f2f2;
		display: block;
	}

	.empty-detail {
		padding: 70rpx 0;
		text-align: center;
	}

	.empty-text {
		font-size: 28rpx;
		color: #999;
	}

	/* 底部操作栏 */
	.footer {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		background: #fff;
		display: flex;
		align-items: center;
		padding: 20rpx 26rpx;
		border-top: 1rpx solid #eeeeee;
		z-index: 100;
		gap: 18rpx;
	}

	.action-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 86rpx;
		padding: 6rpx 0;
	}

	.action-icon {
		font-size: 48rpx;
	}

	.action-text {
		font-size: 22rpx;
		color: #666;
		margin-top: 6rpx;
	}

	.cart-btn,
	.buy-btn {
		flex: 1;
		height: 86rpx;
		line-height: 86rpx;
		border-radius: 60rpx;
		font-size: 30rpx;
		font-weight: 500;
		border: none;
		margin: 0;
		transition: opacity 0.15s;
	}

	.cart-btn:active,
	.buy-btn:active {
		opacity: 0.85;
	}

	.cart-btn {
		background: #fff3e8;
		color: #FF6B35;
	}

	.buy-btn {
		background: linear-gradient(135deg, #FF6B35, #ff8c42);
		color: #fff;
		box-shadow: 0 4rpx 18rpx rgba(255, 107, 53, 0.3);
	}

	.merchant-tip {
		flex: 1;
		text-align: center;
		padding: 22rpx 0;
		font-size: 28rpx;
		color: #888;
		background: #f5f5f7;
		border-radius: 60rpx;
	}

	/* SKU弹窗 */
	.sku-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.55);
		z-index: 200;
		display: flex;
		align-items: flex-end;
	}

	.sku-popup {
		width: 100%;
		background: #fff;
		border-radius: 36rpx 36rpx 0 0;
		padding: 36rpx;
		max-height: 72vh;
	}

	.popup-header {
		display: flex;
		gap: 24rpx;
		margin-bottom: 36rpx;
		position: relative;
	}

	.sku-img {
		width: 170rpx;
		height: 170rpx;
		border-radius: 18rpx;
		background: #f2f2f2;
	}

	.sku-price-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	.sku-price {
		font-size: 44rpx;
		font-weight: 700;
		color: #FF6B35;
	}

	.sku-stock {
		font-size: 26rpx;
		color: #888;
		margin-top: 10rpx;
	}

	.close-btn {
		position: absolute;
		top: 0;
		right: 0;
		font-size: 52rpx;
		color: #999;
		line-height: 1;
	}

	.sku-list {
		max-height: 420rpx;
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
		gap: 20rpx;
	}

	.sku-option {
		padding: 14rpx 30rpx;
		background: #f5f5f7;
		border-radius: 60rpx;
		font-size: 28rpx;
		color: #555;
		transition: all 0.18s;
	}

	.sku-option.active {
		background: #FF6B35;
		color: #fff;
	}

	.quantity-section {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin: 36rpx 0;
	}

	.quantity-section .label {
		font-size: 30rpx;
		color: #222;
		font-weight: 500;
	}

	.quantity-control {
		display: flex;
		align-items: center;
		gap: 30rpx;
	}

	.quantity-control .btn {
		width: 60rpx;
		height: 60rpx;
		background: #f5f5f7;
		border-radius: 10rpx;
		text-align: center;
		line-height: 60rpx;
		font-size: 40rpx;
		color: #333;
	}

	.quantity-control .num {
		font-size: 34rpx;
		min-width: 66rpx;
		text-align: center;
	}

	.confirm-btn {
		width: 100%;
		height: 92rpx;
		line-height: 92rpx;
		border-radius: 60rpx;
		background: linear-gradient(135deg, #FF6B35, #ff8c42);
		color: #fff;
		font-size: 34rpx;
		font-weight: 600;
		border: none;
		box-shadow: 0 4rpx 20rpx rgba(255, 107, 53, 0.3);
	}

	/* 悬浮购物车 */
	.float-cart {
		position: fixed;
		width: 104rpx;
		height: 104rpx;
		border-radius: 50%;
		background: linear-gradient(135deg, #FF6B35, #ff8c42);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 8rpx 36rpx rgba(255, 107, 53, 0.38);
		z-index: 999;
		touch-action: none;
		transition: transform 0.18s ease;
	}

	.float-cart:active {
		transform: scale(0.93);
	}

	.float-cart-icon {
		font-size: 48rpx;
		color: #fff;
	}

	.float-cart-badge {
		position: absolute;
		top: -10rpx;
		right: -10rpx;
		min-width: 40rpx;
		height: 40rpx;
		padding: 0 10rpx;
		background: #ff4d4f;
		color: #fff;
		font-size: 24rpx;
		font-weight: 700;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 3rpx solid #fff;
	}
</style>