<template>
	<view class="merchant-home">
		<!--  头部  -->
		<view class="header">
			<view class="shop-info">
				<image :src="shopAvatar || '/static/default-shop.png'" class="shop-avatar" mode="aspectFill" @error="handleAvatarError" />
				<view class="shop-detail">
					<text class="shop-name">{{ shopName || '我的店铺' }}</text>
					<view class="status-tag" :class="shopStatus === 1 ? 'online' : shopStatus === 2 ? 'offline' : 'inactive'">
						<view class="status-dot" :class="shopStatus === 1 ? 'online' : shopStatus === 2 ? 'offline' : 'inactive'"></view>
						<text class="status-text">{{ getShopStatusText(shopStatus) }}</text>
					</view>
				</view>
			</view>
			<view class="header-right">
				<!--设置按钮 - 右上角 -->
				<view class="settings-btn" @click="goToShopSettings">
					<text class="settings-icon">⚙️</text>
				</view>
				<text class="date">{{ todayDate }}</text>
			</view>
		</view>

		<!--  快捷操作（一行4个）  -->
		<view class="quick-actions">
			<view class="action-item" @click="goToAddProduct">
				<view class="action-icon add">
					<text class="icon-text">➕</text>
				</view>
				<text class="action-name">发布商品</text>
			</view>
			<view class="action-item" @click="goToOrderList(1)">
				<view class="action-icon send">
					<text class="icon-text">📦</text>
					<view class="badge badge-red" v-if="waitSendOrders > 0">{{ waitSendOrders > 99 ? '99+' : waitSendOrders }}</view>
				</view>
				<text class="action-name">待发货</text>
			</view>
			<view class="action-item" @click="goToOrderList">
				<view class="action-icon all">
					<text class="icon-text">📋</text>
				</view>
				<text class="action-name">所有订单</text>
			</view>
			<view class="action-item" @click="goToProductList">
				<view class="action-icon product">
					<text class="icon-text">🛍️</text>
				</view>
				<text class="action-name">商品管理</text>
			</view>
		</view>

		<!--  待办卡片  -->
		<view class="todo-card" v-if="pendingOrders > 0" @click="goToOrderList(1)">
			<view class="todo-content">
				<view class="todo-icon-wrap">
					<text class="todo-icon">📌</text>
				</view>
				<view class="todo-text-wrap">
					<text class="todo-title">待处理订单</text>
					<text class="todo-desc">您有 <text class="todo-highlight">{{ pendingOrders }}</text> 个订单待发货</text>
				</view>
				<view class="todo-btn">
					<text>去处理</text>
					<text class="todo-arrow">›</text>
				</view>
			</view>
		</view>

		<!--  最新订单  -->
		<view class="order-section" v-if="recentOrders.length > 0">
			<view class="section-header">
				<text class="section-title">📋 最新订单</text>
				<text class="section-more" @click="goToOrderList">查看全部 ›</text>
			</view>
			<view class="order-card" v-for="order in recentOrders" :key="order.id" @click="goToOrderDetail(order.id)">
				<view class="order-top">
					<text class="order-no">{{ order.orderNo || '未知订单' }}</text>
					<text class="order-amount">¥{{ order.payPrice || 0 }}</text>
				</view>
				<view class="order-bottom">
					<text class="order-status" :style="{ color: getStatusColor(order.orderStatus) }">
						{{ getStatusText(order.orderStatus) }}
					</text>
					<text class="order-time">{{ formatTime(order.createTime) }}</text>
				</view>
			</view>
		</view>

		<!--  空状态  -->
		<view class="empty-state" v-else>
			<text class="empty-icon">📭</text>
			<text class="empty-title">暂无订单</text>
			<text class="empty-desc">发布商品后，订单会在这里显示</text>
		</view>
	</view>
	
	<!-- 店铺信息编辑弹窗 -->
	<view class="edit-mask" v-if="showEditPopup" @click="closeEditPopup">
		<view class="edit-popup" @click.stop>
			<view class="popup-header">
				<text class="popup-title">⚙️ 店铺设置</text>
				<text class="popup-close" @click="closeEditPopup">✕</text>
			</view>
			<view class="edit-body">
				<!--修改次数提示 -->
				<view class="edit-limit-tip" v-if="editLimitInfo.remaining > 0">
					<text class="tip-text">📌 本年度还可修改 <text class="tip-highlight">{{ editLimitInfo.remaining }}</text> 次</text>
				</view>
				<view class="edit-limit-tip limit-warning" v-else>
					<text class="tip-text">⚠️ 本年度修改次数已用完，请等待明年</text>
				</view>
				
				<view class="avatar-section" @click="chooseShopAvatar">
					<image :src="editForm.shopAvatar || '/static/default-shop.png'" class="edit-avatar" mode="aspectFill" />
					<view class="avatar-edit-tip">点击更换头像</view>
				</view>
				<view class="edit-field">
					<text class="field-label">店铺名称</text>
					<input v-model="editForm.shopName" placeholder="请输入店铺名称" class="field-input" maxlength="20" />
				</view>
				<!--修改记录 -->
				<view class="edit-history" v-if="editLimitInfo.records && editLimitInfo.records.length > 0">
					<text class="history-label">📋 修改记录</text>
					<view class="history-item" v-for="(record, idx) in editLimitInfo.records" :key="idx">
						<text class="history-time">{{ record.time }}</text>
						<text class="history-content">修改店铺信息</text>
					</view>
				</view>
			</view>
			<view class="popup-actions">
				<view class="cancel-btn" @click="closeEditPopup">取消</view>
				<view class="confirm-btn" :class="{ disabled: editLimitInfo.remaining <= 0 }" @click="confirmEditShop">
					{{ editLimitInfo.remaining > 0 ? '保存' : '已达上限' }}
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import { ref } from 'vue'
	import { onShow } from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import { getImageUrl } from '@/utils/image'

	//本地存储 Key
	const SHOP_EDIT_LIMIT_KEY = 'shop_edit_limit_info'

	const shopName = ref('')
	const shopAvatar = ref('')
	const shopStatus = ref(0)
	const waitSendOrders = ref(0)
	const pendingOrders = ref(0)
	const recentOrders = ref([])
	const todayDate = ref('')
	
	// 编辑弹窗
	const showEditPopup = ref(false)
	const editForm = ref({
		shopName: '',
		shopAvatar: ''
	})
	
	//修改限制信息
	const editLimitInfo = ref({
		remaining: 2,        // 剩余修改次数
		lastEditTime: null,  // 上次修改时间
		year: '',           // 当前年份
		records: []         // 修改记录
	})

	const getTodayDate = () => {
		const now = new Date()
		const year = now.getFullYear()
		const month = String(now.getMonth() + 1).padStart(2, '0')
		const day = String(now.getDate()).padStart(2, '0')
		const weekdays = ['日', '一', '二', '三', '四', '五', '六']
		todayDate.value = `${year}年${month}月${day}日 星期${weekdays[now.getDay()]}`
	}

	const formatTime = (dateTime) => {
		if (!dateTime) return '-'
		const date = new Date(dateTime)
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		const hours = String(date.getHours()).padStart(2, '0')
		const minutes = String(date.getMinutes()).padStart(2, '0')
		return `${month}-${day} ${hours}:${minutes}`
	}

	const getStatusText = (status) => {
		const map = { 0: '待支付', 1: '待发货', 2: '待收货', 3: '已完成', 4: '已取消' }
		return map[status] || '未知'
	}

	const getStatusColor = (status) => {
		const map = { 0: '#FAAD14', 1: '#1890FF', 2: '#52C41A', 3: '#999', 4: '#FF4D4F' }
		return map[status] || '#999'
	}
	
	const getShopStatusText = (status) => {
		const map = {
			0: '未开通',
			1: '营业中',
			2: '已关闭'
		}
		return map[status] || '未知'
	}
	
	const handleAvatarError = () => {
		shopAvatar.value = '/static/default-shop.png'
	}
	
	//加载修改限制信息
	const loadEditLimitInfo = () => {
		try {
			const saved = uni.getStorageSync(SHOP_EDIT_LIMIT_KEY)
			if (saved) {
				const data = typeof saved === 'string' ? JSON.parse(saved) : saved
				const currentYear = new Date().getFullYear()
				
				// 跨年重置
				if (data.year !== currentYear) {
					editLimitInfo.value = {
						remaining: 2,
						lastEditTime: null,
						year: currentYear,
						records: []
					}
					saveEditLimitInfo()
				} else {
					editLimitInfo.value = data
				}
			} else {
				const currentYear = new Date().getFullYear()
				editLimitInfo.value = {
					remaining: 2,
					lastEditTime: null,
					year: currentYear,
					records: []
				}
				saveEditLimitInfo()
			}
		} catch (e) {
			console.error('加载修改限制信息失败', e)
		}
	}
	
	//保存修改限制信息
	const saveEditLimitInfo = () => {
		try {
			uni.setStorageSync(SHOP_EDIT_LIMIT_KEY, JSON.stringify(editLimitInfo.value))
		} catch (e) {
			console.error('保存修改限制信息失败', e)
		}
	}
	
	//记录修改
	const recordEdit = () => {
		const now = new Date()
		const timeStr = 
			now.getFullYear() + '/' + 
			String(now.getMonth() + 1).padStart(2, '0') + '/' + 
			String(now.getDate()).padStart(2, '0') + ' ' +
			String(now.getHours()).padStart(2, '0') + ':' +
			String(now.getMinutes()).padStart(2, '0')
		
		editLimitInfo.value.remaining -= 1
		editLimitInfo.value.lastEditTime = timeStr
		editLimitInfo.value.records.unshift({
			time: timeStr,
			type: '店铺信息修改'
		})
		// 只保留最近10条记录
		if (editLimitInfo.value.records.length > 10) {
			editLimitInfo.value.records = editLimitInfo.value.records.slice(0, 10)
		}
		saveEditLimitInfo()
	}

	const loadMerchantInfo = async () => {
		try {
			const res = await request({ url: '/merchant/info' })
			if (res.data) {
				shopName.value = res.data.shopName || '我的店铺'
				shopAvatar.value = res.data.shopAvatar || '/static/default-shop.png'
				shopStatus.value = res.data.shopStatus !== undefined ? res.data.shopStatus : 0
			}
		} catch (error) {
			console.error('加载商家信息失败', error)
		}
	}

	const loadStatistics = async () => {
		try {
			const res = await request({ url: '/merchant/dashboard' })
			const data = res.data || {}
			waitSendOrders.value = data.waitSend || 0
			pendingOrders.value = data.waitSend || 0
		} catch (error) {
			console.error('加载统计数据失败', error)
		}
	}

	const loadRecentOrders = async () => {
		try {
			const res = await request({
				url: '/merchant/order/list',
				params: { pageNum: 1, pageSize: 5 }
			})
			const records = res.data.records || []
			recentOrders.value = records.map(item => {
				if (item.order) {
					return {
						id: item.order.id,
						orderNo: item.order.orderNo,
						payPrice: item.order.payPrice,
						orderStatus: item.order.orderStatus,
						createTime: item.order.createTime
					}
				}
				return item
			})
		} catch (error) {
			console.error('加载最近订单失败', error)
		}
	}
	
	//打开店铺编辑弹窗
	const goToShopSettings = () => {
		// 刷新限制信息
		loadEditLimitInfo()
		editForm.value = {
			shopName: shopName.value,
			shopAvatar: shopAvatar.value
		}
		showEditPopup.value = true
	}
	
	//选择店铺头像
	const chooseShopAvatar = () => {
		if (editLimitInfo.value.remaining <= 0) {
			uni.showToast({ title: '本年度修改次数已用完', icon: 'none' })
			return
		}
		uni.chooseImage({
			count: 1,
			sizeType: ['compressed'],
			sourceType: ['album', 'camera'],
			success: async (res) => {
				try {
					uni.showLoading({ title: '上传中...' })
					const token = uni.getStorageSync('token')
					const uploadRes = await new Promise((resolve, reject) => {
						uni.uploadFile({
							url: 'http://localhost:8080/api/upload/image',
							filePath: res.tempFilePaths[0],
							name: 'file',
							header: { 'Authorization': token || '' },
							success: (r) => {
								try {
									const data = JSON.parse(r.data)
									if (data.code === 200) {
										let url = data.data
										if (typeof url === 'object') url = url.url || url.compressed || ''
										resolve(url)
									} else {
										reject(data.msg)
									}
								} catch (e) {
									reject(e)
								}
							},
							fail: reject
						})
					})
					uni.hideLoading()
					editForm.value.shopAvatar = uploadRes
				} catch (error) {
					uni.hideLoading()
					uni.showToast({ title: '上传失败', icon: 'none' })
				}
			}
		})
	}
	
	//确认保存店铺信息
	const confirmEditShop = async () => {
		if (editLimitInfo.value.remaining <= 0) {
			uni.showToast({ title: '本年度修改次数已用完', icon: 'none' })
			return
		}
		
		if (!editForm.value.shopName.trim()) {
			uni.showToast({ title: '请输入店铺名称', icon: 'none' })
			return
		}
		
		try {
			uni.showLoading({ title: '保存中...', mask: true })
			await request({
				url: '/merchant/info',
				method: 'PUT',
				data: {
					shopName: editForm.value.shopName.trim(),
					shopAvatar: editForm.value.shopAvatar
				}
			})
			uni.hideLoading()
			uni.showToast({ title: '保存成功', icon: 'success' })
			
			//记录修改
			recordEdit()
			
			closeEditPopup()
			// 重新加载数据
			loadMerchantInfo()
		} catch (error) {
			uni.hideLoading()
			uni.showToast({ title: error.msg || '保存失败', icon: 'none' })
		}
	}
	
	const closeEditPopup = () => {
		showEditPopup.value = false
	}

	const goToProductList = () => {
		uni.navigateTo({ url: '/pages/merchant/product/list' })
	}

	const goToAddProduct = () => {
		uni.navigateTo({ url: '/pages/merchant/product/add' })
	}

	const goToOrderList = (status) => {
		let url = '/pages/merchant/order/list'
		if (status !== undefined) url += `?status=${status}`
		uni.navigateTo({ url })
	}

	const goToOrderDetail = (orderId) => {
		if (!orderId) {
			uni.showToast({ title: '订单信息错误', icon: 'none' })
			return
		}
		uni.navigateTo({ url: `/pages/merchant/order/detail?id=${orderId}` })
	}

	onShow(() => {
		getTodayDate()
		loadMerchantInfo()
		loadStatistics()
		loadRecentOrders()
		loadEditLimitInfo()
	})
