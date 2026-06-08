<template>
	<view class="user">
		<!-- 用户信息区域 -->
		<view class="user-header">
			<view class="user-info" @click="showLoginSelect" v-if="!hasToken">
				<image src="/static/default-avatar.png" class="avatar" />
				<view class="info-text">
					<text class="nickname">点击登录/注册</text>
					<text class="tips">登录后享受更多优惠</text>
				</view>
			</view>
			<view class="user-info" v-else>
				<image :src="avatarUrl" class="avatar" />
				<view class="info-text">
					<text class="nickname">{{ nicknameText }}</text>
					<text class="tips">{{ phoneText }}</text>
				</view>
			</view>
			<view class="settings" @click="goToSettings">
				<text class="settings-icon">⚙️</text>
			</view>
		</view>

		<view class="order-status">
			<view class="status-item" @click="goToOrderList(0)">
				<text class="status-num">{{ waitPayCount }}</text>
				<text class="status-name">待付款</text>
			</view>
			<view class="status-item" @click="goToOrderList(1)">
				<text class="status-num">{{ waitSendCount }}</text>
				<text class="status-name">待发货</text>
			</view>
			<view class="status-item" @click="goToOrderList(2)">
				<text class="status-num">{{ waitReceiveCount }}</text>
				<text class="status-name">待收货</text>
			</view>
			<view class="status-item" @click="goToOrderList(3)">
				<text class="status-num">{{ completedCount }}</text>
				<text class="status-name">已完成</text>
			</view>
		</view>

		<view class="menu-list">
			<view class="menu-item" @click="goToAddress">
				<view class="menu-left">
					<text class="menu-icon">📍</text>
					<text>收货地址管理</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			<view class="menu-item" @click="goToCollect">
				<view class="menu-left">
					<text class="menu-icon">❤️</text>
					<text>我的收藏</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			<view class="menu-item" @click="goToOrderList(null)">
				<view class="menu-left">
					<text class="menu-icon">📦</text>
					<text>我的订单</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			<view class="menu-item" @click="goToComment">
				<view class="menu-left">
					<text class="menu-icon">⭐</text>
					<text>我的评价</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			<view class="menu-item" @click="goToBrowse">
				<view class="menu-left">
					<text class="menu-icon">👀</text>
					<text>浏览记录</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
		</view>

		<view class="menu-list">
			<view class="menu-item" @click="contactService">
				<view class="menu-left">
					<text class="menu-icon">💬</text>
					<text>联系客服</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			<view class="menu-item" @click="goToAbout">
				<view class="menu-left">
					<text class="menu-icon">ℹ️</text>
					<text>关于我们</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
		</view>

		<button class="logout-btn" v-if="hasToken" @click="handleLogout">退出登录</button>
	</view>
</template>

