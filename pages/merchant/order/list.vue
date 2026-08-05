<template>
	<view class="order-list">
		<!-- 标签页 -->
		<view class="tabs">
			<view v-for="tab in tabs" :key="tab.value" :class="['tab-item', currentTab === tab.value ? 'active' : '']"
				@click="switchTab(tab.value)">
				{{ tab.name }}
			</view>
		</view>

		<!--搜索栏 -->
		<view class="search-bar">
			<view class="search-input-wrapper">
				<text class="search-icon">🔍</text>
				<input 
					class="search-input" 
					v-model="searchKeyword" 
					placeholder="输入订单号后6位搜索" 
					@confirm="handleSearch"
					@input="handleSearchInput"
					maxlength="20"
				/>
				<text v-if="searchKeyword" class="clear-icon" @click="clearSearch">✕</text>
			</view>
			<view class="search-btn" @click="handleSearch">搜索</view>
		</view>

		<!-- 订单列表 -->
		<scroll-view class="order-scroll" scroll-y @scrolltolower="loadMore" refresher-enabled
			@refresherrefresh="onRefresh" :style="{ height: 'calc(100vh - 220rpx)' }">
			<view class="order-item" v-for="order in list" :key="order.order?.id || order.id">
				<!-- 订单头部 -->
				<view class="order-header">
					<text class="order-no">{{ order.order?.orderNo || order.orderNo || '未知订单' }}</text>
					<view class="order-status-tag">
						<text class="order-status"
							:style="{ color: getStatusColor(order.order?.orderStatus || order.orderStatus) }">
							{{ getStatusText(order.order?.orderStatus || order.orderStatus) }}
						</text>
					</view>
				</view>

				<!-- 商品列表 -->
				<view class="order-goods" v-for="item in order.merchantItems" :key="item.id">
					<image :src="getImageUrl(item.productImg)" class="goods-img" mode="aspectFill" />
					<view class="goods-info">
						<view class="goods-name-wrapper">
							<text class="goods-name">{{ item.productName || '未知商品' }}</text>
							<!-- 每个商品显示评价状态 -->
							<text v-if="(order.order?.orderStatus || order.orderStatus) === 3"
								class="item-comment-status" :class="item.commented ? 'commented' : 'uncommented'">
								{{ item.commented ? '已评价' : '待评价' }}
							</text>
						</view>
						<text class="goods-sku">{{ item.skuName || '-' }}</text>
						<view class="goods-bottom">
							<text class="goods-price">¥{{ item.price || 0 }}</text>
							<text class="goods-num">x{{ item.num || 1 }}</text>
						</view>
					</view>
				</view>

				<!-- 订单底部 -->
				<view class="order-footer">
					<text class="total">商家合计：¥{{ order.merchantTotal || 0 }}</text>
					<text class="total-all">订单总价：¥{{ order.order?.payPrice || order.payPrice || 0 }}</text>
				</view>

				<!-- 操作按钮 -->
				<view class="order-actions">
					<view v-if="(order.order?.orderStatus || order.orderStatus) === 1" 
						  class="action-btn send" @click="handleSend(order)">
						发货
					</view>
					<view class="action-btn detail" @click="goToDetail(order.order?.id || order.id)">
						查看详情
					</view>
				</view>
			</view>

			<!-- 空状态 -->
			<view class="empty" v-if="!loading && list.length === 0">
				<text class="empty-icon">📋</text>
				<text class="empty-title">{{ searchKeyword ? '未找到匹配订单' : '暂无订单' }}</text>
				<text class="empty-desc" v-if="searchKeyword">请检查订单号后6位是否正确</text>
			</view>
			<view class="load-more" v-if="loading">加载中...</view>
			<view class="no-more" v-if="noMore && list.length > 0">没有更多了</view>
		</scroll-view>

		<!-- 发货弹窗 -->
		<LogisticsSendPopup
			v-model:visible="showSendPopup"
			:order-id="currentOrder?.id || currentOrder?.order?.id"
			:order-info="{ orderNo: currentOrder?.orderNo || currentOrder?.order?.orderNo }"
			@success="onSendSuccess"
		/>
	</view>
</template>

