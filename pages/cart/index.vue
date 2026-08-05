<template>
	<view class="cart">
		<!-- 购物车列表 -->
		<view class="cart-list" v-if="cartList.length > 0">
			<view class="cart-item" v-for="item in cartList" :key="item.id">
				<view class="checkbox" @click="toggleCheck(item)">
					<view :class="['check-icon', item.isChecked === 1 ? 'checked' : '']"></view>
				</view>
				<image :src="getFirstImage(item.productImg)" class="item-img" @click="goToProduct(item.productId)" mode="aspectFill" />
				<view class="item-info">
					<text class="item-name" @click="goToProduct(item.productId)">{{ item.productName }}</text>
					<text class="item-sku">{{ item.skuName }}</text>
					<view class="item-bottom">
						<text class="item-price">¥{{ item.skuPrice }}</text>
						<view class="quantity-control">
							<view class="btn minus" @click.stop="updateNum(item, -1)">-</view>
							<text class="num">{{ item.num }}</text>
							<view class="btn plus" @click.stop="updateNum(item, 1)">+</view>
						</view>
					</view>
				</view>
				<view class="delete-btn" @click="deleteItem(item)">
					<text>删除</text>
				</view>
			</view>
		</view>

		<!-- 空购物车 -->
		<view class="empty-cart" v-else>
			<view class="empty-icon">🛒</view>
			<text class="empty-title">购物车空空如也</text>
			<text class="empty-tip">快去添加宝贝吧~</text>
			<button class="go-shop" @click="goToHome">去逛逛</button>
		</view>

		<!-- 底部结算栏 -->
		<view class="footer" v-if="cartList.length > 0">
			<view class="all-check" @click="toggleAllCheck">
				<view :class="['check-icon', isAllChecked ? 'checked' : '']"></view>
				<text>全选</text>
			</view>
			<view class="total-info">
				<text class="total-price">合计：¥{{ totalPrice }}</text>
				<text class="total-num">(共{{ selectedCount }}件)</text>
				<text class="total-save" v-if="saveAmount > 0">已省¥{{ saveAmount }}</text>
			</view>
			<button class="settle-btn" @click="settleOrder">结算({{ selectedCount }})</button>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed
	} from 'vue'
	import {
		onShow
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

	const cartList = ref([])

	// 获取第一张图片（解析 JSON 数组或直接返回 URL）
	const getFirstImage = (productImg) => {
		if (!productImg) return ''
		// 如果是字符串且不是 JSON 数组格式
		if (typeof productImg === 'string' && !productImg.startsWith('[')) {
			return productImg
		}
		try {
			const images = JSON.parse(productImg)
			if (Array.isArray(images) && images.length > 0) {
				return images[0]
			}
			return productImg
		} catch (e) {
			return productImg
		}
	}

	const totalPrice = computed(() => {
		return cartList.value
			.filter(item => item.isChecked === 1)
			.reduce((sum, item) => sum + (item.skuPrice * item.num), 0)
			.toFixed(2)
	})

	const selectedCount = computed(() => {
		return cartList.value
			.filter(item => item.isChecked === 1)
			.reduce((sum, item) => sum + item.num, 0)
	})

	const saveAmount = computed(() => {
		return cartList.value
			.filter(item => item.isChecked === 1)
			.reduce((sum, item) => sum + ((item.marketPrice || item.skuPrice) - item.skuPrice) * item.num, 0)
			.toFixed(2)
	})

	const isAllChecked = computed(() => {
		return cartList.value.length > 0 && cartList.value.every(item => item.isChecked === 1)
	})

	const loadCart = async () => {
		try {
			const res = await request({
				url: '/cart/list'
			})
			cartList.value = res.data || []
		} catch (error) {
			console.error('加载购物车失败', error)
		}
	}

	const toggleCheck = async (item) => {
		const newChecked = item.isChecked === 1 ? 0 : 1
		try {
			await request({
				url: '/cart/checked',
				method: 'PUT',
				params: {
					cartId: item.id,
					isChecked: newChecked
				}
			})
			item.isChecked = newChecked
		} catch (error) {
			console.error('更新失败', error)
		}
	}

	const toggleAllCheck = async () => {
		const newChecked = isAllChecked.value ? 0 : 1
		try {
			for (const item of cartList.value) {
				await request({
					url: '/cart/checked',
					method: 'PUT',
					params: {
						cartId: item.id,
						isChecked: newChecked
					}
				})
				item.isChecked = newChecked
			}
		} catch (error) {
			console.error('全选失败', error)
		}
	}

	const updateNum = async (item, delta) => {
		const newNum = item.num + delta
		if (newNum < 1) return
		if (newNum > 999) {
			uni.showToast({
				title: '购买数量不能超过999',
				icon: 'none'
			})
			return
		}
		try {
			await request({
				url: '/cart/update',
				method: 'PUT',
				params: {
					cartId: item.id,
					num: newNum
				}
			})
			item.num = newNum
			await loadCart()
		} catch (error) {
			console.error('更新数量失败', error)
		}
	}

	const deleteItem = (item) => {
		uni.showModal({
			title: '提示',
			content: '确定要删除该商品吗？',
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: `/cart/delete/${item.id}`,
							method: 'DELETE'
						})
						await loadCart()
						uni.showToast({
							title: '删除成功',
							icon: 'success'
						})
					} catch (error) {
						console.error('删除失败', error)
					}
				}
			}
		})
	}

	const settleOrder = () => {
		const selectedItems = cartList.value.filter(item => item.isChecked === 1)
		if (selectedItems.length === 0) {
			uni.showToast({
				title: '请选择商品',
				icon: 'none'
			})
			return
		}
		const cartIds = selectedItems.map(item => item.id)
		uni.navigateTo({
			url: `/pages/order/confirm?cartIds=${cartIds.join(',')}`
		})
	}

	const goToHome = () => {
		uni.switchTab({
			url: '/pages/index/index'
		})
	}

	const goToProduct = (id) => {
		if (id) {
			uni.navigateTo({
				url: `/pages/product/detail?id=${id}`
			})
		}
	}

	onShow(() => {
		loadCart()
	})
