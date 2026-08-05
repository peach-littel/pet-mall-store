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

		<!-- 商品清单 - 按店铺分组 -->
		<view class="goods-card">
			<view class="card-title">商品清单</view>
			
			<!-- 按店铺分组 -->
			<view class="shop-group" v-for="(group, index) in groupedItems" :key="index">
				<!-- 店铺标题 -->
				<view class="shop-group-header" @click="goToMerchantShop(group.merchantId)">
					<!-- 店铺头像 -->
					<image 
						:src="group.merchantAvatar || '/static/default-shop.png'" 
						class="shop-group-avatar"
						mode="aspectFill"
					/>
					<!-- 店铺名称和标识 -->
					<view class="shop-name-wrapper">
						<view class="shop-badge">
							<text class="shop-badge-icon">🏪</text>
							<text class="shop-badge-text">店铺</text>
						</view>
						<text class="shop-group-name">{{ group.merchantName || '官方自营' }}</text>
					</view>
					<!-- 进入店铺按钮 -->
					<view class="shop-enter-btn">
						<text class="shop-enter-text">进店</text>
						<text class="shop-group-arrow">›</text>
					</view>
				</view>
				
				<!-- 该店铺的商品列表 -->
				<view class="goods-item" v-for="item in group.items" :key="item.skuId">
					<image :src="getImageUrl(item.productImg)" class="goods-img" />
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
	import { getImageUrl } from '@/utils/image'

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

	// 根据商品是否包邮来计算运费
	const freightPrice = computed(() => {
		const allFreeShipping = orderItems.value.every(item => item.isFreeShipping === 1)
		
		if (allFreeShipping && orderItems.value.length > 0) {
			return '0.00'
		}
		
		if (parseFloat(totalPrice.value) >= 88) {
			return '0.00'
		}
		
		return '10.00'
	})

	const discountPrice = computed(() => {
		return '0.00'
	})

	const payPrice = computed(() => {
		return (parseFloat(totalPrice.value) + parseFloat(freightPrice.value) - parseFloat(discountPrice.value))
			.toFixed(2)
	})

	// 按店铺分组
	const groupedItems = computed(() => {
		const items = orderItems.value
		if (!items || items.length === 0) return []
		
		const groups = {}
		items.forEach(item => {
			const key = item.merchantId || 'self'
			if (!groups[key]) {
				groups[key] = {
					merchantId: item.merchantId,
					merchantName: item.merchantName || '官方自营',
					merchantAvatar: item.merchantAvatar || '',
					items: []
				}
			}
			groups[key].items.push(item)
		})
		
		return Object.values(groups)
	})

	//跳转到商家店铺
	const goToMerchantShop = (merchantId) => {
		if (!merchantId) {
			uni.showToast({ title: '该商品为平台自营', icon: 'none' })
			return
		}
		uni.navigateTo({
			url: `/pages/merchant/shop?merchantId=${merchantId}`
		})
	}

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
				const res = await request({
					url: `/cart/selected?cartIds=${cartIdsStr}`
				})
				orderItems.value = await Promise.all(res.data.map(async (item) => {
					//获取商品详情，获取商家信息
					const productRes = await request({
						url: `/product/detail/${item.productId}`
					})
					const product = productRes.data
					return {
						...item,
						productName: item.productName,
						productImg: item.productImg,
						skuName: item.skuName,
						price: item.skuPrice,
						skuId: item.skuId,
						productId: item.productId,
						num: item.num,
						isFreeShipping: item.isFreeShipping || 0,
						merchantId: product.merchantId || item.merchantId,
						merchantName: product.merchantName || item.merchantName || '官方自营',
						merchantAvatar: product.merchantAvatar || item.merchantAvatar || ''
					}
				}))
			}
			// 直接购买
			else if (skuId.value && productId.value) {
				const productRes = await request({
					url: `/product/detail/${productId.value}`
				})
				const skuRes = await request({
					url: `/product/sku/${skuId.value}`
				})
				const product = productRes.data
				orderItems.value = [{
					productId: productId.value,
					productName: product.name,
					productImg: product.coverImg,
					skuId: skuId.value,
					skuName: skuRes.data.skuName,
					price: skuRes.data.skuPrice,
					num: num.value,
					isFreeShipping: product.isFreeShipping || 0,
					merchantId: product.merchantId,
					merchantName: product.merchantName || '官方自营',
					merchantAvatar: product.merchantAvatar || ''
				}]
			} else {
				console.log('没有商品信息，cartIds和skuId都为空')
			}
		} catch (error) {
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

		if (!selectedAddress.value) {
			uni.showToast({
				title: '请选择收货地址',
				icon: 'none'
			})
			return
		}

		if (!orderItems.value || orderItems.value.length === 0) {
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
				title: '下单成功',
				icon: 'success',
				duration: 1000
			})

			setTimeout(() => {
				uni.redirectTo({
					url: `/pages/order/detail?id=${res.data.id}&pay=true`
				})
			}, 1000)
		} catch (error) {
			uni.hideLoading()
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
		if (options.cartIds) {
			cartIds.value = options.cartIds.split(',').map(Number)
		}
		if (options.skuId) {
			skuId.value = parseInt(options.skuId)
		}
		if (options.num) {
			num.value = parseInt(options.num)
		}
		if (options.productId) {
			productId.value = parseInt(options.productId)
		}
	
		uni.$on('addressSelected', onAddressSelected)
		
		loadDefaultAddress()
		loadOrderItems()
	})

	onShow(() => {
		loadDefaultAddress()
	})

	onUnload(() => {
		uni.$off('addressSelected', onAddressSelected)
	})
</script>

<style scoped>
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

	/* 店铺标题 */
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
		background: linear-gradient(135deg, #FFF8F5 0%, #FFEEE6 100%);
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
		color: #1a1a2e;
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
		/* margin-left: 104rpx; */
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
		transition: all 0.2s ease;
	}

	.goods-item:last-child {
		border-bottom: none;
		margin-bottom: 0;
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