<script setup>
	import { ref } from 'vue'
	import { onShow, onUnload, onLoad } from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getImageUrl } from '@/utils/image'
	import LogisticsSendPopup from '@/components/LogisticsSendPopup.vue'

	// 标签页配置
	const tabs = [{
			name: '全部',
			value: null
		},
		{
			name: '待发货',
			value: 1
		},
		{
			name: '配送中',
			value: 2
		},
		{
			name: '已完成',
			value: 3
		}
	]

	// 后端 status → tab value 映射
	const statusToTabValue = {
		1: 1,
		2: 2,
		3: 3
	}

	const currentTab = ref(null)
	const list = ref([])
	const pageNum = ref(1)
	const pageSize = ref(10)
	const loading = ref(false)
	const noMore = ref(false)
	
	//搜索关键词
	const searchKeyword = ref('')
	let searchTimer = null

	const showSendPopup = ref(false)
	const currentOrder = ref(null)
	
	const getStatusText = (status) => {
		const map = {
			0: '待支付',
			1: '待发货',
			2: '配送中',
			3: '已完成',
			4: '已取消'
		}
		return map[status] || '未知'
	}

	const getStatusColor = (status) => {
		const map = {
			0: '#FAAD14',
			1: '#1890FF',
			2: '#52C41A',
			3: '#999',
			4: '#FF4D4F'
		}
		return map[status] || '#999'
	}

	const loadData = async (reset = false) => {
		if (loading.value) return
		if (!reset && noMore.value) return

		loading.value = true
		try {
			const params = {
				pageNum: pageNum.value,
				pageSize: pageSize.value
			}
			
			//确保 status 正确传递（null 或 undefined 时不传）
			if (currentTab.value !== null && currentTab.value !== undefined) {
				params.status = currentTab.value
			}
			
			// 添加搜索关键词（订单号后6位）
			if (searchKeyword.value && searchKeyword.value.trim()) {
				params.orderNo = searchKeyword.value.trim()
			}
			
			// console.log('📤 请求参数:', params)  // 调试日志
			
			const res = await request({
				url: '/merchant/order/list',
				params
			})

			const records = res.data.records || []
			const newList = records.map(item => {
				return {
					...item,
					order: item.order || {},
					merchantItems: (item.merchantItems || []).map(item => ({
						...item,
						commented: item.commented || false
					}))
				}
			})

			if (reset) {
				list.value = newList
			} else {
				list.value = [...list.value, ...newList]
			}
			noMore.value = newList.length < pageSize.value
			if (newList.length > 0) pageNum.value++
		} catch (error) {
			console.error('加载订单失败', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		} finally {
			loading.value = false
		}
	}

	const switchTab = (value) => {
		currentTab.value = value
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	}

	const loadMore = () => {
		if (!noMore.value && !loading.value) loadData()
	}

	const onRefresh = () => {
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	}
	
	//搜索处理
	const handleSearch = () => {
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	}
	
	//输入搜索（防抖）
	const handleSearchInput = () => {
		clearTimeout(searchTimer)
		searchTimer = setTimeout(() => {
			if (searchKeyword.value.trim() || searchKeyword.value === '') {
				pageNum.value = 1
				noMore.value = false
				loadData(true)
			}
		}, 500)
	}
	
	//清除搜索
	const clearSearch = () => {
		searchKeyword.value = ''
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	}

	// 发货相关
	const handleSend = (order) => {
	    currentOrder.value = order
	    showSendPopup.value = true
	}
	
	// 发货成功回调
	const onSendSuccess = () => {
	    pageNum.value = 1
	    noMore.value = false
	    loadData(true)
	}

	// 跳转相关
	const goToDetail = (id) => {
		if (!id) {
			uni.showToast({
				title: '订单信息错误',
				icon: 'none'
			})
			return
		}
		uni.navigateTo({
			url: `/pages/merchant/order/detail?id=${id}`
		})
	}

	// 评价成功回调
	const handleCommentSuccess = (data) => {
		setTimeout(() => {
			loadData(true)
		}, 500)
	}

	// ✅ 页面加载 - 修复：确保加载时使用当前标签
	onLoad((options) => {
		if (options && options.status) {
			const status = parseInt(options.status)
			if (status && statusToTabValue[status] !== undefined) {
				currentTab.value = statusToTabValue[status]
			} else {
				currentTab.value = null
			}
		} else {
			currentTab.value = null
		}
		
		pageNum.value = 1
		noMore.value = false
		loadData(true)
	})

	// ✅ 页面显示 - 刷新数据
	onShow(() => {
		pageNum.value = 1
		noMore.value = false
		loadData(true)
		uni.$on('commentSuccess', handleCommentSuccess)
	})

	onUnload(() => {
		uni.$off('commentSuccess', handleCommentSuccess)
		clearTimeout(searchTimer)
	})
</script>

<style scoped>
	.order-list {
		min-height: 100vh;
		background: #f5f5f5;
	}

	/* 标签页 */
	.tabs {
		display: flex;
		background: white;
		padding: 16rpx 0;
		position: sticky;
		top: 0;
		z-index: 10;
		flex-wrap: nowrap;
	}

	.tab-item {
		flex: 1;
		text-align: center;
		font-size: 26rpx;
		color: #666;
		padding: 12rpx 0;
		min-width: 0;
	}

	.tab-item.active {
		color: #FF6B35;
		font-weight: 600;
		border-bottom: 4rpx solid #FF6B35;
	}

	/*搜索栏 */
	.search-bar {
		display: flex;
		align-items: center;
		background: white;
		padding: 16rpx 24rpx;
		gap: 16rpx;
		border-bottom: 2rpx solid #f0f0f0;
	}

	.search-input-wrapper {
		flex: 1;
		display: flex;
		align-items: center;
		background: #f5f6fa;
		border-radius: 30rpx;
		padding: 0 20rpx;
		height: 72rpx;
		transition: all 0.3s;
	}

	.search-input-wrapper:focus-within {
		background: #ffffff;
		border: 2rpx solid #FF6B35;
	}

	.search-icon {
		font-size: 28rpx;
		color: #999;
		margin-right: 12rpx;
	}

	.search-input {
		flex: 1;
		font-size: 26rpx;
		height: 72rpx;
		color: #333;
	}

	.search-input::placeholder {
		color: #b0b0b0;
	}

	.clear-icon {
		font-size: 28rpx;
		color: #999;
		padding: 8rpx;
		width: 40rpx;
		text-align: center;
	}

	.clear-icon:active {
		color: #666;
	}

	.search-btn {
		flex-shrink: 0;
		padding: 0 28rpx;
		height: 72rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		border-radius: 30rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		color: white;
		font-size: 26rpx;
		font-weight: 500;
		box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.25);
	}

	.search-btn:active {
		opacity: 0.85;
		transform: scale(0.96);
	}

	/* 订单列表 */
	.order-scroll {
		padding: 20rpx;
		box-sizing: border-box;
	}

	.order-item {
		background: white;
		border-radius: 16rpx;
		margin-bottom: 20rpx;
		overflow: hidden;
		width: 100%;
	}

	.order-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20rpx 24rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.order-no {
		font-size: 26rpx;
		color: #666;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.order-status-tag {
		display: flex;
		align-items: center;
		gap: 12rpx;
		flex-shrink: 0;
		margin-left: 12rpx;
	}

	.order-status {
		font-size: 26rpx;
		font-weight: 500;
	}

	/* 单个商品评价状态 */
	.item-comment-status {
		font-size: 20rpx;
		padding: 2rpx 12rpx;
		border-radius: 20rpx;
		font-weight: 500;
		flex-shrink: 0;
	}

	.item-comment-status.commented {
		background: #E6F7E6;
		color: #52C41A;
	}

	.item-comment-status.uncommented {
		background: #FFF7E6;
		color: #FAAD14;
	}

	.order-goods {
		display: flex;
		gap: 16rpx;
		padding: 16rpx 24rpx;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.goods-img {
		width: 120rpx;
		height: 120rpx;
		border-radius: 8rpx;
		flex-shrink: 0;
		background: #f5f5f5;
	}

	.goods-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
		min-width: 0;
	}

	.goods-name-wrapper {
		display: flex;
		align-items: center;
		gap: 12rpx;
		flex-wrap: wrap;
	}

	.goods-name {
		font-size: 26rpx;
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.goods-sku {
		font-size: 22rpx;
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
		font-size: 28rpx;
		font-weight: bold;
	}

	.goods-num {
		font-size: 24rpx;
		color: #666;
	}

	.order-footer {
		display: flex;
		justify-content: space-between;
		padding: 16rpx 24rpx;
		border-bottom: 1rpx solid #f0f0f0;
		font-size: 24rpx;
		color: #666;
		flex-wrap: wrap;
		gap: 8rpx;
	}

	.total {
		color: #FF6B35;
		font-weight: 500;
	}

	.total-all {
		color: #333;
	}

	/* 操作按钮 */
	.order-actions {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 16rpx;
		padding: 14rpx 24rpx 18rpx;
	}

	.action-btn {
		padding: 12rpx 28rpx;
		border-radius: 30rpx;
		font-size: 24rpx;
		font-weight: 500;
		text-align: center;
		transition: all 0.2s;
	}

	.action-btn:active {
		transform: scale(0.94);
		opacity: 0.85;
	}

	.action-btn.send {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		box-shadow: 0 4rpx 16rpx rgba(255, 107, 53, 0.3);
	}

	.action-btn.send:active {
		box-shadow: 0 2rpx 8rpx rgba(255, 107, 53, 0.2);
	}

	.action-btn.detail {
		background: #f0f2f5;
		color: #666;
		border: 1rpx solid #e0e0e0;
	}

	.action-btn.detail:active {
		background: #e8e8e8;
	}

	/* 空状态 */
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 120rpx 40rpx;
	}

	.empty-icon {
		font-size: 100rpx;
	}

	.empty-title {
		font-size: 28rpx;
		color: #999;
		margin-top: 20rpx;
	}

	.empty-desc {
		font-size: 24rpx;
		color: #bbb;
		margin-top: 8rpx;
	}

	/* 弹窗 */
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
		z-index: 100;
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

	.load-more,
	.no-more {
		text-align: center;
		padding: 30rpx;
		font-size: 24rpx;
		color: #999;
	}
</style>