</script>

<style scoped>
	.cart {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-bottom: 120rpx;
	}

	.cart-list {
		padding: 20rpx;
	}

	.cart-item {
		background-color: white;
		border-radius: 16rpx;
		padding: 20rpx;
		margin-bottom: 20rpx;
		display: flex;
		align-items: center;
		gap: 20rpx;
		position: relative;
	}

	.checkbox {
		width: 48rpx;
	}

	.check-icon {
		width: 40rpx;
		height: 40rpx;
		border: 2rpx solid #ddd;
		border-radius: 50%;
		background-color: white;
	}

	.check-icon.checked {
		background-color: #FF6B35;
		border-color: #FF6B35;
		position: relative;
	}

	.check-icon.checked::after {
		content: '✓';
		color: white;
		font-size: 24rpx;
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
	}

	.item-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
	}

	.item-info {
		flex: 1;
	}

	.item-name {
		font-size: 28rpx;
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		display: block;
	}

	.item-sku {
		font-size: 24rpx;
		color: #999;
		margin-top: 8rpx;
		display: block;
	}

	.item-bottom {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 16rpx;
	}

	.item-price {
		color: #FF6B35;
		font-size: 32rpx;
		font-weight: bold;
	}

	.quantity-control {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.quantity-control .btn {
		width: 48rpx;
		height: 48rpx;
		background-color: #f5f5f5;
		border-radius: 8rpx;
		text-align: center;
		line-height: 48rpx;
		font-size: 32rpx;
	}

	.quantity-control .num {
		font-size: 28rpx;
		min-width: 48rpx;
		text-align: center;
	}

	.delete-btn {
		position: absolute;
		right: 20rpx;
		top: 20rpx;
		padding: 8rpx 16rpx;
	}

	.delete-btn text {
		font-size: 24rpx;
		color: #999;
	}

	.empty-cart {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 150rpx 60rpx;
		background-color: #f5f5f5;
	}

	.empty-icon {
		font-size: 160rpx;
		color: #ccc;
		margin-bottom: 30rpx;
		opacity: 0.6;
	}

	.empty-title {
		font-size: 36rpx;
		font-weight: 500;
		color: #999;
		margin-bottom: 16rpx;
	}

	.empty-tip {
		font-size: 26rpx;
		color: #ccc;
		margin-bottom: 60rpx;
	}

	.go-shop {
		background-color: #FF6B35;
		color: white;
		border-radius: 60rpx;
		font-size: 28rpx;
		padding: 24rpx 80rpx;
		width: auto;
		border: none;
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
		border-top: 1rpx solid #eee;
		box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
	}

	.all-check {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.total-info {
		flex: 1;
		text-align: right;
	}

	.total-price {
		color: #FF6B35;
		font-size: 36rpx;
		font-weight: bold;
	}

	.total-num {
		font-size: 24rpx;
		color: #999;
		margin-left: 8rpx;
	}

	.total-save {
		font-size: 22rpx;
		color: #52C41A;
		margin-left: 8rpx;
		display: block;
	}

	.settle-btn {
		background-color: #FF6B35;
		color: white;
		border-radius: 60rpx;
		font-size: 28rpx;
		padding: 20rpx 40rpx;
		margin: 0;
		line-height: 1;
	}
</style>