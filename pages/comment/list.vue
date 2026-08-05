<template>
	<view class="comment-list">
		<!-- 评分筛选 -->
		<view class="score-filter">
			<view v-for="score in scoreOptions" :key="score.value"
				:class="['filter-item', currentScore === score.value ? 'active' : '']"
				@click="filterByScore(score.value)">
				{{ score.name }}
			</view>
		</view>

		<!-- 评价列表 -->
		<view class="comment-item" v-for="comment in commentList" :key="comment.id">
			<view class="comment-header">
				<image :src="getImageUrl(comment.user?.avatar)" class="avatar" />
				<view class="user-info">
					<text class="nickname">{{ comment.user?.nickname || '匿名用户' }}</text>
					<view class="score">
						<text v-for="i in 5" :key="i" :class="['star', i <= comment.score ? 'active' : '']">★</text>
					</view>
				</view>
				<text class="time">{{ formatTime(comment.createTime) }}</text>
			</view>
			<view class="comment-content">
				<text>{{ comment.content }}</text>
			</view>
			<view class="comment-images" v-if="comment.images">
				<image v-for="(img, idx) in getCommentImages(comment.images)" :key="idx" :src="getImageUrl(img)"
					mode="aspectFill" @click="previewImage(idx, getCommentImages(comment.images))" />
			</view>
			<view class="comment-footer">
				<text class="sku">{{ comment.product?.name || '商品' }}</text>
			</view>
		</view>

		<!-- 空状态 -->
		<view class="empty" v-if="!loading && commentList.length === 0">
			<view class="empty-icon-wrapper">
				<text class="empty-icon">✍️</text>
			</view>
			<text class="empty-title">暂无评价</text>
			<text class="empty-desc">还没有发表过评价，去逛逛吧~</text>
			<button class="go-shop-btn" @click="goToHome">去逛逛</button>
		</view>

		<view class="load-more" v-if="loading">加载中...</view>
		<view class="no-more" v-if="noMore && commentList.length > 0">没有更多了</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		getImageUrl
	} from '@/utils/image'

	const commentList = ref([])
	const productId = ref(null)
	const currentScore = ref(0)
	const scoreOptions = [{
			name: '全部',
			value: 0
		},
		{
			name: '好评',
			value: 5
		},
		{
			name: '中评',
			value: 3
		},
		{
			name: '差评',
			value: 1
		}
	]
	const pageNum = ref(1)
	const pageSize = ref(10)
	const loading = ref(false)
	const noMore = ref(false)

	// 格式化时间（友好显示）
	const formatTime = (dateTimeStr) => {
		if (!dateTimeStr) return ''

		const date = new Date(dateTimeStr)
		if (isNaN(date.getTime())) return ''

		const now = new Date()
		const diff = Math.floor((now - date) / 1000)

		if (diff < 60) return '刚刚'
		if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
		if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
		if (diff < 604800) return `${Math.floor(diff / 86400)}天前`

		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		const hours = String(date.getHours()).padStart(2, '0')
		const minutes = String(date.getMinutes()).padStart(2, '0')

		return `${year}-${month}-${day} ${hours}:${minutes}`
	}

	// 加载评价列表
	const loadComments = async (reset = false) => {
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
			if (productId.value) {
				params.productId = productId.value
			}
			if (currentScore.value !== 0) {
				params.score = currentScore.value
			}

			const res = await request({
				url: '/comment/list',
				data: params
			})

			const newList = res.data.records || []
			if (reset) {
				commentList.value = newList
			} else {
				commentList.value = [...commentList.value, ...newList]
			}

			noMore.value = newList.length < pageSize.value
			if (newList.length > 0) {
				pageNum.value++
			}
		} catch (error) {
			console.error('加载评价失败', error)
		} finally {
			loading.value = false
		}
	}

	// 获取评论图片列表
	const getCommentImages = (images) => {
		if (!images) return []
		if (typeof images === 'string') {
			// 如果是 JSON 数组字符串
			try {
				const parsed = JSON.parse(images)
				if (Array.isArray(parsed)) {
					return parsed
				}
			} catch (e) {
				// 如果是逗号分隔的字符串
				if (images.includes(',')) {
					return images.split(',').filter(img => img.trim())
				}
				// 单张图片
				return [images]
			}
		}
		if (Array.isArray(images)) {
			return images
		}
		return []
	}

	// 评分筛选
	const filterByScore = (score) => {
		currentScore.value = score
		loadComments(true)
	}

	//预览图片 - 使用 getImageUrl 处理后的完整URL
	const previewImage = (index, images) => {
		if (!images || images.length === 0) {
			uni.showToast({
				title: '暂无图片',
				icon: 'none'
			})
			return
		}

		// 将图片URL转换为完整URL
		const fullUrls = images.map(img => getImageUrl(img))

		uni.previewImage({
			urls: fullUrls,
			current: index,
			indicator: 'number',
			fail: (err) => {
				console.error('预览图片失败:', err)
				uni.showToast({
					title: '预览失败',
					icon: 'none'
				})
			}
		})
	}

	onLoad((options) => {
		if (options && options.productId) {
			productId.value = parseInt(options.productId)
		}
		loadComments(true)
	})

	// 跳转首页
	const goToHome = () => {
		uni.switchTab({
			url: '/pages/index/index'
		})
	}
</script>

<style scoped>
	.comment-list {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding: 20rpx;
	}

	.score-filter {
		display: flex;
		background-color: white;
		border-radius: 60rpx;
		padding: 8rpx;
		margin-bottom: 20rpx;
	}

	.filter-item {
		flex: 1;
		text-align: center;
		padding: 16rpx 0;
		font-size: 26rpx;
		color: #666;
		border-radius: 60rpx;
	}

	.filter-item.active {
		background-color: #FF6B35;
		color: white;
	}

	.comment-item {
		background-color: white;
		border-radius: 20rpx;
		padding: 30rpx;
		margin-bottom: 20rpx;
	}

	.comment-header {
		display: flex;
		align-items: center;
		gap: 20rpx;
		margin-bottom: 20rpx;
	}

	.avatar {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
	}

	.user-info {
		flex: 1;
	}

	.nickname {
		font-size: 28rpx;
		font-weight: 500;
		display: block;
	}

	.score {
		margin-top: 8rpx;
	}

	.star {
		font-size: 28rpx;
		color: #ddd;
		margin-right: 4rpx;
	}

	.star.active {
		color: #FFC107;
	}

	.time {
		font-size: 22rpx;
		color: #999;
	}

	.comment-content {
		font-size: 28rpx;
		color: #333;
		line-height: 1.6;
		margin-bottom: 20rpx;
	}

	.comment-images {
		display: flex;
		gap: 16rpx;
		margin-bottom: 20rpx;
	}

	.comment-images image {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		background-color: #f5f5f5;
	}

	.comment-footer {
		border-top: 1rpx solid #f0f0f0;
		padding-top: 16rpx;
	}

	.sku {
		font-size: 24rpx;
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