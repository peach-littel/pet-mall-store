<template>
	<view class="browse-page">
		<scroll-view scroll-y class="content" @scrolltolower="onReachBottom" :lower-threshold="100">
			<!-- 加载状态 -->
			<view v-if="loading && browseList.length === 0" class="loading-container">
				<uni-load-more status="loading" />
			</view>

			<!-- 浏览记录列表 -->
			<view v-else-if="browseList.length > 0" class="browse-list">
				<view v-for="item in browseList" :key="item.id" class="browse-item"
					@click="goToProduct(item.productId)">
					<image :src="getFirstImage(item.productImage)" class="product-image" mode="aspectFill" />
					<view class="product-info">
						<text class="product-name">{{ item.productName }}</text>
						<text class="product-price">¥{{ item.productPrice }}</text>
						<text class="browse-time">{{ formatTime(item.browseTime) }}</text>
					</view>
					<view class="delete-btn" @click.stop="deleteRecord(item.id)">
						<text class="delete-icon">🗑️</text>
					</view>
				</view>

				<!-- 加载更多 -->
				<uni-load-more :status="loadMoreStatus" />
			</view>

			<!-- 空状态 -->
			<view v-else class="empty-container">
				<text class="empty-icon">👀</text>
				<text class="empty-text">暂无浏览记录</text>
				<button class="go-shopping-btn" @click="goToHome">去逛逛</button>
			</view>

			<!-- 底部占位，防止最后一条被按钮遮挡 -->
			<view style="height: 120rpx;"></view>
		</scroll-view>

		<!-- 底部清空按钮 -->
		<view v-if="browseList.length > 0" class="bottom-bar">
			<button class="clear-btn" @click="clearAllRecords">清空浏览记录</button>
		</view>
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

	const loading = ref(false)
	const browseList = ref([])
	const pageNum = ref(1)
	const pageSize = ref(20)
	const hasMore = ref(true)
	const loadMoreStatus = ref('more')

	const getFirstImage = (productImage) => {
		if (!productImage) return '/static/default-product.png'
		if (typeof productImage === 'string' && !productImage.startsWith('[')) {
			return productImage
		}
		try {
			const images = JSON.parse(productImage)
			if (Array.isArray(images) && images.length > 0) {
				return images[0]
			}
			return productImage
		} catch (e) {
			return productImage
		}
	}

	const formatTime = (time) => {
		if (!time) return ''
		const formatted = time.replace(/-/g, '/')
		const date = new Date(formatted)
		if (isNaN(date.getTime())) return ''
		
		const now = new Date()
		const diff = now - date

		if (diff < 24 * 60 * 60 * 1000 && date.getDate() === now.getDate()) {
			const hours = date.getHours().toString().padStart(2, '0')
			const minutes = date.getMinutes().toString().padStart(2, '0')
			return `今天 ${hours}:${minutes}`
		}

		const yesterday = new Date(now)
		yesterday.setDate(now.getDate() - 1)
		if (date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth()) {
			const hours = date.getHours().toString().padStart(2, '0')
			const minutes = date.getMinutes().toString().padStart(2, '0')
			return `昨天 ${hours}:${minutes}`
		}

		const month = (date.getMonth() + 1).toString().padStart(2, '0')
		const day = date.getDate().toString().padStart(2, '0')
		const hours = date.getHours().toString().padStart(2, '0')
		const minutes = date.getMinutes().toString().padStart(2, '0')
		return `${month}-${day} ${hours}:${minutes}`
	}

	const loadBrowseHistory = async (isRefresh = false) => {
		if (loading.value) return
		if (!hasMore.value && !isRefresh) return

		loading.value = true
		loadMoreStatus.value = 'loading'

		try {
			const res = await request({
				url: '/browse/list',
				method: 'GET',
				data: {
					pageNum: pageNum.value,
					pageSize: pageSize.value
				}
			})

			if (res.code === 200) {
				const newList = res.data.records || []

				if (isRefresh) {
					browseList.value = newList
					pageNum.value = 1
				} else {
					browseList.value = [...browseList.value, ...newList]
				}

				hasMore.value = newList.length === pageSize.value
				loadMoreStatus.value = hasMore.value ? 'more' : 'noMore'

				if (browseList.value.length === 0) {
					loadMoreStatus.value = 'more'
				}
			}
		} catch (error) {
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
			loadMoreStatus.value = 'more'
		} finally {
			loading.value = false
		}
	}

	const deleteRecord = async (id) => {
		uni.showModal({
			title: '提示',
			content: '确定删除这条浏览记录吗？',
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: `/browse/${id}`,
							method: 'DELETE'
						})
						pageNum.value = 1
						hasMore.value = true
						await loadBrowseHistory(true)
						uni.showToast({
							title: '删除成功',
							icon: 'success'
						})
					} catch (error) {
						console.error('删除失败', error)
						uni.showToast({
							title: '删除失败',
							icon: 'none'
						})
					}
				}
			}
		})
	}

	const clearAllRecords = () => {
		uni.showModal({
			title: '提示',
			content: '确定清空所有浏览记录吗？此操作不可恢复',
			confirmColor: '#FF6B35',
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: '/browse/clear',
							method: 'DELETE'
						})
						browseList.value = []
						hasMore.value = false
						uni.showToast({
							title: '清空成功',
							icon: 'success'
						})
					} catch (error) {
						uni.showToast({
							title: '清空失败',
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

	const goToHome = () => {
		uni.switchTab({
			url: '/pages/index/index'
		})
	}

	const onReachBottom = () => {
		if (hasMore.value && !loading.value) {
			pageNum.value++
			loadBrowseHistory()
		}
	}

	onShow(() => {
		pageNum.value = 1
		hasMore.value = true
		loadBrowseHistory(true)
	})
</script>

<style scoped>
	.browse-page {
		min-height: 100vh;
		height: 100vh;
		background-color: #f5f5f5;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	/*内容区域自动撑满剩余空间 */
	.content {
		flex: 1;
		height: 0;
		width: 100%;
	}

	.browse-list {
		background-color: #fff;
		margin: 20rpx;
		border-radius: 20rpx;
		overflow: hidden;
	}

	.browse-item {
		display: flex;
		align-items: center;
		padding: 24rpx;
		border-bottom: 1rpx solid #f0f0f0;
		position: relative;
	}

	.browse-item:last-child {
		border-bottom: none;
	}

	.product-image {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		margin-right: 24rpx;
		background-color: #f5f5f5;
	}

	.product-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.product-name {
		font-size: 28rpx;
		color: #333;
		font-weight: 500;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.product-price {
		font-size: 32rpx;
		color: #FF6B35;
		font-weight: bold;
	}

	.browse-time {
		font-size: 22rpx;
		color: #999;
	}

	.delete-btn {
		padding: 20rpx;
		margin-left: 20rpx;
	}

	.delete-icon {
		font-size: 40rpx;
		opacity: 0.6;
	}

	.loading-container,
	.empty-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 200rpx 60rpx;
	}

	.empty-icon {
		font-size: 120rpx;
		margin-bottom: 40rpx;
		opacity: 0.5;
	}

	.empty-text {
		font-size: 28rpx;
		color: #999;
		margin-bottom: 60rpx;
	}

	.go-shopping-btn {
		width: 240rpx;
		height: 80rpx;
		line-height: 80rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: #fff;
		border-radius: 40rpx;
		font-size: 28rpx;
		border: none;
	}

	/*底部按钮 - 固定到底部 */
	.bottom-bar {
		flex-shrink: 0;
		background-color: #fff;
		padding: 20rpx 30rpx;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
		box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
		z-index: 10;
	}

	.clear-btn {
		width: 100%;
		height: 88rpx;
		line-height: 88rpx;
		background-color: #fff;
		color: #FF4D4F;
		border: 1rpx solid #FF4D4F;
		border-radius: 44rpx;
		font-size: 28rpx;
	}
</style>