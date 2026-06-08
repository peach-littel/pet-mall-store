<template>
	<view class="login">
		<view class="top-decoration">
			<view class="circle circle-1"></view>
			<view class="circle circle-2"></view>
			<view class="circle circle-3"></view>
		</view>

		<view class="logo-area">
			<image src="/static/logo.png" class="logo" mode="aspectFit" />
			<text class="app-name">宠物资讯</text>
			<text class="slogan">品质宠物用品 · 用心服务</text>
		</view>

		<!-- 历史账号列表 -->
		<view class="account-list" v-if="accounts.length > 0">
			<view class="section-title">最近登录</view>
			<view v-for="account in accounts" :key="account.type + (account.phone || account.openid)"
				class="account-item" @click="quickLogin(account)">
				<!-- <view class="account-icon">
					<text>{{ account.type === 'phone' ? '📱' : '💬' }}</text>
				</view> -->
				<view class="account-info">
					<text class="account-name">{{ account.type === 'phone' ? account.phone : (account.nickname || '微信用户') }}</text>
					<text class="account-type">{{ account.type === 'phone' ? '手机号登录' : '微信登录' }}</text>
				</view>
				<view class="delete-btn" @click.stop="deleteAccount(account)">
					<text>🗑️</text>
				</view>
			</view>
		</view>

		<!-- 其他登录方式 -->
		<view class="other-login" v-if="accounts.length > 0">
			<view class="divider">
				<text class="line"></text>
				<text class="text">其他登录方式</text>
				<text class="line"></text>
			</view>
		</view>

		<view class="button-group">
			<button class="login-btn wechat-btn" open-type="getUserInfo" @getuserinfo="onGetUserInfo">
				<image src="/static/icon/wechat.png" class="btn-icon" />
				<text>微信一键登录</text>
			</button>

			<button class="login-btn phone-btn" @click="goToPhoneLogin">
				<text class="btn-icon">📱</text>
				<text>手机号登录</text>
			</button>
		</view>

		<view class="agree-area">
			<view class="checkbox-wrapper" @click="agreeChecked = !agreeChecked">
				<view :class="['checkbox', agreeChecked ? 'checked' : '']">
					<text v-if="agreeChecked" class="check-mark">✓</text>
				</view>
			</view>
			<text class="agree-text">同意</text>
			<text class="link-text" @click="goToAgreement('user')">《用户协议》</text>
			<text class="agree-text">及</text>
			<text class="link-text" @click="goToAgreement('privacy')">《隐私政策》</text>
		</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onShow,
		onLoad,
		onUnload
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		getAccounts,
		deleteAccount as removeAccount,
		saveAccount,
		ACCOUNT_TYPE
	} from '@/utils/account'

	const agreeChecked = ref(false)
	const accounts = ref([])

	// 加载历史账号
	const loadAccounts = () => {
		accounts.value = getAccounts()
		console.log('历史账号:', accounts.value)
	}

	// 快速登录
	const quickLogin = async (account) => {
		if (!agreeChecked.value) {
			uni.showToast({
				title: '请先阅读并同意用户协议',
				icon: 'none'
			})
			return
		}

		uni.showLoading({
			title: '登录中...',
			mask: true
		})

		try {
			const res = await request({
				url: '/user/quickLogin',
				method: 'POST',
				data: {
					userId: account.userId,
					type: account.type
				}
			})

			if (res.code === 200) {
				// 更新账号最后登录时间
				saveAccount({
					...account,
					lastLoginTime: new Date().toISOString()
				})

				uni.setStorageSync('token', res.data.token)
				uni.setStorageSync('userInfo', JSON.stringify(res.data))

				uni.hideLoading()
				uni.showToast({
					title: '登录成功',
					icon: 'success'
				})

				uni.$emit('loginSuccess')

				setTimeout(() => {
					uni.switchTab({
						url: '/pages/index/index'
					})
				}, 1000)
			} else {
				uni.hideLoading()
				uni.showToast({
					title: res.msg || '登录失败',
					icon: 'none'
				})
				// 如果登录失败，删除该账号
				removeAccount(account)
				loadAccounts()
			}
		} catch (error) {
			uni.hideLoading()
			console.error('快速登录失败', error)
			uni.showToast({
				title: '登录失败',
				icon: 'none'
			})
		}
	}

	// 删除账号
	const deleteAccount = (account) => {
		uni.showModal({
			title: '提示',
			content: '确定要删除这个账号吗？',
			success: (res) => {
				if (res.confirm) {
					removeAccount(account)
					loadAccounts()
					uni.showToast({
						title: '已删除',
						icon: 'success'
					})
				}
			}
		})
	}

	// 微信登录
	const onGetUserInfo = (e) => {
		if (!agreeChecked.value) {
			uni.showToast({
				title: '请先阅读并同意用户协议',
				icon: 'none'
			})
			return
		}
		uni.navigateTo({
			url: '/pages/login/wechat'
		})
	}

	// 手机号登录
	const goToPhoneLogin = () => {
		if (!agreeChecked.value) {
			uni.showToast({
				title: '请先阅读并同意用户协议',
				icon: 'none'
			})
			return
		}
		uni.navigateTo({
			url: '/pages/login/phone'
		})
	}

	// 协议页面
	const goToAgreement = (type) => {
		uni.navigateTo({
			url: `/pages/agreement/index?type=${type}`
		})
	}

	// 监听账号刷新事件
	onLoad(() => {
		// 监听来自手机号登录和微信登录页面的刷新事件
		uni.$on('refreshAccounts', () => {
			console.log('收到刷新账号事件')
			loadAccounts()
		})
	})

	// 页面卸载时移除监听
	onUnload(() => {
		uni.$off('refreshAccounts')
	})

	onShow(() => {
		loadAccounts()
	})
