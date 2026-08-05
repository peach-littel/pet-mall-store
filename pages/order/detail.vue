<template>
	<!--有数据时显示订单详情 -->
	<view class="order-detail" v-if="order">
		<!-- 订单状态 -->
		<view class="status-card" :style="{ background: getStatusGradient(order.orderStatus) }">
			<view class="status-icon">{{ getStatusIcon(order.orderStatus) }}</view>
			<view class="status-info">
				<text class="status-text">{{ getStatusText(order.orderStatus) }}</text>
				<text class="status-desc">{{ getStatusDesc(order.orderStatus) }}</text>
			</view>
		</view>

		<!-- 收货信息 -->
		<view class="info-card" v-if="order.address">
			<view class="card-title">收货信息</view>
			<view class="address-info">
				<view class="address-row">
					<text class="name">{{ order.address.name }}</text>
					<text class="phone">{{ order.address.phone }}</text>
				</view>
				<view class="address-row">
					<text
						class="address">{{ order.address.province }}{{ order.address.city }}{{ order.address.district }}{{ order.address.detail }}</text>
				</view>
			</view>
		</view>

		<!-- 商品清单 -->
		<view class="goods-card">
			<view class="card-title">商品清单</view>
			<!-- 按店铺分组 -->
			<view class="shop-group" v-for="(group, index) in groupedOrderItems" :key="index">
				<!-- 店铺标题 -->
				<view class="shop-group-header" @click="goToMerchantShop(group.merchantId)">
					<!-- 店铺头像 -->
					<image :src="group.merchantAvatar || '/static/default-shop.png'" class="shop-group-avatar"
						mode="aspectFill" />
					<!-- 店铺名称和标识容器（纵向排列） -->
					<view class="shop-name-wrapper">
						<!-- 店铺标识徽章 - 在上方 -->
						<view class="shop-badge">
							<text class="shop-badge-icon">🏪</text>
							<text class="shop-badge-text">店铺</text>
						</view>
						<!-- 店铺名称 - 在下方 -->
						<text class="shop-group-name">{{ group.merchantName || '官方自营' }}</text>
					</view>
					<!-- 进入店铺按钮 -->
					<view class="shop-enter-btn">
						<text class="shop-enter-text">进店</text>
						<text class="shop-group-arrow">›</text>
					</view>
				</view>
				<!-- 该店铺的商品列表 -->
				<view class="goods-item" v-for="item in group.items" :key="item.id"
					@click="goToProduct(item.productId)">
					<image :src="getImageUrl(item.productImg)" class="goods-img" />
					<view class="goods-info">
						<view class="goods-name-wrapper">
							<text class="goods-name">{{ item.productName }}</text>
							<text v-if="item.commented === true" class="commented-badge">已评价</text>
							<text v-else-if="order.orderStatus === 3 && item.commented === false"
								class="uncommented-badge">未评价</text>
						</view>
						<text class="goods-sku">{{ item.skuName || item.productName }}</text>
						<view class="goods-bottom">
							<text class="goods-price">¥{{ item.price }}</text>
							<text class="goods-num">x{{ item.num }}</text>
							<text class="goods-subtotal">¥{{ item.subTotal }}</text>
						</view>
					</view>
				</view>
				<!--联系客服入口 - 每个店铺下方 -->
				<view class="shop-contact" @click="contactMerchantByGroup(group.merchantId, group.merchantName)">
					<text class="contact-icon">💬</text>
					<text class="contact-text">联系商家</text>
					<text class="contact-arrow">›</text>
				</view>
			</view>
		</view>

		<!-- 订单信息 -->
		<view class="info-card">
			<view class="card-title">订单信息</view>
			<view class="info-item">
				<text class="label">订单编号</text>
				<text class="value">{{ order.orderNo }}</text>
			</view>
			<view class="info-item">
				<text class="label">下单时间</text>
				<text class="value">{{ formatDateTime(order.createTime) }}</text>
			</view>
			<view class="info-item" v-if="order.payTime">
				<text class="label">支付时间</text>
				<text class="value">{{ formatDateTime(order.payTime) }}</text>
			</view>
			<view class="info-item" v-if="order.sendTime">
				<text class="label">发货时间</text>
				<text class="value">{{ formatDateTime(order.sendTime) }}</text>
			</view>
			<view class="info-item" v-if="order.confirmTime">
				<text class="label">完成时间</text>
				<text class="value">{{ formatDateTime(order.confirmTime) }}</text>
			</view>
		</view>
		
		<!-- 物流信息（待收货/已完成时显示） -->
		<view class="logistics-card" v-if="order.orderStatus >= 2 && order.logisticsCompany" @click="goToLogistics">
			<view class="logistics-header">
				<view class="logistics-left">
					<text class="logistics-icon">🚚</text>
					<view class="logistics-info">
						<text class="logistics-company">{{ order.logisticsCompany }}</text>
						<text class="logistics-status">{{ getLogisticsStatusText() }}</text>
					</view>
				</view>
				<view class="logistics-right">
					<text class="logistics-arrow">›</text>
				</view>
			</view>
			<view class="logistics-trace" v-if="order.logisticsLatestTrace">
				<text class="trace-desc">{{ order.logisticsLatestTrace }}</text>
				<text class="trace-time">{{ formatDateTime(order.logisticsLatestTime) }}</text>
			</view>
		</view>

		<!-- 费用明细 -->
		<view class="info-card">
			<view class="card-title">费用明细</view>
			<view class="info-item">
				<text class="label">商品总额</text>
				<text class="value">¥{{ order.totalPrice }}</text>
			</view>
			<view class="info-item">
				<text class="label">运费</text>
				<text class="value">¥{{ order.freightPrice }}</text>
			</view>
			<view class="info-item total">
				<text class="label">实付金额</text>
				<text class="value">¥{{ order.payPrice }}</text>
			</view>
		</view>

		<!-- 底部操作按钮 -->
		<view class="footer-actions" v-if="!readonly && order.orderStatus === 0">
			<button class="cancel-btn" @click="cancelOrder">取消订单</button>
			<button class="pay-btn" @click="showPayPasswordPopup">立即支付</button>
		</view>
		<view class="footer-actions" v-else-if="!readonly && order.orderStatus === 2">
			<button class="logistics-btn" @click="goToLogistics">查看物流</button>
			<button class="confirm-btn" @click="confirmOrder">确认收货</button>
		</view>
		<view class="footer-actions" v-else-if="!readonly && order.orderStatus === 3">
			<button class="logistics-btn" @click="goToLogistics">查看物流</button>
			<button v-if="!hasCommented" class="comment-btn" @click="goToComment">评价商品</button>
			<button v-else class="commented-btn" disabled>已评价</button>
		</view>

		<!-- 微信支付弹窗 -->
		<view class="pay-mask" v-if="showPasswordPopup" @click="closePayPasswordPopup">
			<view class="pay-popup" @click.stop>
				<view class="popup-close" @click="closePayPasswordPopup">×</view>
				<view class="pay-method">
					<view class="wechat-icon"><text>💬</text></view>
					<text class="pay-method-name">微信支付</text>
				</view>
				<view class="pay-amount">
					<text class="amount-label">支付金额</text>
					<text class="amount-value">¥{{ order.payPrice }}</text>
				</view>
				<view class="password-section">
					<input type="password" :password="true" class="password-input" v-model="payPassword" maxlength="6"
						@input="onPasswordInput" @confirm="confirmPay" placeholder="请输入支付密码" :disabled="paying"
						:focus="passwordFocus" />
				</view>
				<view class="pay-actions">
					<button class="cancel-pay-btn" @click="closePayPasswordPopup">取消支付</button>
					<button class="confirm-pay-btn" @click="confirmPay" :disabled="!isPasswordComplete || paying">
						{{ paying ? '支付中...' : '确认支付' }}
					</button>
				</view>
			</view>
		</view>
	</view>

	<!--无数据时显示加载状态 -->
	<view v-else class="loading-container">
		<view class="loading-spinner"></view>
		<text class="loading-text">加载中...</text>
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
	import { BASE_URL } from '@/config'

	const order = ref({
		id: null,
		orderNo: '',
		orderStatus: 0,
		totalPrice: 0,
		payPrice: 0,
		freightPrice: 0,
		createTime: '',
		orderItems: [],
		address: null
	})

	const hasCommented = computed(() => {
		if (!order.value.orderItems || order.value.orderItems.length === 0) return false
		return order.value.orderItems.every(item => item.commented === true)
	})

	// 支付密码弹窗相关
	const showPasswordPopup = ref(false)
	const paying = ref(false)
	const payPassword = ref('')
	const passwordFocus = ref(false)
	const isPasswordComplete = ref(false)

	const readonly = ref(false)
	
	// ===== 物流相关 =====
	const goToLogistics = () => {
		if (!order.value.id) {
			uni.showToast({ title: '订单不存在', icon: 'none' })
			return
		}
		uni.navigateTo({
			url: `/pages/order/logistics?orderId=${order.value.id}`
		})
	}
	
	const getLogisticsStatusText = () => {
		if (!order.value) return '暂无物流'
		if (order.value.orderStatus === 3) return '已签收'
		if (order.value.orderStatus === 2) {
			if (!order.value.sendTime) return '运输中'
			const sendTime = new Date(order.value.sendTime)
			const now = new Date()
			const diff = (now - sendTime) / (1000 * 60 * 60)
			if (diff < 1) return '已揽收'
			if (diff < 3) return '运输中'
			if (diff < 6) return '已到达'
			return '派送中'
		}
		return '暂无物流'
	}

	const showPayPasswordPopup = () => {
		payPassword.value = ''
		isPasswordComplete.value = false
		showPasswordPopup.value = true
		setTimeout(() => {
			passwordFocus.value = true
		}, 100)
	}

	const closePayPasswordPopup = () => {
		showPasswordPopup.value = false
		payPassword.value = ''
		isPasswordComplete.value = false
		passwordFocus.value = false
	}

	const onPasswordInput = (e) => {
		const value = e.detail.value
		payPassword.value = value
		isPasswordComplete.value = value.length === 6
	}

	// ✅ 修改：支付密码验证改为后端接口
	const confirmPay = async () => {
		if (!isPasswordComplete.value || paying.value) return

		const pwd = payPassword.value

		paying.value = true
		uni.showLoading({
			title: '支付中...',
			mask: true
		})

		try {
			// ✅ 调用后端验证接口，不再硬编码密码
			const res = await request({
				url: '/pay/verify',
				method: 'POST',
				data: {
					orderNo: order.value.orderNo,
					password: pwd
				}
			})

			uni.hideLoading()

			if (res.code === 200) {
				// 支付成功，继续调用支付接口
				const payRes = await request({
					url: '/pay/mock',
					method: 'POST',
					data: {
						orderNo: order.value.orderNo
					}
				})

				if (payRes.code === 200) {
					uni.showToast({
						title: '支付成功',
						icon: 'success',
						duration: 1500
					})
					closePayPasswordPopup()
					setTimeout(() => {
						uni.reLaunch({
							url: '/pages/index/index'
						})
					}, 1500)
				} else {
					uni.showToast({
						title: payRes.msg || '支付失败，请重试',
						icon: 'none'
					})
					payPassword.value = ''
					isPasswordComplete.value = false
				}
			} else {
				uni.showToast({
					title: res.msg || '支付密码错误，请重试',
					icon: 'none'
				})
				payPassword.value = ''
				isPasswordComplete.value = false
			}
		} catch (error) {
			uni.hideLoading()
			console.error('支付验证失败:', error)
			uni.showToast({
				title: error.msg || '支付失败，请重试',
				icon: 'none'
			})
			payPassword.value = ''
			isPasswordComplete.value = false
		} finally {
			paying.value = false
		}
	}

	// 联系商家
	const contactMerchant = async () => {
		try {
			uni.showLoading({
				title: '获取商家信息...',
				mask: true
			})

			const res = await request({
				url: `/order/merchant/${order.value.id}`,
				method: 'GET'
			})

			uni.hideLoading()

			if (res.code === 200 && res.data) {
				const {
					merchantId,
					merchantName,
					merchantAvatar
				} = res.data
				if (!merchantId) {
					uni.showToast({
						title: '商家信息缺失',
						icon: 'none'
					})
					return
				}
				let avatar = merchantAvatar || ''
				// ✅ 使用 BASE_URL 配置替换硬编码
				if (avatar && avatar.includes('localhost')) {
					avatar = avatar.replace(/http:\/\/localhost:8080/g, BASE_URL)
				}
				uni.navigateTo({
					url: `/pages/chat/detail?partnerId=${merchantId}&partnerName=${encodeURIComponent(merchantName || '商家')}&partnerAvatar=${encodeURIComponent(avatar)}`
				})
			} else {
				uni.showToast({
					title: res.msg || '获取商家信息失败',
					icon: 'none'
				})
			}
		} catch (error) {
			uni.hideLoading()
			console.error('获取商家信息失败:', error)
			uni.showToast({
				title: '获取商家信息失败',
				icon: 'none'
			})
		}
	}

	// 按店铺分组
	const groupedOrderItems = computed(() => {
		if (!order.value.orderItems || order.value.orderItems.length === 0) {
			return []
		}

		const groups = {}
		order.value.orderItems.forEach(item => {
			const key = item.merchantId || 'self'
			if (!groups[key]) {
				groups[key] = {
					merchantId: item.merchantId,
					merchantName: item.merchantName || '官方自营',
					merchantAvatar: item.merchantAvatar || '🏪',
					items: []
				}
			}
			groups[key].items.push(item)
		})

		return Object.values(groups)
	})

	// 跳转到商家店铺
	const goToMerchantShop = (merchantId) => {
		if (!merchantId) {
			uni.showToast({
				title: '该商品为平台自营',
				icon: 'none'
			})
			return
		}
		uni.navigateTo({
			url: `/pages/merchant/shop?merchantId=${merchantId}`
		})
	}
	
	// 联系客服 - 按店铺分组
	const contactMerchantByGroup = async (merchantId, merchantName) => {
	    if (!merchantId) {
	        uni.showToast({
	            title: '该商品为平台自营，无商家客服',
	            icon: 'none'
	        })
	        return
	    }
	    
	    uni.showLoading({
	        title: '获取商家信息...',
	        mask: true
	    })
	    
	    try {
	        // 获取商家信息（头像等）
	        const res = await request({
	            url: `/merchant/info/${merchantId}`,
	            method: 'GET'
	        })
	        
	        uni.hideLoading()
	        
	        if (res.code === 200 && res.data) {
	            let avatar = res.data.shopAvatar || res.data.avatar || ''
	            // ✅ 使用 BASE_URL 配置替换硬编码
	            if (avatar && avatar.includes('localhost')) {
	                avatar = avatar.replace(/http:\/\/localhost:8080/g, BASE_URL)
	            }
	            
	            uni.navigateTo({
	                url: `/pages/chat/detail?partnerId=${merchantId}&partnerName=${encodeURIComponent(merchantName || '商家')}&partnerAvatar=${encodeURIComponent(avatar)}`
	            })
	        } else {
	            uni.showToast({
	                title: '获取商家信息失败',
	                icon: 'none'
	            })
	        }
	    } catch (error) {
	        uni.hideLoading()
	        console.error('获取商家信息失败:', error)
	        uni.showToast({
	            title: '获取商家信息失败',
	            icon: 'none'
	        })
	    }
	}
	
	// 格式化时间
	const formatDateTime = (dateTimeStr) => {
		if (!dateTimeStr) return ''
		const date = new Date(dateTimeStr)
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		const hours = String(date.getHours()).padStart(2, '0')
		const minutes = String(date.getMinutes()).padStart(2, '0')
		const seconds = String(date.getSeconds()).padStart(2, '0')
		return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
	}

	const getStatusText = (status) => {
		const map = {
			0: '待付款',
			1: '待发货',
			2: '待收货',
			3: '已完成',
			4: '已取消'
		}
		return map[status] || '未知'
	}

	const getStatusGradient = (status) => {
		const map = {
			0: 'linear-gradient(135deg, #FAAD14, #FFC53D)',
			1: 'linear-gradient(135deg, #1890FF, #40A9FF)',
			2: 'linear-gradient(135deg, #52C41A, #73D13D)',
			3: 'linear-gradient(135deg, #999, #BFBFBF)',
			4: 'linear-gradient(135deg, #FF4D4F, #FF7875)'
		}
		return map[status] || 'linear-gradient(135deg, #999, #BFBFBF)'
	}

	const getStatusIcon = (status) => {
		const map = {
			0: '💰',
			1: '📦',
			2: '🚚',
			3: '✅',
			4: '❌'
		}
		return map[status] || '📋'
	}

	const getStatusDesc = (status) => {
		const map = {
			0: '请尽快完成支付，超时订单将自动取消',
			1: '商家正在准备您的订单，请耐心等待',
			2: '商品已发出，请注意查收',
			3: '感谢您的购买，欢迎再次光临',
			4: '订单已取消，如有疑问请联系客服'
		}
		return map[status] || ''
	}

	// 获取商家最新信息
	const loadMerchantInfo = async (merchantId) => {
		try {
			const res = await request({
				url: `/merchant/info/${merchantId}`
			})
			return res.data
		} catch (error) {
			return null
		}
	}

	const loadOrderDetail = async (id) => {
		uni.showLoading({
			title: '加载中...',
			mask: true
		})
		try {
			const res = await request({
				url: `/order/detail/${id}`
			})
			order.value = res.data
			
			// 如果有物流信息，获取最新轨迹
			if (order.value.logisticsCompany && order.value.logisticsNo) {
				try {
					const logisticsRes = await request({
						url: `/logistics/order/${id}`,
						method: 'GET'
					})
					if (logisticsRes.code === 200 && logisticsRes.data) {
						const traces = logisticsRes.data.traces || []
						if (traces.length > 0) {
							order.value.logisticsLatestTrace = traces[0].desc
							order.value.logisticsLatestTime = traces[0].time
						}
					}
				} catch (e) {
					console.log('获取物流轨迹失败')
				}
			}

			// 获取商家最新头像
			if (order.value.orderItems && order.value.orderItems.length > 0) {
				const firstItem = order.value.orderItems[0]
				if (firstItem.merchantId) {
					const merchantInfo = await loadMerchantInfo(firstItem.merchantId)
					if (merchantInfo) {
						// 更新店铺分组中的头像
						order.value.merchantAvatar = merchantInfo.shopAvatar || merchantInfo.avatar
					}
				}
			}
		} catch (error) {
			console.error('加载订单详情失败:', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		} finally {
			uni.hideLoading()
		}
	}

	const cancelOrder = () => {
		uni.showModal({
			title: '提示',
			content: '确定要取消该订单吗？',
			success: async (res) => {
				if (res.confirm) {
					uni.showLoading({
						title: '处理中...',
						mask: true
					})
					try {
						await request({
							url: `/order/cancel/${order.value.orderNo}`,
							method: 'PUT'
						})
						uni.hideLoading()
						uni.showToast({
							title: '已取消',
							icon: 'success',
							duration: 1000
						})
						setTimeout(() => {
							uni.reLaunch({
								url: '/pages/index/index'
							})
						}, 1000)
					} catch (error) {
						uni.hideLoading()
						uni.showToast({
							title: '取消失败',
							icon: 'none'
						})
					}
				}
			}
		})
	}

	const confirmOrder = () => {
		uni.showModal({
			title: '提示',
			content: '请确认已收到商品，确认后无法撤销',
			success: async (res) => {
				if (res.confirm) {
					uni.showLoading({
						title: '处理中...',
						mask: true
					})
					try {
						await request({
							url: `/order/confirm/${order.value.id}`,
							method: 'PUT'
						})
						uni.hideLoading()
						uni.showToast({
							title: '确认收货成功',
							icon: 'success'
						})
						loadOrderDetail(order.value.id)
					} catch (error) {
						uni.hideLoading()
						uni.showToast({
							title: '操作失败',
							icon: 'none'
						})
					}
				}
			}
		})
	}

	const goToProduct = (productId) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${productId}`
		})
	}

	const goToComment = () => {
		uni.navigateTo({
			url: `/pages/comment/add?orderId=${order.value.id}`
		})
	}

	const handleCommentSuccess = (data) => {
		if (data && data.orderId === order.value.id) {
			loadOrderDetail(order.value.id)
		}
	}

	onLoad((options) => {
		const id = options.id
		readonly.value = options.readonly === 'true' //接收只读参数
		if (id) {
			loadOrderDetail(id)
		}
		uni.$on('commentSuccess', handleCommentSuccess)
	})

	onShow(() => {
		if (order.value.id) {
			loadOrderDetail(order.value.id)
		}
	})

	onUnload(() => {
		uni.$off('commentSuccess')
	})
</script>

<style scoped>
	/* 样式保持不变 */
	.order-detail {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-bottom: 160rpx;
	}

	.status-card {
		padding: 40rpx;
		display: flex;
		align-items: center;
		gap: 30rpx;
	}

	.status-icon {
		font-size: 80rpx;
	}

	.status-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.status-text {
		font-size: 36rpx;
		font-weight: bold;
		color: white;
	}

	.status-desc {
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.9);
	}

	.info-card,
	.goods-card {
		background-color: white;
		margin: 20rpx;
		border-radius: 20rpx;
		padding: 24rpx;
	}

	.card-title {
		font-size: 30rpx;
		font-weight: bold;
		margin-bottom: 20rpx;
		padding-bottom: 16rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.address-info {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.address-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
	}

	.name {
		font-size: 30rpx;
		font-weight: 500;
		color: #333;
	}

	.phone {
		font-size: 30rpx;
		color: #666;
		margin-left: 30rpx;
	}

	.address {
		font-size: 28rpx;
		color: #666;
		line-height: 1.5;
	}

	.goods-item {
		display: flex;
		gap: 20rpx;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.goods-item:last-child {
		border-bottom: none;
	}

	.goods-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		flex-shrink: 0;
	}

	.goods-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 4rpx;
	}

	.shop-info {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 6rpx 12rpx;
		background: #f5f6fa;
		border-radius: 20rpx;
		margin-bottom: 4rpx;
		width: fit-content;
	}

	.shop-info:active {
		background: #e8e9ed;
	}

	.shop-icon {
		font-size: 24rpx;
	}

	.shop-name {
		font-size: 22rpx;
		color: #666;
		font-weight: 500;
	}

	.shop-arrow {
		font-size: 24rpx;
		color: #ccc;
	}

	.goods-name-wrapper {
		display: flex;
		align-items: center;
		gap: 12rpx;
		flex-wrap: wrap;
	}

	.goods-name {
		font-size: 28rpx;
		font-weight: 500;
	}

	.commented-badge {
		background-color: #52C41A;
		color: white;
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
	}

	.uncommented-badge {
		background-color: #FAAD14;
		color: white;
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
	}

	.goods-sku {
		font-size: 24rpx;
		color: #999;
	}

	.goods-bottom {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 8rpx;
	}

	.goods-price {
		color: #FF6B35;
		font-size: 30rpx;
		font-weight: bold;
	}

	.goods-num {
		color: #666;
		font-size: 26rpx;
	}

	.goods-subtotal {
		color: #333;
		font-size: 28rpx;
		font-weight: 500;
	}

	.info-item {
		display: flex;
		justify-content: space-between;
		padding: 16rpx 0;
		font-size: 28rpx;
	}

	.info-item.total {
		margin-top: 16rpx;
		padding-top: 20rpx;
		border-top: 1rpx solid #f0f0f0;
	}

	.info-item.total .label {
		font-size: 30rpx;
		font-weight: bold;
	}

	.info-item.total .value {
		color: #FF6B35;
		font-size: 36rpx;
		font-weight: bold;
	}

	.label {
		color: #999;
	}

	.value {
		color: #333;
	}

	.footer-actions {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		background-color: white;
		display: flex;
		justify-content: flex-end;
		gap: 24rpx;
		padding: 20rpx 30rpx;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid #f0f0f0;
		z-index: 100;
	}

	.cancel-btn {
		background-color: transparent;
		border: 1rpx solid #ddd;
		border-radius: 44rpx;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		margin: 0;
		color: #999;
	}

	.pay-btn,
	.confirm-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		border: none;
		border-radius: 44rpx;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		margin: 0;
		color: white;
		box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.25);
	}

	.contact-btn {
		background: linear-gradient(135deg, #1890FF, #40A9FF);
		border: none;
		border-radius: 44rpx;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		margin: 0;
		color: white;
		box-shadow: 0 4rpx 12rpx rgba(24, 144, 255, 0.25);
	}

	.comment-btn {
		background-color: white;
		border: 1rpx solid #FF6B35;
		border-radius: 44rpx;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		margin: 0;
		color: #FF6B35;
	}

	.commented-btn {
		background-color: #f5f5f5;
		border: 1rpx solid #ddd;
		border-radius: 44rpx;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		margin: 0;
		color: #999;
	}

	.pay-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background-color: rgba(0, 0, 0, 0.65);
		z-index: 1000;
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}

	.pay-popup {
		width: 100%;
		background-color: white;
		border-radius: 32rpx 32rpx 0 0;
		position: relative;
		padding: 32rpx 30rpx 40rpx;
		animation: slideUp 0.3s ease;
	}

	@keyframes slideUp {
		from {
			transform: translateY(100%);
			opacity: 0;
		}
		to {
			transform: translateY(0);
			opacity: 1;
		}
	}

	.popup-close {
		position: absolute;
		top: 20rpx;
		right: 30rpx;
		width: 60rpx;
		height: 60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 48rpx;
		color: #999;
		line-height: 1;
		border-radius: 50%;
	}

	.popup-close:active {
		background-color: #f5f5f5;
	}

	.pay-method {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		margin-bottom: 32rpx;
	}

	.wechat-icon {
		width: 56rpx;
		height: 56rpx;
		background: linear-gradient(135deg, #07C160, #06AD56);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 32rpx;
	}

	.pay-method-name {
		font-size: 36rpx;
		font-weight: 600;
		color: #333;
	}

	.pay-amount {
		text-align: center;
		margin-bottom: 36rpx;
	}

	.amount-label {
		font-size: 26rpx;
		color: #999;
		display: block;
		margin-bottom: 8rpx;
	}

	.amount-value {
		font-size: 64rpx;
		font-weight: bold;
		color: #333;
	}

	.password-section {
		margin-bottom: 30rpx;
	}

	.password-input {
		width: 100%;
		height: 88rpx;
		border: 2rpx solid #e0e0e0;
		border-radius: 16rpx;
		text-align: center;
		font-size: 36rpx;
		color: #333;
		background-color: #f8f8f8;
		padding: 0 20rpx;
		box-sizing: border-box;
	}

	.password-input:focus {
		border-color: #FF6B35;
		background-color: #fff;
	}

	.pay-actions {
		display: flex;
		gap: 24rpx;
		margin-top: 10rpx;
	}

	.cancel-pay-btn,
	.confirm-pay-btn {
		flex: 1;
		height: 96rpx;
		border-radius: 48rpx;
		font-size: 32rpx;
		font-weight: 600;
		border: none;
		margin: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
		transition: all 0.2s ease;
	}

	.cancel-pay-btn {
		background-color: #f5f5f5;
		color: #666;
		border: 2rpx solid #e8e8e8;
	}

	.cancel-pay-btn:active {
		background-color: #e8e8e8;
		transform: scale(0.98);
	}

	.confirm-pay-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.3);
	}

	.confirm-pay-btn:active {
		opacity: 0.9;
		transform: scale(0.98);
		box-shadow: 0 2rpx 8rpx rgba(255, 107, 53, 0.2);
	}

	.confirm-pay-btn[disabled] {
		background: linear-gradient(135deg, #cccccc, #bbbbbb);
		color: #999;
		box-shadow: none;
		opacity: 0.6;
	}

	.shop-group {
		margin-bottom: 24rpx;
		background: #ffffff;
		border-radius: 16rpx;
		padding: 0 16rpx 8rpx 16rpx;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
	}

	.shop-group:last-child {
		margin-bottom: 0;
	}

	.shop-group-header {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
		padding: 16rpx 0 14rpx 0;
		margin-bottom: 8rpx;
		border-bottom: 2rpx solid #f5f5f5;
		cursor: pointer;
		width: 100%;
		height: 70px;
		background: linear-gradient(135deg, #ffaa00 0%, #F0F0F0 100%);
		border-radius: 12rpx 12rpx 0 0;
		padding-left: 16rpx;
		padding-right: 16rpx;
		box-sizing: border-box;
	}

	.shop-group-header:active {
		opacity: 0.8;
	}

	.shop-group-avatar {
		width: 90rpx;
		height: 90rpx;
		border-radius: 50%;
		background: #f0f0f0;
		flex-shrink: 0;
		border: 3rpx solid #FF6B35;
		object-fit: cover;
		margin-top: 2rpx;
	}

	.shop-name-wrapper {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10rpx;
		min-width: 0;
		padding-right: 10rpx;
	}

	.shop-badge {
		display: flex;
		align-items: center;
		gap: 4rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		padding: 5rpx 15rpx 5rpx 10rpx;
		border-radius: 20rpx;
		flex-shrink: 0;
	}

	.shop-badge-icon {
		font-size: 18rpx;
		color: #fff;
	}

	.shop-badge-text {
		font-size: 16rpx;
		color: #fff;
		font-weight: 600;
	}

	.shop-group-name {
		font-size: 30rpx;
		font-weight: 700;
		color: #000000;
		letter-spacing: 0.5rpx;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		width: 100%;
		max-width: 100%;
	}

	.shop-enter-btn {
		display: flex;
		align-items: center;
		gap: 2rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		padding: 8rpx 16rpx 8rpx 20rpx;
		border-radius: 30rpx;
		flex-shrink: 0;
		margin-top: 4rpx;
		box-shadow: 0 4rpx 16rpx rgba(255, 107, 53, 0.25);
		transition: all 0.2s;
	}

	.shop-enter-btn:active {
		transform: scale(0.95);
		opacity: 0.85;
	}

	.shop-enter-text {
		font-size: 22rpx;
		color: #fff;
		font-weight: 600;
	}

	.shop-group-arrow {
		font-size: 28rpx;
		color: #fff;
		font-weight: 300;
		margin-left: 2rpx;
	}

	.goods-item {
		display: flex;
		gap: 20rpx;
		padding: 16rpx 16rpx 16rpx 20rpx;
		border-bottom: 1rpx solid #f5f5f5;
		position: relative;
		background: #fffef4;
		border-radius: 12rpx;
		margin-bottom: 8rpx;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
		transition: all 0.2s ease;
	}

	.goods-item:active {
		transform: scale(0.98);
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
	}

	.goods-item::before {
		content: '';
		position: absolute;
		left: 0;
		top: 16rpx;
		bottom: 16rpx;
		width: 4rpx;
		border-radius: 4rpx;
		opacity: 0.6;
	}

	.goods-item:last-child {
		border-bottom: none;
		margin-bottom: 0;
	}

	.goods-item:last-child::before {
		bottom: 0;
	}

	.loading-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 100vh;
		background-color: #f5f5f5;
	}

	.loading-spinner {
		width: 60rpx;
		height: 60rpx;
		border: 4rpx solid #e0e0e0;
		border-top-color: #FF6B35;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
		margin-bottom: 20rpx;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.loading-text {
		font-size: 28rpx;
		color: #999;
	}
	
	.shop-contact {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		padding: 16rpx 0 10rpx 0;
		margin: 4rpx 0 0 0;
		border-top: 1rpx dashed #f0f0f0;
		cursor: pointer;
		transition: all 0.2s;
		border-radius: 0 0 12rpx 12rpx;
		background: #fafcff;
	}
	
	.shop-contact:active {
		background: #f0f5ff;
		opacity: 0.8;
	}
	
	.shop-contact .contact-icon {
		font-size: 28rpx;
		color: #FF6B35;
	}
	
	.shop-contact .contact-text {
		font-size: 26rpx;
		color: #FF6B35;
		font-weight: 500;
	}
	
	.shop-contact .contact-arrow {
		font-size: 28rpx;
		color: #FF6B35;
		font-weight: 300;
		margin-left: 2rpx;
	}
	
	.logistics-card {
		background-color: white;
		margin: 20rpx;
		border-radius: 20rpx;
		padding: 24rpx;
		cursor: pointer;
		border-left: 6rpx solid #FF6B35;
	}
	
	.logistics-card:active {
		opacity: 0.8;
	}
	
	.logistics-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	
	.logistics-left {
		display: flex;
		align-items: center;
		gap: 16rpx;
		flex: 1;
	}
	
	.logistics-icon {
		font-size: 40rpx;
	}
	
	.logistics-info {
		flex: 1;
	}
	
	.logistics-company {
		font-size: 28rpx;
		font-weight: 500;
		color: #333;
		display: block;
	}
	
	.logistics-status {
		font-size: 24rpx;
		color: #FF6B35;
	}
	
	.logistics-right {
		flex-shrink: 0;
	}
	
	.logistics-arrow {
		font-size: 36rpx;
		color: #ccc;
	}
	
	.logistics-trace {
		margin-top: 14rpx;
		padding-top: 14rpx;
		border-top: 1rpx solid #f5f5f5;
	}
	
	.trace-desc {
		font-size: 26rpx;
		color: #666;
		display: block;
	}
	
	.trace-time {
		font-size: 22rpx;
		color: #999;
		display: block;
		margin-top: 4rpx;
	}
	
	.logistics-btn {
		background: linear-gradient(135deg, #1890FF, #40A9FF);
		border: none;
		border-radius: 44rpx;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		margin: 0;
		color: white;
		box-shadow: 0 4rpx 12rpx rgba(24, 144, 255, 0.25);
	}
	
	.logistics-btn:active {
		opacity: 0.85;
	}
</style>