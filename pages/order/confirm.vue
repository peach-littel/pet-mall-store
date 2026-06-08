<template>
	<view class="order-confirm">
		<!-- 收货地址 -->
		<view class="address-card" @click="selectAddress">
			<view class="address-info" v-if="selectedAddress">
				<view class="address-header">
					<text class="name">{{ selectedAddress.name }}</text>
					<text class="phone">{{ selectedAddress.phone }}</text>
					<text class="default-tag" v-if="selectedAddress.isDefault === 1">默认</text>
				</view>
				<text
					class="address-detail">{{ selectedAddress.province }}{{ selectedAddress.city }}{{ selectedAddress.district }}{{ selectedAddress.detail }}</text>
			</view>
			<view class="no-address" v-else>
				<text class="add-icon">+</text>
				<text>请选择收货地址</text>
			</view>
			<image src="/static/enter.png" class="arrow-icon" />
		</view>

		<!-- 商品列表 -->
		<view class="goods-card">
			<view class="card-title">商品清单</view>
			<view class="goods-item" v-for="item in orderItems" :key="item.skuId">
				<image :src="item.productImg" class="goods-img" />
				<view class="goods-info">
					<text class="goods-name">{{ item.productName }}</text>
					<text class="goods-sku">{{ item.skuName }}</text>
					<view class="goods-bottom">
						<text class="goods-price">¥{{ item.price }}</text>
						<text class="goods-num">x{{ item.num }}</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 订单信息 -->
		<view class="info-card">
			<view class="info-item">
				<text class="label">商品总价</text>
				<text class="value">¥{{ totalPrice }}</text>
			</view>
			<view class="info-item">
				<text class="label">运费</text>
				<text class="value">¥{{ freightPrice }}</text>
			</view>
			<view class="info-item" v-if="discountPrice > 0">
				<text class="label">优惠</text>
				<text class="value discount">-¥{{ discountPrice }}</text>
			</view>
			<view class="info-item total">
				<text class="label">实付金额</text>
				<text class="value">¥{{ payPrice }}</text>
			</view>
		</view>

		<!-- 订单备注 -->
		<view class="remark-card">
			<text class="label">订单备注</text>
			<input v-model="remark" placeholder="选填，请先和卖家协商一致" class="remark-input" />
		</view>

		<!-- 底部提交按钮 -->
		<view class="footer">
			<view class="total-info">
				<text class="total-label">实付：</text>
				<text class="total-price">¥{{ payPrice }}</text>
			</view>
			<button class="submit-btn" @click="submitOrder"
				:disabled="submitting">{{ submitting ? '提交中...' : '提交订单' }}</button>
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

	const cartIds = ref([])
	const skuId = ref(null)
	const num = ref(1)
	const productId = ref(null)
	const orderItems = ref([])
	const selectedAddress = ref(null)
	const remark = ref('')
	const submitting = ref(false)

	// 计算金额
	const totalPrice = computed(() => {
		return orderItems.value.reduce((sum, item) => sum + (item.price * item.num), 0).toFixed(2)
	})

	const freightPrice = computed(() => {
		return parseFloat(totalPrice.value) >= 88 ? '0.00' : '10.00'
	})

	const discountPrice = computed(() => {
		return '0.00'
	})

	const payPrice = computed(() => {
		return (parseFloat(totalPrice.value) + parseFloat(freightPrice.value) - parseFloat(discountPrice.value))
			.toFixed(2)
	})

	// 获取默认地址
	const loadDefaultAddress = async () => {
		try {
			const res = await request({
				url: '/address/list'
			})
			const addresses = res.data || []
			const defaultAddr = addresses.find(addr => addr.isDefault === 1)
			if (defaultAddr) {
				selectedAddress.value = defaultAddr
			} else if (addresses.length > 0) {
				selectedAddress.value = addresses[0]
			}
			console.log('地址已刷新:', selectedAddress.value)
		} catch (error) {
			console.error('获取地址失败', error)
		}
	}

	// 选择地址
	const selectAddress = () => {
		uni.navigateTo({
			url: '/pages/address/list?select=true'
		})
	}

	// 监听地址选择事件
	const onAddressSelected = (address) => {
		console.log('收到地址选择事件:', address)
		selectedAddress.value = address
	}

	// 加载订单商品
	const loadOrderItems = async () => {
		uni.showLoading({
			title: '加载中...',
			mask: true
		})
		try {
			// 从购物车结算
			if (cartIds.value.length > 0) {
				const cartIdsStr = cartIds.value.join(',')
				console.log('从购物车加载，cartIds:', cartIdsStr)
				const res = await request({
					url: `/cart/selected?cartIds=${cartIdsStr}`
				})
				console.log('购物车商品数据:', res.data)
				orderItems.value = res.data.map(item => ({
					...item,
					productName: item.productName,
					productImg: item.productImg,
					skuName: item.skuName,
					price: item.skuPrice,
					skuId: item.skuId,
					productId: item.productId,
					num: item.num
				}))
				console.log('orderItems 设置后:', orderItems.value)
			}
			// 直接购买
			else if (skuId.value && productId.value) {
				console.log('直接购买，skuId:', skuId.value, 'productId:', productId.value)
				const productRes = await request({
					url: `/product/detail/${productId.value}`
				})
				const skuRes = await request({
					url: `/product/sku/${skuId.value}`
				})
				console.log('商品信息:', productRes.data)
				console.log('SKU信息:', skuRes.data)
				orderItems.value = [{
					productId: productId.value,
					productName: productRes.data.name,
					productImg: productRes.data.coverImg,
					skuId: skuId.value,
					skuName: skuRes.data.skuName,
					price: skuRes.data.skuPrice,
					num: num.value
				}]
				console.log('orderItems 设置后:', orderItems.value)
			} else {
				console.log('没有商品信息，cartIds和skuId都为空')
			}
		} catch (error) {
			console.error('加载商品失败', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		} finally {
			uni.hideLoading()
		}
	}

	// 提交订单
	const submitOrder = async () => {
		console.log('=== 提交订单 ===')

		if (!selectedAddress.value) {
			uni.showToast({
				title: '请选择收货地址',
				icon: 'none'
			})
			return
		}

		if (!orderItems.value || orderItems.value.length === 0) {
			console.error('orderItems 为空')
			uni.showToast({
				title: '请选择商品',
				icon: 'none'
			})
			return
		}

		submitting.value = true
		uni.showLoading({
			title: '提交中...',
			mask: true
		})

		try {
			const submitData = {
				addressId: selectedAddress.value.id,
				remark: remark.value,
				cartItemIds: cartIds.value,
				productId: productId.value,
				skuId: skuId.value,
				num: num.value
			}

			const res = await request({
				url: '/order/create',
				method: 'POST',
				data: submitData
			})

			uni.hideLoading()
			uni.showToast({
				title: '订单创建成功',
				icon: 'success',
				duration: 1000
			})

			// 跳转到订单详情页进行支付
			setTimeout(() => {
				uni.redirectTo({
					url: `/pages/order/detail?id=${res.data.id}&pay=true`
				})
			}, 1000)
		} catch (error) {
			uni.hideLoading()
			console.error('提交订单失败:', error)
			uni.showToast({
				title: error.msg || '提交失败',
				icon: 'none'
			})
		} finally {
			submitting.value = false
		}
	}

	// 页面加载
	onLoad((options) => {
		console.log('确认订单页面加载', options)
		if (options.cartIds) {
			cartIds.value = options.cartIds.split(',').map(Number)
			console.log('从购物车结算, cartIds:', cartIds.value)
		}
		if (options.skuId) {
			skuId.value = parseInt(options.skuId)
			console.log('直接购买, skuId:', skuId.value)
		}
		if (options.num) {
			num.value = parseInt(options.num)
			console.log('数量:', num.value)
		}
		if (options.productId) {
			productId.value = parseInt(options.productId)
			console.log('商品ID:', productId.value)
		}
	
		// 监听地址选择事件
		uni.$on('addressSelected', onAddressSelected)
		
		loadDefaultAddress()
		loadOrderItems()
	})

	// 每次显示页面时刷新地址（从地址页返回时更新）
	onShow(() => {
		console.log('确认订单页面显示，刷新地址')
		loadDefaultAddress()
	})

	// 页面卸载时移除监听
	onUnload(() => {
		uni.$off('addressSelected', onAddressSelected)
	})
</script>

<style scoped>
	/* 样式保持不变 */
	.order-confirm {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-bottom: 120rpx;
	}

	.address-card {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		margin: 20rpx;
		padding: 30rpx;
		border-radius: 20rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		color: white;
	}

	.address-info {
		flex: 1;
	}

	.address-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-bottom: 12rpx;
	}

	.name {
		font-size: 32rpx;
		font-weight: bold;
	}

	.phone {
		font-size: 28rpx;
	}

	.default-tag {
		background-color: rgba(255, 255, 255, 0.3);
		padding: 4rpx 12rpx;
		border-radius: 20rpx;
		font-size: 22rpx;
	}

	.address-detail {
		font-size: 26rpx;
		opacity: 0.9;
	}

	.no-address {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.add-icon {
		font-size: 40rpx;
		font-weight: bold;
	}

	.arrow-icon {
		width: 32rpx;
		height: 32rpx;
		opacity: 0.7;
	}

	.goods-card,
	.info-card,
	.remark-card {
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
	}

	.goods-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}

	.goods-name {
		font-size: 28rpx;
		font-weight: 500;
	}

	.goods-sku {
		font-size: 24rpx;
		color: #999;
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
		font-size: 32rpx;
		font-weight: bold;
	}

	.info-item.total .value {
		color: #FF6B35;
		font-size: 40rpx;
		font-weight: bold;
	}

	.discount {
		color: #52C41A !important;
	}

	.remark-card {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.remark-card .label {
		font-size: 28rpx;
		color: #333;
	}

	.remark-input {
		flex: 1;
		font-size: 28rpx;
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
		justify-content: space-between;
		padding: 20rpx 30rpx;
		border-top: 1rpx solid #f0f0f0;
	}

	.total-info {
		display: flex;
		align-items: baseline;
		gap: 8rpx;
	}

	.total-label {
		font-size: 28rpx;
		color: #666;
	}

	.total-price {
		color: #FF6B35;
		font-size: 44rpx;
		font-weight: bold;
	}

	.submit-btn {
		background-color: #FF6B35;
		color: white;
		border-radius: 60rpx;
		font-size: 30rpx;
		padding: 20rpx 60rpx;
		margin: 0;
		border: none;
	}
</style>