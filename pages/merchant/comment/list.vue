<template>
	<view class="merchant-comment-list">
		<!-- 统计信息 -->
		<view class="statistics-card" v-if="totalCount > 0">
			<view class="stat-item">
				<text class="stat-num">{{ totalCount }}</text>
				<text class="stat-label">总评价</text>
			</view>
			<view class="stat-item">
				<text class="stat-num">{{ avgScore }}</text>
				<text class="stat-label">平均评分</text>
			</view>
			<view class="stat-item">
				<view class="stars">
					<text v-for="i in 5" :key="i" :class="['star', i <= Math.floor(avgScoreNum) ? 'active' : '']">★</text>
				</view>
				<text class="stat-label">评分</text>
			</view>
		</view>

		<!-- 评分筛选 -->
		<view class="score-filter" v-show="totalCount > 0">
			<view v-for="item in scoreOptions" :key="item.value"
				:class="['filter-item', currentScore === item.value ? 'active' : '']"
				@click="filterByScore(item.value)">
				{{ item.label }}
			</view>
		</view>

		<!-- 评价列表 -->
		<view class="comment-item" v-for="comment in commentList" :key="comment.id">
			<view class="comment-header">
				<image 
					:src="getAvatar(comment.userAvatar)" 
					class="avatar" 
					mode="aspectFill"
				/>
				<view class="user-info">
					<text class="nickname">{{ comment.userNickname || '匿名用户' }}</text>
					<view class="stars">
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
					mode="aspectFill" @click="previewImages(idx, getCommentImages(comment.images))" />
			</view>
			<!-- 商品信息卡片-->
			<view class="comment-product" @click="goToProduct(comment.productId)">
				<image 
					v-if="comment.productImage" 
					:src="getImageUrl(comment.productImage)" 
					class="product-thumb"
					mode="aspectFill"
				/>
				<image 
					v-else 
					src="/static/default-product.png" 
					class="product-thumb"
					mode="aspectFill"
				/>
				<view class="product-info">
					<text class="product-name">{{ comment.productName || '未知商品' }}</text>
					<view class="product-meta">
						<text class="product-sku" v-if="comment.skuName">{{ comment.skuName }}</text>
						<text class="product-price">¥{{ comment.price || '0.00' }}</text>
					</view>
				</view>
				<view class="product-arrow">›</view>
			</view>
			<view class="reply-section" v-if="comment.reply">
				<text class="reply-label">💬 商家回复：</text>
				<text class="reply-content">{{ comment.reply }}</text>
			</view>
			<view class="reply-btn" v-if="!comment.reply" @click="showReplyDialog(comment)">
				<text>回复</text>
			</view>
		</view>

		<!-- 空状态 - 总数据为0 -->
		<view class="empty" v-if="!loading && totalCount === 0">
			<text class="empty-icon">📝</text>
			<text class="empty-title">暂无评价</text>
			<text class="empty-desc">用户购买您的商品后会在这里留下评价</text>
		</view>

		<!-- 筛选无数据提示 -->
		<view class="empty" v-else-if="!loading && commentList.length === 0 && totalCount > 0">
			<text class="empty-icon">🔍</text>
			<text class="empty-title">暂无{{ getCurrentScoreLabel() }}评价</text>
			<text class="empty-desc">当前筛选条件下没有找到评价，试试其他条件</text>
		</view>

		<!-- 加载更多 -->
		<view class="load-more" v-if="loading">加载中...</view>
		<view class="no-more" v-if="noMore && commentList.length > 0">没有更多了</view>

		<!-- 回复弹窗 -->
		<view class="reply-mask" v-if="replyVisible" @click="replyVisible = false">
			<view class="reply-popup" @click.stop>
				<view class="reply-header">
					<text class="reply-title">回复评价</text>
					<view class="reply-close" @click="replyVisible = false">✕</view>
				</view>
				<view class="reply-body">
					<view class="reply-original">
						<text class="original-label">原评价：</text>
						<text class="original-content">{{ currentComment?.content || '' }}</text>
					</view>
					<textarea v-model="replyContent" placeholder="请输入回复内容（限200字）" maxlength="200" class="reply-input" />
					<text class="reply-count">{{ replyContent.length }}/200</text>
				</view>
				<view class="reply-footer">
					<view class="reply-btn-cancel" @click="replyVisible = false">取消</view>
					<view class="reply-btn-submit" @click="submitReply">提交回复</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import { ref, computed } from 'vue'
	import { onLoad, onReachBottom } from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getImageUrl } from '@/utils/image'

	const commentList = ref([])
	const allComments = ref([])  // 所有评价数据（用于统计）
	const total = ref(0)         // 当前筛选数量
	const totalCount = ref(0)    // 总评价数
	const loading = ref(false)
	const noMore = ref(false)
	const pageNum = ref(1)
	const pageSize = ref(10)
	const currentScore = ref(0)

	const scoreOptions = [
		{ label: '全部', value: 0 },
		{ label: '好评', value: 5 },
		{ label: '中评', value: 3 },
		{ label: '差评', value: 1 }
	]

	const replyVisible = ref(false)
	const currentComment = ref(null)
	const replyContent = ref('')

	// 使用 allComments 计算平均评分（不受筛选影响）
	const avgScoreNum = computed(() => {
		if (allComments.value.length === 0) return 0
		const totalScore = allComments.value.reduce((sum, item) => sum + item.score, 0)
		return totalScore / allComments.value.length
	})
	const avgScore = computed(() => avgScoreNum.value.toFixed(1))

	// 获取当前筛选标签名称
	const getCurrentScoreLabel = () => {
		const option = scoreOptions.find(item => item.value === currentScore.value)
		return option ? option.label : '全部'
	}

	const getAvatar = (avatar) => {
		if (!avatar) return '/static/default-avatar.png'
		// 如果已经是完整URL，直接返回
		if (avatar.startsWith('http')) return avatar
		// 否则使用 getImageUrl 处理
		return getImageUrl(avatar)
	}

	const getCommentImages = (images) => {
		if (!images) return []
		if (typeof images === 'string') {
			try {
				const parsed = JSON.parse(images)
				if (Array.isArray(parsed)) return parsed
			} catch (e) {
				if (images.includes(',')) {
					return images.split(',').filter(img => img.trim())
				}
				return [images]
			}
		}
		if (Array.isArray(images)) return images
		return []
	}

	const previewImages = (index, images) => {
		const urls = images.map(img => getImageUrl(img))
		uni.previewImage({
			urls: urls,
			current: index,
			indicator: 'number'
		})
	}

	const formatTime = (dateTime) => {
		if (!dateTime) return ''
		const date = new Date(dateTime)
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		const hours = String(date.getHours()).padStart(2, '0')
		const minutes = String(date.getMinutes()).padStart(2, '0')
		return `${year}-${month}-${day} ${hours}:${minutes}`
	}

	const filterByScore = (score) => {
		currentScore.value = score
		loadComments(true)
	}

	const loadComments = async (reset = false) => {
		if (loading.value) return
		if (reset) {
			pageNum.value = 1
			noMore.value = false
		}
		if (noMore.value) return

		loading.value = true
		try {
			const params = {
				pageNum: pageNum.value,
				pageSize: pageSize.value
			}
			if (currentScore.value !== 0) {
				params.score = currentScore.value
			}

			const res = await request({
				url: '/merchant/comment/list',
				params
			})

			const records = res.data.records || []

			// 只在首次加载时设置总评价数和所有评价数据
			if (totalCount.value === 0) {
				totalCount.value = res.data.total || 0
				allComments.value = records
			}

			// 当前筛选数量
			total.value = res.data.total || 0

			if (reset) {
				commentList.value = records
			} else {
				commentList.value = [...commentList.value, ...records]
			}
			noMore.value = records.length < pageSize.value
			pageNum.value++
		} catch (error) {
			console.error('加载评价失败', error)
		} finally {
			loading.value = false
		}
	}
	
	// 跳转商品详情
	const goToProduct = (productId) => {
		if (productId) {
			uni.navigateTo({
				url: `/pages/product/detail?id=${productId}`
			})
		}
	}

	const showReplyDialog = (comment) => {
		currentComment.value = comment
		replyContent.value = ''
		replyVisible.value = true
	}

	const submitReply = async () => {
		if (!replyContent.value.trim()) {
			uni.showToast({ title: '请输入回复内容', icon: 'none' })
			return
		}
		if (!currentComment.value) return

		uni.showLoading({ title: '提交中...', mask: true })
		try {
			await request({
				url: `/merchant/admin/comment/${currentComment.value.id}/reply`,
				method: 'PUT',
				data: { reply: replyContent.value.trim() }
			})
			uni.hideLoading()
			uni.showToast({ title: '回复成功', icon: 'success' })
			replyVisible.value = false

			const index = commentList.value.findIndex(item => item.id === currentComment.value.id)
			if (index !== -1) {
				commentList.value[index].reply = replyContent.value.trim()
			}
		} catch (error) {
			uni.hideLoading()
			uni.showToast({ title: error.msg || '回复失败', icon: 'none' })
		}
	}

	onReachBottom(() => {
		if (!loading.value && !noMore.value) {
			loadComments(false)
		}
	})

	onLoad(() => {
	    //验证用户是否为商家
	    const userInfo = uni.getStorageSync('userInfo')
	    let user = null
	    try {
	        user = userInfo ? (typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo) : null
	    } catch (e) {
	        user = null
	    }
	    
	    if (!user || user.role !== 1) {
	        uni.showToast({ 
	            title: user?.role === 0 ? '您还不是商家，请先申请' : '请先登录', 
	            icon: 'none' 
	        })
	        setTimeout(() => uni.navigateBack(), 1500)
	        return
	    }
	    
	    loadComments(true)
	})
