<template>
	<view class="order-detail" v-if="order">
		<!--  下单人信息  -->
		<view class="info-card">
			<view class="card-title">下单人信息</view>
			<view class="user-info">
				<view class="user-row">
					<image :src="getImageUrl(order.userAvatar)" class="user-avatar" mode="aspectFill" />
					<view class="user-detail">
						<text class="user-name">{{ order.userNickname || '用户' }}</text>
						<text class="user-phone">{{ order.userPhone || '-' }}</text>
					</view>
				</view>
				<view class="user-remark" v-if="order.remark">
					<text class="remark-label">买家留言：</text>
					<text class="remark-text">{{ order.remark }}</text>
				</view>
			</view>
		</view>

		<!--  收货信息  -->
		<view class="info-card" v-if="order.receiverName || order.receiverAddress || order.receiverPhone">
			<view class="card-title">收货信息</view>
			<view class="address-info">
				<view class="address-row">
					<text class="name">{{ order.receiverName || '未知' }}</text>
					<text class="phone">{{ order.receiverPhone || '-' }}</text>
				</view>
				<view class="address-row" v-if="order.receiverProvince || order.receiverCity || order.receiverAddress">
					<text class="address">
						{{ order.receiverProvince || '' }}
						{{ order.receiverCity || '' }}
						{{ order.receiverDistrict || '' }}
						{{ order.receiverAddress || '' }}
					</text>
				</view>
			</view>
		</view>

		<!--  商品清单  -->
		<view class="goods-card">
			<view class="card-title">商品清单</view>
			<view class="goods-item" v-for="item in (order.orderItems || order.merchantItems || [])" :key="item.id"
				@click="goToProductDetail(item.productId)">
				<image :src="getImageUrl(item.productImg || item.productImage)" class="goods-img" />
				<view class="goods-info">
					<view class="goods-name-wrapper">
						<text class="goods-name">{{ item.productName || '未知商品' }}</text>
						<!-- 已完成订单显示评价状态 -->
						<text v-if="order.orderStatus === 3 && item.commented === true"
							class="commented-badge">已评价</text>
						<text v-else-if="order.orderStatus === 3 && item.commented === false"
							class="uncommented-badge">待评价</text>
					</view>
					<text class="goods-sku">{{ item.skuName || '-' }}</text>
					<view class="goods-bottom">
						<text class="goods-price">¥{{ item.price || 0 }}</text>
						<text class="goods-num">x{{ item.num || 1 }}</text>
						<text class="goods-subtotal">¥{{ item.subTotal || (item.price * item.num) || 0 }}</text>
					</view>
				</view>
			</view>
		</view>

		<!--  订单信息  -->
		<view class="info-card">
			<view class="card-title">订单信息</view>
			<view class="info-item">
				<text class="label">订单编号</text>
				<text class="value">{{ order.orderNo || '-' }}</text>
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

		<!--物流信息（独立卡片）-->
		<view class="logistics-card" v-if="order.orderStatus >= 2 && (order.logisticsCompany || order.logisticsNo)">
			<view class="logistics-header">
				<!-- <text class="logistics-icon">📦</text> -->
				<text class="logistics-title">物流信息</text>
			</view>
			<view class="logistics-body">
				<view class="logistics-row">
					<text class="logistics-label">物流公司</text>
					<text class="logistics-value">{{ order.logisticsCompany || '-' }}</text>
				</view>
				<view class="logistics-row">
					<text class="logistics-label">物流单号</text>
					<text class="logistics-value logistics-no">{{ order.logisticsNo || '-' }}</text>
				</view>
			</view>
		</view>

		<!--  费用明细  -->
		<view class="info-card">
			<view class="card-title">费用明细</view>
			<view class="info-item">
				<text class="label">商品总额</text>
				<text class="value">¥{{ order.totalPrice || 0 }}</text>
			</view>
			<view class="info-item" v-if="order.discountPrice && order.discountPrice > 0">
				<text class="label">优惠减免</text>
				<text class="value" style="color:#52C41A;">-¥{{ order.discountPrice }}</text>
			</view>
			<view class="info-item">
				<text class="label">运费</text>
				<text class="value">¥{{ order.freightPrice || 0 }}</text>
			</view>
			<view class="info-item total">
				<text class="label">实付金额</text>
				<text class="value">¥{{ order.payPrice || 0 }}</text>
			</view>
		</view>

		<!-- 底部操作按钮 -->
		<view class="footer-actions">
			<button v-if="order.orderStatus === 1" class="pay-btn" @click="showSendPopup = true">
				发货
			</button>
			<button v-if="order.orderStatus === 2 || order.orderStatus === 3" class="cancel-btn" @click="viewLogistics">
				查看物流
			</button>
		</view>
	</view>

	<!-- 加载状态 -->
	<view class="loading" v-else>
		<text class="loading-text">加载中...</text>
	</view>

	<!-- 发货弹窗 -->
	<LogisticsSendPopup
		v-model:visible="showSendPopup"
		:order-id="order?.id"
		:order-info="{ orderNo: order?.orderNo }"
		@success="onSendSuccess"
	/>
