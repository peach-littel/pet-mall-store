<template>
	<view class="collect">
		<view class="product-grid" v-if="collectList.length > 0">
			<view class="product-card" v-for="item in collectList" :key="item.id" @click="goToProduct(item.productId)">
				<image :src="getImageUrl(item.product?.coverImg)" mode="aspectFill" class="product-img" />
				<view class="product-info">
					<text class="product-name">{{ item.product?.name }}</text>
					<text class="product-price">¥{{ item.product?.price }}</text>
					<view class="product-footer">
						<text class="product-sales">已售 {{ item.product?.sales || 0 }}</text>
						<text class="delete-btn" @click.stop="deleteCollect(item)">取消收藏</text>
					</view>
				</view>
			</view>
		</view>

		<view class="empty" v-else-if="!loading">
			<image src="/static/empty-collect.png" class="empty-img" />
			<text class="empty-text">暂无收藏商品</text>
			<button class="go-shop" @click="goToHome">去逛逛</button>
		</view>

		<view class="load-more" v-if="loading">加载中...</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onShow
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getImageUrl } from '@/utils/image'

	const collectList = ref([])
	const loading = ref(false)

	// 加载收藏列表
	const loadCollectList = async () => {
		loading.value = true
		try {
			const res = await request({
				url: '/collect/myList'
			})
			collectList.value = res.data || []
		} catch (error) {
			console.error('加载收藏失败', error)
		} finally {
			loading.value = false
		}
	}

	// 取消收藏
	const deleteCollect = (item) => {
		uni.showModal({
			title: '提示',
			content: '确定要取消收藏吗？',
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: `/collect/cancel/${item.productId}`,
							method: 'DELETE'
						})
						uni.showToast({
							title: '已取消收藏',
							icon: 'success'
						})
						loadCollectList()
					} catch (error) {
						console.error('取消收藏失败', error)
					}
				}
			}
		})
	}

	// 跳转商品详情
	const goToProduct = (id) => {
		uni.navigateTo({
			url: `/pages/product/detail?id=${id}`
		})
	}

	// 跳转首页
	const goToHome = () => {
		uni.switchTab({
			url: '/pages/index/index'
		})
	}

	onShow(() => {
		loadCollectList()
	})
</script>

<style scoped>
	.collect {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding: 20rpx;
	}

	.product-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 20rpx;
	}

	.product-card {
		background-color: white;
		border-radius: 16rpx;
		overflow: hidden;
	}

	.product-img {
		width: 100%;
		height: 320rpx;
	}

	.product-info {
		padding: 16rpx;
	}

	.product-name {
		font-size: 26rpx;
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		display: block;
	}

	.product-price {
		color: #FF6B35;
		font-size: 32rpx;
		font-weight: bold;
		margin-top: 8rpx;
		display: block;
	}

	.product-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 8rpx;
	}

	.product-sales {
		font-size: 22rpx;
		color: #999;
	}

	.delete-btn {
		font-size: 22rpx;
		color: #FF4D4F;
		padding: 4rpx 12rpx;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 200rpx 0;
	}

	.empty-img {
		width: 200rpx;
		height: 200rpx;
	}

	.empty-text {
		margin: 30rpx 0;
		font-size: 28rpx;
		color: #999;
	}

	.go-shop {
		background-color: #FF6B35;
		color: white;
		border-radius: 60rpx;
		font-size: 28rpx;
		padding: 16rpx 60rpx;
		width: auto;
	}

	.load-more {
		text-align: center;
		padding: 30rpx;
		font-size: 24rpx;
		color: #999;
	}
</style>