</script>

<style scoped>
	.merchant-comment-list {
		min-height: 100vh;
		background: #f5f5f5;
		padding: 20rpx;
		padding-bottom: 40rpx;
	}

	.statistics-card {
		background: white;
		border-radius: 16rpx;
		padding: 24rpx 0;
		margin-bottom: 20rpx;
		display: flex;
		flex-wrap: wrap;
	}

	.stat-item {
		flex: 1;
		min-width: 25%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6rpx;
		border-right: 1rpx solid #f0f0f0;
	}

	.stat-item:last-child {
		border-right: none;
	}

	.stat-num {
		font-size: 40rpx;
		font-weight: bold;
		color: #FF6B35;
	}

	.stat-label {
		font-size: 24rpx;
		color: #999;
	}

	.stars {
		display: flex;
		gap: 4rpx;
	}

	.star {
		font-size: 28rpx;
		color: #ddd;
	}

	.star.active {
		color: #FFC107;
	}

	.score-filter {
		display: flex;
		background: white;
		border-radius: 16rpx;
		padding: 12rpx 16rpx;
		margin-bottom: 20rpx;
		gap: 12rpx;
	}

	.filter-item {
		flex: 1;
		text-align: center;
		padding: 12rpx 0;
		font-size: 24rpx;
		color: #666;
		border-radius: 40rpx;
		background: #f5f5f5;
	}

	.filter-item.active {
		background: #FF6B35;
		color: white;
	}

	.comment-item {
		background: white;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;
	}

	.comment-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-bottom: 12rpx;
	}

	.avatar {
		width: 64rpx;
		height: 64rpx;
		border-radius: 50%;
		background: #f0f0f0;
	}

	.user-info {
		flex: 1;
	}

	.nickname {
		font-size: 26rpx;
		font-weight: 500;
		color: #333;
	}

	.time {
		font-size: 22rpx;
		color: #999;
	}

	.comment-content {
		font-size: 28rpx;
		color: #333;
		line-height: 1.6;
		margin-bottom: 12rpx;
	}

	.comment-images {
		display: flex;
		gap: 12rpx;
		flex-wrap: wrap;
		margin-bottom: 12rpx;
	}

	.comment-images image {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		background: #f5f5f5;
	}

	/* 商品信息卡片 */
	.comment-product {
		display: flex;
		align-items: center;
		gap: 20rpx;
		padding: 18rpx 20rpx;
		margin-top: 16rpx;
		background: #ffffff;
		border-radius: 16rpx;
		border: 1rpx solid #f0f0f0;
		box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
		transition: all 0.25s ease;
		position: relative;
	}

	.comment-product:active {
		transform: scale(0.98);
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.08);
	}

	.product-thumb {
		width: 100rpx;
		height: 100rpx;
		border-radius: 12rpx;
		background: #f5f5f5;
		flex-shrink: 0;
		border: 2rpx solid #f5f5f5;
		object-fit: cover;
	}

	.product-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		min-width: 0;
	}

	.product-name {
		font-size: 28rpx;
		font-weight: 600;
		color: #1a1a2e;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		line-height: 1.4;
	}

	.product-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
	}

	.product-sku {
		font-size: 24rpx;
		color: #999;
		background: #f5f6fa;
		padding: 4rpx 16rpx;
		border-radius: 30rpx;
		flex-shrink: 0;
	}

	.product-price {
		font-size: 30rpx;
		color: #FF6B35;
		font-weight: 700;
		flex-shrink: 0;
	}

	.product-arrow {
		font-size: 36rpx;
		color: #ccc;
		padding: 0 4rpx;
		flex-shrink: 0;
		transition: transform 0.2s ease;
	}

	.comment-product:active .product-arrow {
		transform: translateX(6rpx);
		color: #FF6B35;
	}

	.reply-section {
		margin-top: 12rpx;
		padding: 12rpx 16rpx;
		background: #f0f7ff;
		border-radius: 8rpx;
	}

	.reply-label {
		font-size: 24rpx;
		color: #409EFF;
		font-weight: 500;
	}

	.reply-content {
		font-size: 24rpx;
		color: #333;
	}

	.reply-btn {
		margin-top: 12rpx;
		padding: 8rpx 24rpx;
		background: #FF6B35;
		color: white;
		font-size: 24rpx;
		border-radius: 30rpx;
		display: inline-block;
	}

	.reply-btn:active {
		opacity: 0.8;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 100rpx 0;
		background: white;
		border-radius: 16rpx;
	}

	.empty-icon {
		font-size: 100rpx;
	}

	.empty-title {
		font-size: 32rpx;
		color: #333;
		margin-top: 20rpx;
	}

	.empty-desc {
		font-size: 26rpx;
		color: #999;
		margin-top: 12rpx;
	}

	.load-more,
	.no-more {
		text-align: center;
		padding: 20rpx 0;
		font-size: 24rpx;
		color: #999;
	}

	.reply-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 999;
	}

	.reply-popup {
		width: 600rpx;
		background: white;
		border-radius: 32rpx;
		overflow: hidden;
	}

	.reply-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 30rpx 32rpx 20rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.reply-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}

	.reply-close {
		font-size: 36rpx;
		color: #999;
	}

	.reply-body {
		padding: 24rpx 32rpx;
	}

	.reply-original {
		padding: 16rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
		margin-bottom: 16rpx;
	}

	.original-label {
		font-size: 24rpx;
		color: #999;
	}

	.original-content {
		font-size: 26rpx;
		color: #333;
	}

	.reply-input {
		width: 100%;
		height: 200rpx;
		padding: 16rpx;
		background: #f5f5f5;
		border-radius: 12rpx;
		font-size: 28rpx;
	}

	.reply-count {
		display: block;
		text-align: right;
		font-size: 22rpx;
		color: #999;
		margin-top: 8rpx;
	}

	.reply-footer {
		display: flex;
		border-top: 1rpx solid #f0f0f0;
	}

	.reply-btn-cancel,
	.reply-btn-submit {
		flex: 1;
		text-align: center;
		padding: 28rpx 0;
		font-size: 30rpx;
	}

	.reply-btn-cancel {
		color: #666;
		background: #f5f5f5;
	}

	.reply-btn-submit {
		color: white;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
	}

	.reply-btn-cancel:active,
	.reply-btn-submit:active {
		opacity: 0.8;
	}
</style>