</template>

<script setup>
	import {ref,computed} from 'vue'
	import {onLoad} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {getImageUrl} from '@/utils/image'
	import LogisticsSendPopup from '@/components/LogisticsSendPopup.vue'

	const order = ref(null)

	//  发货弹窗相关 
	const showSendPopup = ref(false)
	// 发货成功回调
	const onSendSuccess = () => {
	    if (order.value?.id) {
	        loadOrderDetail(order.value.id)
	    }
	}


	//  计算是否所有商品都已评价 
	const isAllCommented = computed(() => {
		if (!order.value) return false
		const items = order.value.orderItems || order.value.merchantItems || []
		if (items.length === 0) return false
		return items.every(item => item.commented === true)
	})

	const formatDateTime = (dateTime) => {
		if (!dateTime) return '-'
		const date = new Date(dateTime)
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		const hours = String(date.getHours()).padStart(2, '0')
		const minutes = String(date.getMinutes()).padStart(2, '0')
		const seconds = String(date.getSeconds()).padStart(2, '0')
		return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
	}

	//  加载订单详情 
	const loadOrderDetail = async (id) => {
		uni.showLoading({
			title: '加载中...',
			mask: true
		})
		try {
			const res = await request({
				url: `/merchant/order/${id}`
			})

			const data = res.data
			const orderSource = data.order || data

			const orderData = {
				id: orderSource.id,
				orderNo: orderSource.orderNo,
				userId: orderSource.userId,
				totalPrice: orderSource.totalPrice,
				payPrice: orderSource.payPrice,
				freightPrice: orderSource.freightPrice,
				orderStatus: orderSource.orderStatus,
				createTime: orderSource.createTime,
				payTime: orderSource.payTime,
				sendTime: orderSource.sendTime,
				confirmTime: orderSource.confirmTime,
				addressId: orderSource.addressId,
				//物流信息 =====
				logisticsCompany: orderSource.logisticsCompany || '',
				logisticsNo: orderSource.logisticsNo || '',
				userNickname: data.userNickname || orderSource.userNickname || orderSource.nickname || '用户',
				userAvatar: data.userAvatar || orderSource.userAvatar || orderSource.avatar || '',
				userPhone: data.userPhone || orderSource.userPhone || orderSource.phone || '-',
				receiverName: data.receiverName || orderSource.receiverName || '',
				receiverPhone: data.receiverPhone || orderSource.receiverPhone || '',
				receiverProvince: data.receiverProvince || orderSource.receiverProvince || '',
				receiverCity: data.receiverCity || orderSource.receiverCity || '',
				receiverDistrict: data.receiverDistrict || orderSource.receiverDistrict || '',
				receiverAddress: data.receiverAddress || orderSource.receiverAddress || '',
				remark: data.remark || orderSource.remark || '',
				orderItems: data.merchantItems || orderSource.merchantItems || orderSource.orderItems || [],
				merchantItems: data.merchantItems || orderSource.merchantItems || orderSource.orderItems || []
			}

			order.value = orderData

		} catch (error) {
			console.error('加载订单失败:', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		} finally {
			uni.hideLoading()
		}
	}

	//  跳转商品详情 
	const goToProductDetail = (productId) => {
		if (!productId) {
			uni.showToast({
				title: '商品信息不存在',
				icon: 'none'
			})
			return
		}
		uni.navigateTo({
			url: `/pages/merchant/product/detail?id=${productId}`
		})
	}

	//  跳转评价 
	const goToComment = () => {
		const orderId = order.value.id
		if (!orderId) {
			uni.showToast({
				title: '订单信息错误',
				icon: 'none'
			})
			return
		}
		uni.navigateTo({
			url: `/pages/merchant/comment/add?orderId=${orderId}`
		})
	}

	//  查看物流 
	const viewLogistics = () => {
		const orderId = order.value.id
		if (!orderId) {
			uni.showToast({
				title: '订单不存在',
				icon: 'none'
			})
			return
		}
		
		// 跳转到物流详情页
		uni.navigateTo({
			url: `/pages/merchant/order/logistics?orderId=${orderId}`
		})
	}

	onLoad((options) => {
		if (options.id) {
			loadOrderDetail(options.id)
		} else {
			uni.showToast({
				title: '订单不存在',
				icon: 'none'
			})
			setTimeout(() => uni.navigateBack(), 1500)
		}
	})
</script>

<style scoped>
	.order-detail {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-bottom: 160rpx;
	}

	/*  状态卡片  */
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

	/*  卡片通用  */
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

	/*  下单人信息  */
	.user-info {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.user-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.user-avatar {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		background: #f0f0f0;
		flex-shrink: 0;
	}

	.user-detail {
		flex: 1;
	}

	.user-name {
		font-size: 30rpx;
		font-weight: 500;
		color: #333;
		display: block;
	}

	.user-phone {
		font-size: 26rpx;
		color: #999;
		display: block;
		margin-top: 4rpx;
	}

	.user-remark {
		padding-top: 12rpx;
		border-top: 1rpx solid #f0f0f0;
	}

	.remark-label {
		font-size: 24rpx;
		color: #999;
	}

	.remark-text {
		font-size: 24rpx;
		color: #333;
	}

	/*  收货信息  */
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

	/*  商品清单  */
	.goods-item {
		display: flex;
		gap: 20rpx;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #f5f5f5;
		cursor: pointer;
	}

	.goods-item:last-child {
		border-bottom: none;
	}

	.goods-item:active {
		opacity: 0.8;
		background: #f9f9f9;
		border-radius: 8rpx;
	}

	.goods-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		flex-shrink: 0;
		background: #f5f5f5;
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

	/*  订单信息  */
	.info-item {
		display: flex;
		justify-content: space-between;
		padding: 16rpx 0;
		font-size: 28rpx;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.info-item:last-child {
		border-bottom: none;
	}

	.info-item.total {
		margin-top: 16rpx;
		padding-top: 20rpx;
		border-top: 1rpx solid #f0f0f0;
		border-bottom: none;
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
		flex-shrink: 0;
	}

	.value {
		color: #333;
		text-align: right;
		word-break: break-all;
	}

	/*物流信息（独立卡片）*/
	.logistics-card {
		background-color: white;
		margin: 20rpx;
		border-radius: 20rpx;
		padding: 24rpx;
		/* border-left: 6rpx solid #FF6B35; */
	}

	.logistics-header {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 18rpx;
		padding-bottom: 14rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.logistics-icon {
		font-size: 32rpx;
	}

	.logistics-title {
		font-size: 30rpx;
		font-weight: bold;
		color: #333;
	}

	.logistics-body {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.logistics-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 28rpx;
	}

	.logistics-label {
		color: #999;
		flex-shrink: 0;
	}

	.logistics-value {
		color: #333;
		text-align: right;
		word-break: break-all;
	}

	.logistics-no {
		font-weight: 500;
		color: #1890FF;
		letter-spacing: 2rpx;
	}

	/*  底部按钮  */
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

	.footer-actions button {
		margin: 0;
		font-size: 26rpx;
		font-weight: 500;
		padding: 16rpx 40rpx;
		border-radius: 44rpx;
		border: none;
	}

	.pay-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.25);
	}

	.comment-btn {
		background-color: white;
		border: 1rpx solid #FF6B35 !important;
		color: #FF6B35;
	}

	.commented-btn {
		background-color: #f5f5f5;
		border: 1rpx solid #ddd !important;
		color: #999;
	}

	.cancel-btn {
		background-color: transparent;
		border: 1rpx solid #ddd !important;
		color: #999;
	}

	/*  加载状态  */
	.loading {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 100vh;
	}

	.loading-text {
		font-size: 28rpx;
		color: #999;
	}

	/*  发货弹窗  */
	.send-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 200;
	}

	.send-popup {
		background: white;
		border-radius: 24rpx;
		padding: 32rpx 36rpx 36rpx;
		width: 85%;
		max-width: 600rpx;
	}

	.popup-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 28rpx;
	}

	.popup-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}

	.popup-close {
		font-size: 36rpx;
		color: #999;
		padding: 4rpx 8rpx;
	}

	.popup-close:active {
		opacity: 0.5;
	}

	.send-form {
		margin-bottom: 8rpx;
	}

	.send-field {
		margin-bottom: 20rpx;
	}

	.field-label {
		font-size: 26rpx;
		color: #666;
		display: block;
		margin-bottom: 10rpx;
		font-weight: 500;
	}

	.field-input {
		width: 100%;
		height: 88rpx;
		padding: 0 20rpx;
		background: #f5f6fa;
		border-radius: 12rpx;
		font-size: 28rpx;
		box-sizing: border-box;
		border: 2rpx solid transparent;
		transition: border-color 0.2s;
		line-height: 88rpx;
	}

	.field-input:focus {
		border-color: #FF6B35;
		background: #ffffff;
	}

	.field-input::placeholder {
		color: #b0b0b0;
		font-size: 26rpx;
	}

	.popup-actions {
		display: flex;
		gap: 16rpx;
		margin-top: 8rpx;
	}

	.popup-actions view {
		flex: 1;
		text-align: center;
		padding: 22rpx 0;
		border-radius: 40rpx;
		font-size: 28rpx;
		font-weight: 500;
	}

	.cancel-btn {
		background: #f5f6fa;
		color: #666;
		border: 1rpx solid #e0e0e0;
	}

	.cancel-btn:active {
		background: #e8e8e8;
	}

	.confirm-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		box-shadow: 0 4rpx 16rpx rgba(255, 107, 53, 0.3);
	}

	.confirm-btn:active {
		opacity: 0.85;
		box-shadow: 0 2rpx 8rpx rgba(255, 107, 53, 0.2);
	}
</style>