<template>
	<view class="order-list">
		<!-- 标签页 -->
		<view class="tabs">
			<view v-for="tab in tabs" :key="tab.value" :class="['tab-item', currentTab === tab.value ? 'active' : '']"
				@click="switchTab(tab.value)">
				{{ tab.name }}
			</view>
		</view>

		<!-- 订单列表 -->
		<scroll-view class="order-scroll" scroll-y @scrolltolower="loadMore" :refresher-enabled="true"
			@refresherrefresh="onRefresh" :refresher-triggered="refreshing">
			<view class="order-item" v-for="order in orderList" :key="order.id">
				<!-- 订单头部 -->
				<view class="order-header">
					<text class="order-no">订单号：{{ order.orderNo }}</text>
					<view class="order-status-wrapper">
						<text class="order-status" :style="{ color: getStatusColor(order.orderStatus) }">
							{{ getStatusText(order.orderStatus) }}
						</text>
						<!-- 已完成订单的评价标记 -->
						<text v-if="order.orderStatus === 3 && order.hasCommented === true" class="comment-tag">已评价</text>
						<text v-else-if="order.orderStatus === 3 && order.hasCommented === false" class="comment-tag uncommented">待评价</text>
					</view>
				</view>

				<!-- 商品列表 -->
				<view class="order-goods" v-for="item in order.orderItems" :key="item.id" @click="goToDetail(order.id)">
					<image :src="getImageUrl(item.productImg)" class="goods-img" />
					<view class="goods-info">
						<view class="goods-name-wrapper">
							<text class="goods-name">{{ item.productName }}</text>
							<text v-if="item.commented === true" class="commented-badge">已评价</text>
							<text v-else-if="order.orderStatus === 3 && item.commented === false" class="uncommented-badge">待评价</text>
						</view>
						<text class="goods-sku">{{ item.skuName || item.productName }}</text>
						<view class="goods-bottom">
							<text class="goods-price">¥{{ item.price }}</text>
							<text class="goods-num">x{{ item.num }}</text>
						</view>
					</view>
				</view>

				<!-- 订单底部 -->
				<view class="order-footer">
					<text class="total-num">共{{ order.orderItems?.length || 0 }}件商品</text>
					<text class="total-price">实付：¥{{ order.payPrice }}</text>
				</view>

				<!-- 操作按钮 -->
				<view class="order-actions">
					<button v-if="order.orderStatus === 0" class="action-btn cancel"
						@click="cancelOrder(order)">取消订单</button>
					<button v-if="order.orderStatus === 0" class="action-btn pay" @click="payOrder(order)">立即支付</button>
					<!-- 修改：联系客服传入 order 对象，并添加加载状态 -->
					<button v-if="order.orderStatus === 1" class="action-btn" 
						:disabled="contactLoading[order.id]"
						@click="contactService(order)">
						{{ contactLoading[order.id] ? '加载中...' : '联系客服' }}
					</button>
					<button v-if="order.orderStatus === 2" class="action-btn confirm"
						@click="confirmOrder(order)">确认收货</button>
					<!-- 已完成且未评价时显示评价按钮 -->
					<button v-if="order.orderStatus === 3 && order.hasCommented === false" class="action-btn comment"
						@click="goToComment(order)">评价</button>
					<!-- 已完成且已评价时显示已评价（禁用） -->
					<button v-if="order.orderStatus === 3 && order.hasCommented === true" class="action-btn commented" disabled>
						已评价
					</button>
					<button class="action-btn" @click="goToDetail(order.id)">查看详情</button>
				</view>
			</view>

			<!-- 空状态 -->
			<view class="empty" v-if="!loading && orderList.length === 0">
				<view class="empty-icon-wrapper">
					<text class="empty-icon">📦</text>
				</view>
				<text class="empty-title">暂无订单</text>
				<text class="empty-desc">还没有相关订单，去逛逛吧~</text>
				<button class="go-shop-btn" @click="goToHome">去逛逛</button>
			</view>

			<!-- 加载状态 -->
			<view class="load-more" v-if="loading">加载中...</view>
			<view class="no-more" v-if="noMore && orderList.length > 0">没有更多了</view>
		</scroll-view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onShow,
		onLoad,
		onUnload
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getImageUrl } from '@/utils/image'

	const tabs = [{
			name: '全部',
			value: 'all'
		},
		{
			name: '待付款',
			value: 0
		},
		{
			name: '待发货',
			value: 1
		},
		{
			name: '待收货',
			value: 2
		},
		{
			name: '已完成',
			value: 3
		}
	]

	const currentTab = ref('all')
	const orderList = ref([])
	const pageNum = ref(1)
	const pageSize = ref(10)
	const loading = ref(false)
	const noMore = ref(false)
	const refreshing = ref(false)
	
	// 联系客服的加载状态
	const contactLoading = ref({})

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

	// 获取状态颜色
	const getStatusColor = (status) => {
		const map = {
			0: '#FAAD14',
			1: '#1890FF',
			2: '#52C41A',
			3: '#999999',
			4: '#FF4D4F'
		}
		return map[status] || '#999999'
	}

	// 加载订单列表
	const loadOrders = async (reset = false) => {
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
			const params = {
				pageNum: pageNum.value,
				pageSize: pageSize.value
			}
			if (currentTab.value !== 'all') {
				params.status = currentTab.value
			}
			const res = await request({
				url: '/order/myList',
				params: params
			})

			const newList = res.data.records || []
			if (reset) {
				orderList.value = newList
			} else {
				orderList.value = [...orderList.value, ...newList]
			}

			noMore.value = newList.length < pageSize.value
			if (newList.length > 0) {
				pageNum.value++
			}
		} catch (error) {
			console.error('加载订单失败', error)
		} finally {
			loading.value = false
			refreshing.value = false
		}
	}

	// 切换标签
	const switchTab = (value) => {
		currentTab.value = value
		loadOrders(true)
	}

	// 加载更多
	const loadMore = () => {
		if (!noMore.value && !loading.value) {
			loadOrders()
		}
	}

	// 下拉刷新
	const onRefresh = () => {
		refreshing.value = true
		loadOrders(true)
	}

	// 取消订单
	const cancelOrder = (order) => {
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
							url: `/order/cancel/${order.orderNo}`,
							method: 'PUT'
						})
						uni.hideLoading()
						uni.showToast({
							title: '已取消',
							icon: 'success'
						})
						await loadOrders(true)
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

	// 支付订单
	const payOrder = (order) => {
		uni.navigateTo({
			url: `/pages/order/detail?id=${order.id}&pay=true`
		})
	}

	// 确认收货
	const confirmOrder = (order) => {
		uni.showModal({
			title: '提示',
			content: '请确认已收到商品',
			success: async (res) => {
				if (res.confirm) {
					uni.showLoading({
						title: '处理中...',
						mask: true
					})
					try {
						await request({
							url: `/order/confirm/${order.id}`,
							method: 'PUT'
						})
						uni.hideLoading()
						uni.showToast({
							title: '确认收货成功',
							icon: 'success'
						})
						await loadOrders(true)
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

	// 去评价
	const goToComment = (order) => {
		uni.navigateTo({
			url: `/pages/comment/add?orderId=${order.id}`
		})
	}

	//  联系客服（核心方法） 
	const contactService = async (order) => {
		// 防止重复点击
		if (contactLoading.value[order.id]) return
		
		// 设置加载状态
		contactLoading.value = { ...contactLoading.value, [order.id]: true }
		
		try {
			// 调用后端接口获取商家信息
			const res = await request({
				url: `/order/merchant/${order.id}`,
				method: 'GET'
			})
			
			if (res.code === 200 && res.data) {
				const { merchantId, merchantName, merchantAvatar } = res.data
				
				if (!merchantId) {
					uni.showToast({ title: '商家信息缺失', icon: 'none' })
					return
				}
				
				// 处理头像URL
				let avatar = merchantAvatar || ''
				if (avatar && avatar.includes('localhost')) {
					avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
				}
				
				// 跳转到聊天页面
				uni.navigateTo({
					url: `/pages/chat/detail?partnerId=${merchantId}&partnerName=${encodeURIComponent(merchantName || '商家')}&partnerAvatar=${encodeURIComponent(avatar)}`
				})
			} else {
				uni.showToast({ title: res.msg || '获取商家信息失败', icon: 'none' })
			}
		} catch (error) {
			console.error('获取商家信息失败:', error)
			uni.showToast({ title: '获取商家信息失败', icon: 'none' })
		} finally {
			// 清除加载状态
			contactLoading.value = { ...contactLoading.value, [order.id]: false }
		}
	}

	// 跳转详情
	const goToDetail = (id) => {
		uni.navigateTo({
			url: `/pages/order/detail?id=${id}`
		})
	}

	// 跳转首页
	const goToHome = () => {
		uni.switchTab({
			url: '/pages/index/index'
		})
	}

	// 监听评价成功事件，刷新列表
	const handleCommentSuccess = () => {
		loadOrders(true)
	}

	onLoad((options) => {
		if (options && options.status !== undefined) {
			currentTab.value = parseInt(options.status)
		}
		loadOrders(true)
		uni.$on('commentSuccess', handleCommentSuccess)
	})

	onShow(() => {
		loadOrders(true)
	})

	onUnload(() => {
		uni.$off('commentSuccess')
	})
</script>

<style scoped>
	/* 样式保持不变 */
	.order-list {
		height: 100vh;
		background-color: #f5f5f5;
		display: flex;
		flex-direction: column;
	}

	.tabs {
		display: flex;
		background-color: white;
		padding: 20rpx 0;
		position: sticky;
		top: 0;
		z-index: 10;
	}

	.tab-item {
		flex: 1;
		text-align: center;
		font-size: 28rpx;
		color: #666;
		padding: 16rpx 0;
		position: relative;
	}

	.tab-item.active {
		color: #FF6B35;
		font-weight: 500;
	}

	.tab-item.active::after {
		content: '';
		position: absolute;
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
		width: 60rpx;
		height: 4rpx;
		background-color: #FF6B35;
		border-radius: 2rpx;
	}

	.order-scroll {
		flex: 1;
		padding: 20rpx 20rpx 0 20rpx;
		box-sizing: border-box;
	}

	.order-item {
		background-color: white;
		border-radius: 20rpx;
		margin-bottom: 20rpx;
		overflow: hidden;
		width: 100%;
		box-sizing: border-box;
	}

	.order-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 24rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.order-status-wrapper {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.order-no {
		font-size: 26rpx;
		color: #666;
	}

	.order-status {
		font-size: 26rpx;
		font-weight: 500;
	}

	.comment-tag {
		background-color: #52C41A;
		color: white;
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
	}
	
	.comment-tag.uncommented {
		background-color: #FAAD14;
		color: white;
	}

	.commented-badge {
		background-color: #52C41A;
		color: white;
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
		flex-shrink: 0;
	}
	
	.uncommented-badge {
		background-color: #FAAD14;
		color: white;
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
		flex-shrink: 0;
	}

	.order-goods {
		display: flex;
		gap: 20rpx;
		padding: 24rpx;
		border-bottom: 1rpx solid #f5f5f5;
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
		overflow: hidden;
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
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.goods-sku {
		font-size: 24rpx;
		color: #999;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.goods-bottom {
		display: flex;
		justify-content: space-between;
		align-items: center;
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

	.order-footer {
		display: flex;
		justify-content: space-between;
		padding: 20rpx 24rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.total-num {
		font-size: 24rpx;
		color: #999;
	}

	.total-price {
		font-size: 30rpx;
		font-weight: bold;
		color: #FF6B35;
	}

	.order-actions {
		display: flex;
		justify-content: flex-end;
		gap: 20rpx;
		padding: 20rpx 24rpx;
	}

	.action-btn {
		background-color: white;
		border: 1rpx solid #ddd;
		border-radius: 60rpx;
		font-size: 24rpx;
		padding: 12rpx 32rpx;
		margin: 0;
		color: #666;
	}

	.action-btn.pay,
	.action-btn.confirm {
		background-color: #FF6B35;
		border-color: #FF6B35;
		color: white;
	}

	.action-btn.cancel {
		border-color: #FF4D4F;
		color: #FF4D4F;
	}

	.action-btn.comment {
		border-color: #52C41A;
		color: #52C41A;
	}

	.action-btn.commented {
		background-color: #f5f5f5;
		border-color: #ddd;
		color: #999;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 180rpx 60rpx;
		background-color: #f5f5f5;
		border-radius: 20rpx;
	}

	.empty-icon-wrapper {
		width: 200rpx;
		height: 200rpx;
		background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 40rpx;
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
	}

	.empty-icon {
		font-size: 100rpx;
		opacity: 0.7;
	}

	.empty-title {
		font-size: 32rpx;
		font-weight: 500;
		color: #333;
		margin-bottom: 12rpx;
	}

	.empty-desc {
		font-size: 26rpx;
		color: #999;
		margin-bottom: 48rpx;
		text-align: center;
	}

	.go-shop-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		border-radius: 60rpx;
		font-size: 28rpx;
		padding: 20rpx 80rpx;
		width: auto;
		border: none;
		box-shadow: 0 4rpx 16rpx rgba(255, 107, 53, 0.3);
		transition: all 0.3s ease;
	}

	.go-shop-btn:active {
		transform: scale(0.96);
		opacity: 0.9;
	}

	.load-more,
	.no-more {
		text-align: center;
		padding: 30rpx;
		font-size: 24rpx;
		color: #999;
	}
</style>