</script>

<style scoped>
	.merchant-home {
		min-height: 100vh;
		background: #f5f6fa;
		padding-bottom: 40rpx;
	}

	/*  头部  */
	.header {
		background: linear-gradient(135deg, #FF8C42, #FF6B35);
		padding: 44rpx 32rpx 56rpx;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
	}

	.shop-info {
		display: flex;
		align-items: center;
		gap: 20rpx;
		flex: 1;
	}

	.shop-avatar {
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		border: 4rpx solid rgba(255, 255, 255, 0.5);
		background: rgba(255, 255, 255, 0.2);
		flex-shrink: 0;
	}

	.shop-detail {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
		flex: 1;
	}

	.shop-name {
		font-size: 34rpx;
		font-weight: 700;
		color: #fff;
		letter-spacing: 1rpx;
	}

	.status-tag {
		display: inline-flex;
		align-items: center;
		gap: 8rpx;
		padding: 4rpx 16rpx 4rpx 12rpx;
		border-radius: 30rpx;
		font-size: 20rpx;
		font-weight: 500;
		width: fit-content;
		backdrop-filter: blur(10px);
	}

	.status-tag.online {
		background: rgba(82, 196, 26, 0.3);
		border: 2rpx solid rgba(82, 196, 26, 0.5);
	}
	.status-tag.offline {
		background: rgba(153, 153, 153, 0.25);
		border: 2rpx solid rgba(153, 153, 153, 0.3);
	}
	.status-tag.inactive {
		background: rgba(250, 173, 20, 0.25);
		border: 2rpx solid rgba(250, 173, 20, 0.3);
	}

	.status-dot {
		width: 14rpx;
		height: 14rpx;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.status-dot.online {
		background: #52C41A;
		box-shadow: 0 0 16rpx rgba(82, 196, 26, 0.6);
		animation: pulse-dot 1.5s ease-in-out infinite;
	}
	.status-dot.offline {
		background: #999;
	}
	.status-dot.inactive {
		background: #FAAD14;
	}

	@keyframes pulse-dot {
		0%, 100% { opacity: 1; transform: scale(1); }
		50% { opacity: 0.5; transform: scale(0.8); }
	}

	.status-text {
		color: #fff;
		font-size: 20rpx;
		font-weight: 500;
	}

	/*右上角设置按钮 */
	.header-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8rpx;
		flex-shrink: 0;
		margin-left: 16rpx;
	}

	.settings-btn {
		width: 56rpx;
		height: 56rpx;
		background: rgba(255, 255, 255, 0.2);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		backdrop-filter: blur(10px);
		border: 2rpx solid rgba(255, 255, 255, 0.3);
		transition: all 0.2s;
	}

	.settings-btn:active {
		transform: scale(0.92);
		background: rgba(255, 255, 255, 0.35);
	}

	.settings-icon {
		font-size: 28rpx;
		color: #fff;
	}

	.header-right .date {
		font-size: 20rpx;
		color: rgba(255, 255, 255, 0.8);
		letter-spacing: 1rpx;
		text-align: right;
	}

	/*  快捷操作  */
	.quick-actions {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		background: #fff;
		margin: -32rpx 24rpx 12rpx;
		border-radius: 20rpx;
		padding: 20rpx 0 12rpx;
		box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
		position: relative;
		z-index: 10;
	}

	.action-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
		padding: 4rpx 0;
		position: relative;
	}

	.action-icon {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		position: relative;
		transition: transform 0.2s;
	}

	.action-icon:active {
		transform: scale(0.92);
	}

	.icon-text {
		font-size: 32rpx;
	}

	.action-icon.add { background: #FFF3E8; }
	.action-icon.send { background: #E6F7FF; }
	.action-icon.all { background: #F6FFED; }
	.action-icon.product { background: #F9F0FF; }

	.action-name {
		font-size: 22rpx;
		color: #666;
		font-weight: 500;
		letter-spacing: 0.5rpx;
	}

	.badge-red {
		position: absolute;
		top: -4rpx;
		right: -4rpx;
		min-width: 32rpx;
		height: 32rpx;
		background: #FF4D4F;
		color: #fff;
		font-size: 18rpx;
		font-weight: 700;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0 6rpx;
		box-shadow: 0 2rpx 8rpx rgba(255, 77, 79, 0.4);
	}

	/*  待办卡片  */
	.todo-card {
		margin: 8rpx 24rpx 16rpx;
		background: linear-gradient(135deg, #FFF9F0, #FFF3E8);
		border-radius: 16rpx;
		border-left: 6rpx solid #FAAD14;
		padding: 16rpx 20rpx;
		box-shadow: 0 2rpx 12rpx rgba(250, 173, 20, 0.12);
	}

	.todo-content {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.todo-icon-wrap {
		width: 48rpx;
		height: 48rpx;
		background: rgba(250, 173, 20, 0.15);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.todo-icon {
		font-size: 26rpx;
	}

	.todo-text-wrap {
		flex: 1;
		min-width: 0;
	}

	.todo-title {
		font-size: 24rpx;
		font-weight: 600;
		color: #333;
		display: block;
	}

	.todo-desc {
		font-size: 22rpx;
		color: #888;
		display: block;
		margin-top: 2rpx;
	}

	.todo-highlight {
		color: #FF6B35;
		font-weight: 700;
		font-size: 26rpx;
	}

	.todo-btn {
		display: flex;
		align-items: center;
		gap: 4rpx;
		background: #FF6B35;
		color: #fff;
		padding: 10rpx 20rpx;
		border-radius: 30rpx;
		font-size: 22rpx;
		font-weight: 500;
		flex-shrink: 0;
		box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.3);
	}

	.todo-btn:active {
		opacity: 0.8;
		transform: scale(0.96);
	}

	.todo-arrow {
		font-size: 28rpx;
		margin-left: 2rpx;
	}

	/*  最新订单  */
	.order-section {
		margin: 0 24rpx;
		background: #fff;
		border-radius: 20rpx;
		padding: 20rpx 24rpx 8rpx;
		box-shadow: 0 2rpx 16rpx rgba(0, 0, 0, 0.04);
	}

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16rpx;
		padding-bottom: 12rpx;
		border-bottom: 2rpx solid #f5f6fa;
	}

	.section-title {
		font-size: 28rpx;
		font-weight: 700;
		color: #333;
	}

	.section-more {
		font-size: 24rpx;
		color: #999;
		padding: 6rpx 12rpx;
		border-radius: 20rpx;
		background: #f5f6fa;
	}

	.section-more:active {
		background: #eee;
	}

	.order-card {
		padding: 16rpx 0;
		border-bottom: 2rpx solid #f5f6fa;
	}

	.order-card:last-child {
		border-bottom: none;
	}

	.order-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 8rpx;
	}

	.order-no {
		font-size: 26rpx;
		font-weight: 500;
		color: #333;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.order-amount {
		font-size: 30rpx;
		font-weight: 700;
		color: #FF6B35;
		flex-shrink: 0;
		margin-left: 16rpx;
	}

	.order-bottom {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.order-status {
		font-size: 22rpx;
		font-weight: 500;
		padding: 4rpx 16rpx;
		border-radius: 20rpx;
		background: #f5f6fa;
	}

	.order-time {
		font-size: 22rpx;
		color: #bbb;
	}

	/*  空状态  */
	.empty-state {
		margin: 40rpx 24rpx;
		background: #fff;
		border-radius: 20rpx;
		padding: 80rpx 40rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12rpx;
		box-shadow: 0 2rpx 16rpx rgba(0, 0, 0, 0.04);
	}

	.empty-icon {
		font-size: 80rpx;
	}

	.empty-title {
		font-size: 28rpx;
		font-weight: 600;
		color: #333;
	}

	.empty-desc {
		font-size: 24rpx;
		color: #bbb;
	}
	
	/*编辑弹窗样式 */
	.edit-mask {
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
	
	.edit-popup {
		background: white;
		border-radius: 24rpx;
		padding: 32rpx 36rpx 36rpx;
		width: 85%;
		max-width: 600rpx;
		max-height: 80vh;
		overflow-y: auto;
	}
	
	.popup-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20rpx;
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
	
	.edit-body {
		margin-bottom: 8rpx;
	}
	
	/*修改次数提示 */
	.edit-limit-tip {
		background: #F0F9FF;
		border-radius: 12rpx;
		padding: 16rpx 20rpx;
		margin-bottom: 20rpx;
		border-left: 4rpx solid #409EFF;
	}
	
	.edit-limit-tip.limit-warning {
		background: #FFF2F0;
		border-left-color: #FF4D4F;
	}
	
	.edit-limit-tip .tip-text {
		font-size: 26rpx;
		color: #666;
	}
	
	.edit-limit-tip .tip-highlight {
		color: #FF6B35;
		font-weight: 700;
		font-size: 30rpx;
	}
	
	.avatar-section {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 24rpx;
	}
	
	.edit-avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		border: 4rpx solid #FF6B35;
		background: #f0f0f0;
	}
	
	.avatar-edit-tip {
		font-size: 24rpx;
		color: #999;
	}
	
	.edit-field {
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
	
	/*修改记录 */
	.edit-history {
		margin-top: 16rpx;
		padding-top: 16rpx;
		border-top: 2rpx solid #f0f0f0;
		max-height: 160rpx;
		overflow-y: auto;
	}
	
	.history-label {
		font-size: 24rpx;
		color: #999;
		display: block;
		margin-bottom: 8rpx;
	}
	
	.history-item {
		display: flex;
		justify-content: space-between;
		padding: 6rpx 0;
		font-size: 22rpx;
		color: #666;
	}
	
	.history-time {
		color: #999;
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
	
	.confirm-btn.disabled {
		background: #ccc;
		box-shadow: none;
		pointer-events: none;
	}
</style>