<script setup>
	import { ref, computed } from 'vue'
	import { onShow, onLoad, onUnload } from '@dcloudio/uni-app'
	import request from '@/utils/request'

	// 使用 ref 直接存储显示数据
	const hasToken = ref(false)
	const nicknameText = ref('用户')
	const phoneText = ref('绑定手机号后享受更多服务')
	const avatarUrl = ref('/static/default-avatar.png')
	const waitPayCount = ref(0)
	const waitSendCount = ref(0)
	const waitReceiveCount = ref(0)
	const completedCount = ref(0)

	// 更新所有显示数据
	const updateDisplayData = () => {
		const token = uni.getStorageSync('token')
		hasToken.value = !!token
		
		if (token) {
			const stored = uni.getStorageSync('userInfo')
			if (stored) {
				try {
					const info = typeof stored === 'string' ? JSON.parse(stored) : stored
					nicknameText.value = info.nickname || '用户'
					phoneText.value = info.phone || '绑定手机号后享受更多服务'
					avatarUrl.value = info.avatar || '/static/default-avatar.png'
				} catch (e) {}
			}
		} else {
			nicknameText.value = '用户'
			phoneText.value = '绑定手机号后享受更多服务'
			avatarUrl.value = '/static/default-avatar.png'
		}
	}

	const showLoginSelect = () => {
		if (hasToken.value) return

		uni.showActionSheet({
			itemList: ['微信登录', '手机号登录'],
			success: (res) => {
				if (res.tapIndex === 0) {
					uni.navigateTo({ url: '/pages/login/wechat' })
				} else if (res.tapIndex === 1) {
					uni.navigateTo({ url: '/pages/login/phone' })
				}
			},
			fail: (err) => {
				console.log('取消选择', err)
			}
		})
	}

	const loadUserInfo = async () => {
		const token = uni.getStorageSync('token')
		console.log('loadUserInfo - token存在:', !!token)
		if (!token) {
			updateDisplayData()
			return
		}
		try {
			const res = await request({ url: '/user/info' })
			console.log('用户信息:', res.data)
			// 保存到 storage
			uni.setStorageSync('userInfo', JSON.stringify(res.data))
			// 更新显示
			updateDisplayData()
		} catch (error) {
			console.error('获取用户信息失败', error)
			if (error.code === 401) {
				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')
				updateDisplayData()
			}
		}
	}

	const loadOrderCount = async () => {
		const token = uni.getStorageSync('token')
		if (!token) {
			waitPayCount.value = 0
			waitSendCount.value = 0
			waitReceiveCount.value = 0
			completedCount.value = 0
			return
		}
		try {
			const res = await request({ url: '/order/count' })
			console.log('订单统计:', res.data)
			waitPayCount.value = res.data.waitPay || 0
			waitSendCount.value = res.data.waitSend || 0
			waitReceiveCount.value = res.data.waitReceive || 0
			completedCount.value = res.data.completed || 0
		} catch (error) {
			console.error('获取订单统计失败', error)
		}
	}

	const refreshData = async () => {
		console.log('刷新个人中心数据')
		await loadUserInfo()
		await loadOrderCount()
		console.log('刷新完成')
	}

	const goToSettings = () => {
		uni.navigateTo({ url: '/pages/settings/index' })
	}

	const goToOrderList = (status) => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		let url = '/pages/order/list'
		if (status !== null && status !== undefined) {
			url += `?status=${status}`
		}
		uni.navigateTo({ url })
	}

	const goToAddress = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({ url: '/pages/address/list' })
	}

	const goToCollect = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({ url: '/pages/collect/index' })
	}

	const goToComment = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({ url: '/pages/comment/list' })
	}

	const goToBrowse = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({ url: '/pages/browse/index' })
	}

	const contactService = () => {
		uni.showModal({
			title: '联系客服',
			content: '客服电话：400-888-8888\n服务时间：9:00-21:00',
			confirmText: '拨打',
			success: (res) => {
				if (res.confirm) {
					uni.makePhoneCall({ phoneNumber: '4008888888' })
				}
			}
		})
	}

	const goToAbout = () => {
		uni.navigateTo({ url: '/pages/about/index' })
	}

	const handleLogout = () => {
		uni.showModal({
			title: '提示',
			content: '确定要退出登录吗？',
			success: (res) => {
				if (res.confirm) {
					uni.removeStorageSync('token')
					uni.removeStorageSync('userInfo')
					updateDisplayData()
					waitPayCount.value = 0
					waitSendCount.value = 0
					waitReceiveCount.value = 0
					completedCount.value = 0
					uni.showToast({ title: '已退出', icon: 'success' })
					setTimeout(() => {
						uni.reLaunch({ url: '/pages/login/index' })
					}, 1000)
				}
			}
		})
	}

	const handleLoginSuccess = () => {
		console.log('收到登录成功事件')
		setTimeout(() => {
			refreshData()
		}, 300)
	}

	onLoad(() => {
		console.log('个人中心页面加载')
		uni.$on('loginSuccess', handleLoginSuccess)
		refreshData()
	})

	onShow(() => {
		console.log('个人中心页面显示')
		refreshData()
	})

	onUnload(() => {
		uni.$off('loginSuccess')
	})
</script>

<style scoped>
	.user {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-bottom: 30rpx;
	}

	.user-header {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		padding: 40rpx 30rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.user-info {
		display: flex;
		align-items: center;
		gap: 24rpx;
		flex: 1;
	}

	.avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		border: 4rpx solid rgba(255, 255, 255, 0.5);
	}

	.info-text {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.nickname {
		font-size: 36rpx;
		font-weight: bold;
		color: white;
	}

	.tips {
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.8);
	}

	.settings {
		padding: 16rpx;
	}

	.settings-icon {
		font-size: 44rpx;
		color: white;
	}

	.order-status {
		background-color: white;
		display: flex;
		margin: -30rpx 30rpx 20rpx;
		border-radius: 20rpx;
		padding: 30rpx 0;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
	}

	.status-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
	}

	.status-num {
		font-size: 36rpx;
		font-weight: bold;
		color: #FF6B35;
	}

	.status-name {
		font-size: 26rpx;
		color: #666;
	}

	.menu-list {
		background-color: white;
		margin: 20rpx 30rpx;
		border-radius: 20rpx;
		overflow: hidden;
	}

	.menu-item {
		padding: 30rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		border-bottom: 1rpx solid #f0f0f0;
		font-size: 28rpx;
	}

	.menu-item:last-child {
		border-bottom: none;
	}

	.menu-left {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.menu-icon {
		font-size: 36rpx;
	}

	.arrow-icon {
		width: 32rpx;
		height: 32rpx;
	}

	.logout-btn {
		margin: 40rpx 60rpx;
		background-color: white;
		color: #FF4D4F;
		border: 1rpx solid #FF4D4F;
		border-radius: 60rpx;
		font-size: 28rpx;
		padding: 24rpx 0;
	}
</style>