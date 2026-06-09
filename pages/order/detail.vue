<template>
	<view class="order-detail">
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
			<view class="goods-item" v-for="item in order.orderItems" :key="item.id"
				@click="goToProduct(item.productId)">
				<image :src="item.productImg" class="goods-img" />
				<view class="goods-info">
					<view class="goods-name-wrapper">
						<text class="goods-name">{{ item.productName }}</text>
						<!-- 已评价标记 -->
						<text v-if="item.commented" class="commented-badge">已评价</text>
					</view>
					<text class="goods-sku">{{ item.skuName || item.productName }}</text>
					<view class="goods-bottom">
						<text class="goods-price">¥{{ item.price }}</text>
						<text class="goods-num">x{{ item.num }}</text>
						<text class="goods-subtotal">¥{{ item.subTotal }}</text>
					</view>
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
		<view class="footer-actions" v-if="order.orderStatus === 0">
			<button class="cancel-btn" @click="cancelOrder">取消订单</button>
			<button class="pay-btn" @click="showPayPasswordPopup">立即支付</button>
		</view>
		<view class="footer-actions" v-else-if="order.orderStatus === 2">
			<button class="confirm-btn" @click="confirmOrder">确认收货</button>
		</view>
		<view class="footer-actions" v-else-if="order.orderStatus === 3">
			<!-- 如果还没有评价，显示评价按钮 -->
			<button v-if="!hasCommented" class="comment-btn" @click="goToComment">评价商品</button>
			<!-- 如果已经评价，显示已评价按钮（禁用） -->
			<button v-else class="commented-btn" disabled>已评价</button>
		</view>

		<!-- 微信支付弹窗 - 拼多多/淘宝风格 -->
		<view class="pay-mask" v-if="showPasswordPopup" @click="closePayPasswordPopup">
			<view class="pay-popup" @click.stop>
				<!-- 关闭按钮 -->
				<view class="popup-close" @click="closePayPasswordPopup">×</view>

				<!-- 支付方式图标 -->
				<view class="pay-method">
					<view class="wechat-icon">
						<text>💬</text>
					</view>
					<text class="pay-method-name">微信支付</text>
				</view>

				<!-- 支付金额 -->
				<view class="pay-amount">
					<text class="amount-label">支付金额</text>
					<text class="amount-value">¥{{ order.payPrice }}</text>
				</view>

				<!-- 密码输入区域 -->
				<view class="password-section">
					<view class="password-input-wrapper">
						<input type="password" :password="true" class="password-input" v-model="payPassword"
							maxlength="6" :focus="passwordFocus" @input="onPasswordInput" @confirm="confirmPay"
							placeholder="请输入支付密码" :disabled="paying" />
						<view class="password-dots">
							<view v-for="i in 6" :key="i" class="dot" :class="{ active: payPassword.length >= i }">
							</view>
						</view>
					</view>

					<!-- 数字键盘 -->
					<view class="number-keyboard" v-if="showKeyboard">
						<view class="keyboard-row">
							<view class="key" @click="addNumber('1')">1</view>
							<view class="key" @click="addNumber('2')">2</view>
							<view class="key" @click="addNumber('3')">3</view>
						</view>
						<view class="keyboard-row">
							<view class="key" @click="addNumber('4')">4</view>
							<view class="key" @click="addNumber('5')">5</view>
							<view class="key" @click="addNumber('6')">6</view>
						</view>
						<view class="keyboard-row">
							<view class="key" @click="addNumber('7')">7</view>
							<view class="key" @click="addNumber('8')">8</view>
							<view class="key" @click="addNumber('9')">9</view>
						</view>
						<view class="keyboard-row">
							<view class="key key-empty"></view>
							<view class="key" @click="addNumber('0')">0</view>
							<view class="key" @click="deleteNumber">⌫</view>
						</view>
					</view>
				</view>

				<!-- 底部按钮 -->
				<view class="pay-actions">
					<button class="cancel-pay-btn" @click="closePayPasswordPopup">取消支付</button>
					<button class="confirm-pay-btn" @click="confirmPay" :disabled="!isPasswordComplete || paying">
						{{ paying ? '支付中...' : '确认支付' }}
					</button>
				</view>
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
		onUnload
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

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
	
	// 计算属性：判断订单是否已评价
	const hasCommented = computed(() => {
		if (!order.value.orderItems || order.value.orderItems.length === 0) return false
		return order.value.orderItems.some(item => item.commented === true)
	})
	
	const logisticsInfo = ref(null)

	// 支付密码弹窗相关
	const showPasswordPopup = ref(false)
	const paying = ref(false)
	const payPassword = ref('')
	const passwordFocus = ref(false)
	const isPasswordComplete = ref(false)
	const showKeyboard = ref(true)

	// 显示支付密码弹窗
	const showPayPasswordPopup = () => {
		payPassword.value = ''
		isPasswordComplete.value = false
		showKeyboard.value = true
		showPasswordPopup.value = true
		setTimeout(() => {
			passwordFocus.value = true
		}, 100)
	}

	// 关闭弹窗
	const closePayPasswordPopup = () => {
		showPasswordPopup.value = false
		payPassword.value = ''
		isPasswordComplete.value = false
		passwordFocus.value = false
	}

	// 添加数字
	const addNumber = (num) => {
		if (paying.value) return
		if (payPassword.value.length >= 6) return
		payPassword.value += num
		isPasswordComplete.value = payPassword.value.length === 6
		if (isPasswordComplete.value) {
			// 自动触发支付
			setTimeout(() => {
				confirmPay()
			}, 100)
		}
	}

	// 删除数字
	const deleteNumber = () => {
		if (paying.value) return
		payPassword.value = payPassword.value.slice(0, -1)
		isPasswordComplete.value = false
	}

	// 密码输入处理
	const onPasswordInput = (e) => {
		const value = e.detail.value
		payPassword.value = value
		isPasswordComplete.value = value.length === 6
	}

	// 忘记密码
	const forgotPassword = () => {
		uni.showModal({
			title: '提示',
			content: '请联系客服重置支付密码\n客服电话：400-888-8888',
			confirmText: '拨打',
			success: (res) => {
				if (res.confirm) {
					uni.makePhoneCall({
						phoneNumber: '4008888888'
					})
				}
			}
		})
	}

	// 确认支付
	const confirmPay = async () => {
		if (!isPasswordComplete.value || paying.value) return

		const pwd = payPassword.value

		if (pwd !== '123456') {
			uni.showToast({
				title: '支付密码错误，请重试',
				icon: 'none'
			})
			payPassword.value = ''
			isPasswordComplete.value = false
			return
		}

		paying.value = true
		uni.showLoading({
			title: '支付中...',
			mask: true
		})

		try {
			const res = await request({
				url: '/pay/mock',
				method: 'POST',
				data: {
					orderNo: order.value.orderNo
				}
			})

			uni.hideLoading()

			if (res.code === 200) {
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
					title: res.msg || '支付失败，请重试',
					icon: 'none'
				})
				payPassword.value = ''
				isPasswordComplete.value = false
			}
		} catch (error) {
			uni.hideLoading()
			console.error('支付失败', error)
			uni.showToast({
				title: '支付失败，请重试',
				icon: 'none'
			})
			payPassword.value = ''
			isPasswordComplete.value = false
		} finally {
			paying.value = false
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

	// 获取状态文本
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

	// 获取状态渐变背景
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

	// 获取状态图标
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

	// 获取状态描述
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

	// 加载订单详情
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
		} catch (error) {
			console.error('加载订单失败', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		} finally {
			uni.hideLoading()
		}
	}

	// 取消订单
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

	// 确认收货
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

	// 跳转商品详情
	const goToProduct = (productId) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${productId}`
		})
	}

	// 去评价
	const goToComment = () => {
		uni.navigateTo({
			url: `/pages/comment/add?orderId=${order.value.id}`
		})
	}
	
	// 监听评价成功事件
	const handleCommentSuccess = (data) => {
		if (data && data.orderId === order.value.id) {
			loadOrderDetail(order.value.id)
		}
	}

	onLoad((options) => {
		const id = options.id
		if (id) {
			loadOrderDetail(id)
			if (options.pay === 'true') {
				setTimeout(() => {
					showPayPasswordPopup()
				}, 500)
			}
		}
		// 添加事件监听
		uni.$on('commentSuccess', handleCommentSuccess)
	})
	
	onShow(() => {
		// 每次显示时刷新
		if (order.value.id) {
			loadOrderDetail(order.value.id)
		}
	})
	
	onUnload(() => {
		// 移除事件监听
		uni.$off('commentSuccess')
	})
</script>

<style scoped>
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

	/* 底部按钮 */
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

	/* ========== 微信支付弹窗 - 优化版 ========== */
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
	  from { transform: translateY(100%); opacity: 0; }
	  to { transform: translateY(0); opacity: 1; }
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
	  transition: background-color 0.2s;
	}
	
	.popup-close:active {
	  background-color: #f5f5f5;
	}
	
	.pay-method {
	  display: flex;
	  align-items: center;
	  justify-content: center;
	  gap: 12rpx;
	  margin-bottom: 40rpx;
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
	  margin-bottom: 48rpx;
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
	
	/* 密码输入区域 */
	.password-section {
	  margin-bottom: 30rpx;
	}
	
	.password-input-wrapper {
	  position: relative;
	  margin-bottom: 30rpx;
	}
	
	.password-input {
	  width: 100%;
	  height: 88rpx;
	  border: 2rpx solid #e0e0e0;
	  border-radius: 16rpx;
	  text-align: center;
	  font-size: 32rpx;
	  color: #333;
	  background-color: #f8f8f8;
	  padding: 0 20rpx;
	  opacity: 0;
	  position: absolute;
	  top: 0;
	  left: 0;
	  z-index: 1;
	}
	
	.password-input:focus {
	  border-color: #FF6B35;
	  background-color: #fff;
	}
	
	.password-dots {
	  display: flex;
	  justify-content: center;
	  gap: 24rpx;
	  padding: 20rpx 0;
	}
	
	.dot {
	  width: 32rpx;
	  height: 32rpx;
	  border-radius: 50%;
	  border: 2rpx solid #ddd;
	  background-color: #fff;
	  transition: all 0.2s;
	}
	
	.dot.active {
	  border-color: #FF6B35;
	  background-color: #FF6B35;
	}
	
	/* 数字键盘 */
	.number-keyboard {
	  background-color: #f8f8f8;
	  border-radius: 20rpx;
	  padding: 16rpx;
	  margin-top: 20rpx;
	}
	
	.keyboard-row {
	  display: flex;
	  justify-content: center;
	  gap: 12rpx;
	  margin-bottom: 12rpx;
	}
	
	.keyboard-row:last-child {
	  margin-bottom: 0;
	}
	
	.key {
	  flex: 1;
	  height: 96rpx;
	  background-color: #ffffff;
	  border-radius: 16rpx;
	  display: flex;
	  align-items: center;
	  justify-content: center;
	  font-size: 44rpx;
	  font-weight: 500;
	  color: #333;
	  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
	  transition: all 0.1s ease;
	}
	
	.key:active {
	  background-color: #f0f0f0;
	  transform: scale(0.96);
	  box-shadow: 0 1rpx 4rpx rgba(0, 0, 0, 0.08);
	}
	
	.key-empty {
	  background-color: transparent;
	  box-shadow: none;
	}
	
	.key-empty:active {
	  background-color: transparent;
	  transform: none;
	}
	
	/* 底部按钮 - 美化版 */
	.pay-actions {
	  display: flex;
	  gap: 24rpx;
	  margin-top: 30rpx;
	  padding: 0 0 10rpx;
	}
	
	.cancel-pay-btn, .confirm-pay-btn {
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
	
	.confirm-pay-btn[disabled]:active {
	  transform: none;
	  opacity: 0.6;
	}
</style>