<template>
	<view class="product-list">
		<!-- 统计 -->
		<view class="stats-bar">
			<text>共 {{ total }} 件商品</text>
			<view class="stats-tags">
				<text class="tag" :class="{ active: statusFilter === 1 }" @click="filterByStatus(1)">已上架</text>
				<text class="tag" :class="{ active: statusFilter === 0 }" @click="filterByStatus(0)">已下架</text>
				<text class="tag" :class="{ active: statusFilter === null }" @click="filterByStatus(null)">全部</text>
			</view>
		</view>

		<!-- 搜索 -->
		<view class="search-bar">
			<input v-model="keyword" placeholder="搜索商品名称" @confirm="handleSearch" class="search-input" />
			<text class="search-btn" @click="handleSearch">搜索</text>
		</view>

		<!-- 商品列表 -->
		<view class="product-grid" v-if="list.length > 0">
			<view class="product-card" v-for="item in list" :key="item.id" @click="goToDetail(item.id)">
				<!--使用 getImageUrl 处理图片 -->
				<image :src="getImageUrl(item.coverImg)" class="product-img" mode="aspectFill" @error="onImageError" />
				<view class="product-info">
					<text class="product-name">{{ item.name }}</text>
					<text class="product-price">¥{{ item.price }}</text>
					<view class="product-meta">
						<text class="stock">库存 {{ item.stock }}</text>
						<text class="sales">销量 {{ item.sales || 0 }}</text>
					</view>
					<view class="product-status">
						<text class="status-tag" :class="item.status === 1 ? 'online' : 'offline'">
							{{ item.status === 1 ? '已上架' : '已下架' }}
						</text>
					</view>
				</view>
				<view class="product-actions" @click.stop>
					<text class="action-btn edit" @click="goToEdit(item.id)">编辑</text>
					<text class="action-btn" :class="item.status === 1 ? 'offline' : 'online'"
						@click="toggleStatus(item)">
						{{ item.status === 1 ? '下架' : '上架' }}
					</text>
					<text class="action-btn delete" @click="deleteProduct(item)">删除</text>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view class="empty" v-else-if="!loading">
			<text class="empty-icon">📦</text>
			<text class="empty-title">暂无商品</text>
			<text class="empty-desc">点击下方按钮发布您的第一个商品</text>
		</view>

		<view class="load-more" v-if="loading">加载中...</view>
		<view class="no-more" v-if="noMore && list.length > 0">没有更多了</view>

		<!-- 底部按钮 -->
		<view class="bottom-btn" @click="goToAdd">
			<text>+ 发布商品</text>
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
	//导入图片工具函数
	import {
		getImageUrl
	} from '@/utils/image.js'

	const list = ref([])
	const total = ref(0)
	const pageNum = ref(1)
	const pageSize = ref(10)
	const loading = ref(false)
	const noMore = ref(false)
	const keyword = ref('')
	const statusFilter = ref(null)

	//图片加载失败处理
	const onImageError = (e) => {
		e.target.src = '/static/icon/empty-product.png'
	}

	const loadData = async (reset = false) => {
		if (loading.value) return
		if (!reset && noMore.value) return

		loading.value = true
		try {
			const params = {
				pageNum: pageNum.value,
				pageSize: pageSize.value,
				keyword: keyword.value || undefined,
				status: statusFilter.value !== null ? statusFilter.value : undefined
			}
			const res = await request({
				url: '/merchant/product/list',
				params
			})
			const newList = res.data.records || []
			if (reset) {
				list.value = newList
			} else {
				list.value = [...list.value, ...newList]
			}
			total.value = res.data.total || 0
			noMore.value = newList.length < pageSize.value
			if (newList.length > 0) pageNum.value++
		} catch (error) {
			console.error('加载商品失败', error)
		} finally {
			loading.value = false
		}
	}

	const filterByStatus = (status) => {
		statusFilter.value = status
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	}

	const handleSearch = () => {
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	}

	const toggleStatus = async (item) => {
		const newStatus = item.status === 1 ? 0 : 1
		try {
			await request({
				url: `/merchant/product/${item.id}/status`,
				method: 'PUT',
				data: {
					status: newStatus
				}
			})
			item.status = newStatus
			uni.showToast({
				title: newStatus === 1 ? '已上架' : '已下架',
				icon: 'success'
			})
		} catch (error) {
			console.error('操作失败', error)
			uni.showToast({
				title: '操作失败',
				icon: 'none'
			})
		}
	}

	const deleteProduct = (item) => {
		uni.showModal({
			title: '提示',
			content: `确定要删除商品【${item.name}】吗？`,
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: `/merchant/product/${item.id}`,
							method: 'DELETE'
						})
						uni.showToast({
							title: '删除成功',
							icon: 'success'
						})
						loadData(true)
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

	//跳转商品详情 
	const goToDetail = (id) => {
		uni.navigateTo({
			url: `/pages/merchant/product/detail?id=${id}`
		})
	}

	const goToAdd = () => {
		uni.navigateTo({
			url: '/pages/merchant/product/add'
		})
	}

	const goToEdit = (id) => {
		uni.navigateTo({
			url: `/pages/merchant/product/edit?id=${id}`
		})
	}

	onShow(() => {
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	})
</script>

<style scoped>
	.product-list {
		min-height: 100vh;
		background: #f5f5f5;
		padding-bottom: 140rpx;
	}

	.stats-bar {
		background: white;
		padding: 20rpx 24rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 26rpx;
		color: #666;
	}

	.stats-tags {
		display: flex;
		gap: 16rpx;
	}

	.tag {
		padding: 6rpx 20rpx;
		border-radius: 20rpx;
		background: #f5f5f5;
		font-size: 22rpx;
		color: #999;
	}

	.tag.active {
		background: #FF6B35;
		color: white;
	}

	.search-bar {
		display: flex;
		align-items: center;
		background: white;
		padding: 16rpx 24rpx;
		margin-top: 2rpx;
		gap: 16rpx;
	}

	.search-input {
		flex: 1;
		background: #f5f5f5;
		border-radius: 30rpx;
		padding: 16rpx 24rpx;
		font-size: 26rpx;
	}

	.search-btn {
		color: #FF6B35;
		font-size: 26rpx;
	}

	.product-grid {
		padding: 20rpx;
		display: flex;
		flex-direction: column;
		gap: 20rpx;
	}

	.product-card {
		background: white;
		border-radius: 16rpx;
		padding: 20rpx;
		display: flex;
		gap: 20rpx;
		position: relative;
		/* 点击整卡跳转 */
		cursor: pointer;
	}

	.product-card:active {
		opacity: 0.85;
		transform: scale(0.99);
	}

	.product-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		flex-shrink: 0;
		background: #f5f5f5;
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
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.product-price {
		font-size: 30rpx;
		font-weight: bold;
		color: #FF6B35;
	}

	.product-meta {
		display: flex;
		gap: 20rpx;
		font-size: 22rpx;
		color: #999;
	}

	.product-status {
		margin-top: 2rpx;
	}

	.status-tag {
		font-size: 20rpx;
		padding: 4rpx 16rpx;
		border-radius: 12rpx;
	}

	.status-tag.online {
		background: #E6F7E6;
		color: #52C41A;
	}

	.status-tag.offline {
		background: #F5F5F5;
		color: #999;
	}

	/* 操作按钮 - 阻止事件冒泡 */
	.product-actions {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
		justify-content: center;
		flex-shrink: 0;
		padding-left: 12rpx;
		border-left: 1rpx solid #f0f0f0;
	}

	.action-btn {
		font-size: 24rpx;
		text-align: center;
		padding: 8rpx 20rpx;
		border-radius: 20rpx;
		min-width: 64rpx;
	}

	.action-btn.edit {
		color: #409EFF;
		background: #ECF5FF;
	}

	.action-btn.online {
		color: #52C41A;
		background: #F0FFF4;
	}

	.action-btn.offline {
		color: #FAAD14;
		background: #FFF9E6;
	}

	.action-btn.delete {
		color: #FF4D4F;
		background: #FFF0F0;
	}

	.action-btn:active {
		opacity: 0.7;
		transform: scale(0.95);
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 120rpx 40rpx;
	}

	.empty-icon {
		font-size: 120rpx;
		margin-bottom: 30rpx;
	}

	.empty-title {
		font-size: 32rpx;
		color: #333;
	}

	.empty-desc {
		font-size: 26rpx;
		color: #999;
		margin-top: 12rpx;
	}

	.bottom-btn {
		position: fixed;
		bottom: 30rpx;
		left: 30rpx;
		right: 30rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		text-align: center;
		padding: 28rpx;
		border-radius: 60rpx;
		font-size: 32rpx;
		font-weight: bold;
		box-shadow: 0 8rpx 20rpx rgba(255, 107, 53, 0.3);
	}

	.load-more,
	.no-more {
		text-align: center;
		padding: 30rpx;
		font-size: 24rpx;
		color: #999;
	}
</style>