</script>

<style scoped>
	.login {
		min-height: 100vh;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 80rpx 60rpx 120rpx;
		box-sizing: border-box;
	}

	.top-decoration {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 500rpx;
		overflow: hidden;
	}

	.circle {
		position: absolute;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.08);
	}

	.circle-1 {
		width: 400rpx;
		height: 400rpx;
		top: -150rpx;
		left: -150rpx;
	}

	.circle-2 {
		width: 300rpx;
		height: 300rpx;
		top: 100rpx;
		right: -100rpx;
	}

	.circle-3 {
		width: 200rpx;
		height: 200rpx;
		bottom: -50rpx;
		left: 30%;
	}

	.logo-area {
		text-align: center;
		z-index: 1;
		margin-bottom: 40rpx;
	}

	.logo {
		width: 140rpx;
		height: 140rpx;
		margin-bottom: 20rpx;
		border-radius: 36rpx;
		box-shadow: 0 16rpx 32rpx rgba(0, 0, 0, 0.1);
	}

	.app-name {
		display: block;
		font-size: 48rpx;
		font-weight: bold;
		color: white;
		margin-bottom: 12rpx;
		letter-spacing: 2rpx;
	}

	.slogan {
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.75);
	}

	/* 历史账号列表样式 */
	.account-list {
		width: 100%;
		background-color: rgba(255, 255, 255, 0.95);
		border-radius: 32rpx;
		margin-top: 40rpx;
		overflow: hidden;
		z-index: 1;
		backdrop-filter: blur(10px);
		box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
	}

	.section-title {
		font-size: 28rpx;
		color: #999;
		padding: 24rpx 30rpx;
		border-bottom: 1rpx solid #f0f0f0;
		background-color: white;
	}

	.account-item {
		display: flex;
		align-items: center;
		padding: 24rpx 30rpx;
		border-bottom: 1rpx solid #f5f5f5;
		transition: background-color 0.2s;
	}

	.account-item:active {
		background-color: #f9f9f9;
	}

	.account-icon {
		width: 80rpx;
		height: 80rpx;
		background: linear-gradient(135deg, #FFF3E8, #FFE4D6);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 44rpx;
		margin-right: 24rpx;
	}

	.account-info {
		flex: 1;
	}

	.account-name {
		font-size: 30rpx;
		font-weight: 500;
		color: #333;
		display: block;
	}

	.account-type {
		font-size: 24rpx;
		color: #999;
		margin-top: 8rpx;
		display: block;
	}

	.delete-btn {
		padding: 20rpx;
		font-size: 36rpx;
		opacity: 0.5;
	}

	/* 其他登录方式 */
	.other-login {
		width: 100%;
		margin: 30rpx 0 20rpx;
		z-index: 1;
	}

	.divider {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.divider .line {
		width: 120rpx;
		height: 1rpx;
		background-color: rgba(255, 255, 255, 0.3);
	}

	.divider .text {
		color: rgba(255, 255, 255, 0.7);
		font-size: 26rpx;
		margin: 0 24rpx;
	}

	.button-group {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 24rpx;
		z-index: 1;
		margin-top: 20rpx;
	}

	.login-btn {
		width: 100%;
		height: 96rpx;
		border-radius: 60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		font-size: 30rpx;
		font-weight: 500;
		border: none;
		margin: 0;
	}

	.wechat-btn {
		background: linear-gradient(135deg, #07C160, #06AD56);
		color: white;
		box-shadow: 0 8rpx 20rpx rgba(7, 193, 96, 0.3);
	}

	.phone-btn {
		background: rgba(255, 255, 255, 0.2);
		backdrop-filter: blur(10px);
		color: white;
		border: 2rpx solid rgba(255, 255, 255, 0.3);
	}

	.btn-icon {
		width: 44rpx;
		height: 44rpx;
		font-size: 40rpx;
	}

	.agree-area {
		position: absolute;
		bottom: 50rpx;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.7);
	}

	.checkbox-wrapper {
		width: 36rpx;
		height: 36rpx;
	}

	.checkbox {
		width: 32rpx;
		height: 32rpx;
		border: 2rpx solid rgba(255, 255, 255, 0.6);
		border-radius: 8rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(255, 255, 255, 0.1);
	}

	.checkbox.checked {
		background-color: #FF6B35;
		border-color: #FF6B35;
	}

	.check-mark {
		color: white;
		font-size: 20rpx;
		font-weight: bold;
	}

	.link-text {
		color: white;
		text-decoration: underline;
	}
</style>