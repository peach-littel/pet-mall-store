<template>
	<view class="wechat-login-page">
		<view class="logo-area">
			<image src="/static/logo.png" class="logo" mode="aspectFit" />
			<text class="app-name">宠物资讯</text>
			<text class="slogan">品质宠物用品 · 用心服务</text>
		</view>

		<view class="login-area">
			<button class="wechat-login-btn" open-type="getPhoneNumber" @getphonenumber="onGetPhoneNumber">
				<image src="/static/icon/wechat.png" class="btn-icon" />
				<text>微信一键登录</text>
			</button>

			<view class="tip">首次登录将自动注册账号</view>
		</view>
	</view>
</template>

<script setup>
	import request from '@/utils/request'
	import {
		saveAccount,
		ACCOUNT_TYPE
	} from '@/utils/account'

	const onGetPhoneNumber = async (e) => {
		if (e.detail.errMsg !== 'getPhoneNumber:ok') {
			uni.showToast({
				title: '获取手机号失败，请重试',
				icon: 'none'
			})
			return
		}

		uni.showLoading({
			title: '登录中...',
			mask: true
		})

		try {
			const loginRes = await new Promise((resolve) => {
				uni.login({
					success: resolve
				})
			})

			const res = await request({
				url: '/user/wechat/login',
				method: 'POST',
				data: {
					code: loginRes.code,
					encryptedData: e.detail.encryptedData,
					iv: e.detail.iv,
					avatar: '',
					nickname: ''
				}
			})

			// 保存账号信息到历史记录
			saveAccount({
				type: ACCOUNT_TYPE.WECHAT,
				openid: res.data.openid,
				nickname: res.data.nickname,
				avatar: res.data.avatar,
				userId: res.data.userId,
				lastLoginTime: new Date().toISOString()
			})

			// 保存登录信息
			uni.setStorageSync('token', res.data.token)
			uni.setStorageSync('userInfo', JSON.stringify(res.data))

			// 发送登录成功事件，通知个人中心刷新
			uni.$emit('loginSuccess')

			// 发送账号列表刷新事件，通知登录页刷新历史账号
			uni.$emit('refreshAccounts')

			uni.hideLoading()
			uni.showToast({
				title: '登录成功',
				icon: 'success'
			})
			setTimeout(() => {
				uni.switchTab({
					url: '/pages/index/index'
				})
			}, 1000)
		} catch (error) {
			uni.hideLoading()
			console.error('微信登录失败:', error)
			uni.showToast({
				title: error.msg || '登录失败',
				icon: 'none'
			})
		}
	}
</script>

<style scoped>
	.wechat-login-page {
		min-height: 100vh;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 80rpx 60rpx;
		box-sizing: border-box;
	}

	.logo-area {
		text-align: center;
		margin-bottom: 120rpx;
	}

	.logo {
		width: 160rpx;
		height: 160rpx;
		margin-bottom: 30rpx;
		border-radius: 40rpx;
	}

	.app-name {
		display: block;
		font-size: 56rpx;
		font-weight: bold;
		color: white;
		margin-bottom: 16rpx;
	}

	.slogan {
		font-size: 26rpx;
		color: rgba(255, 255, 255, 0.8);
	}

	.login-area {
		width: 100%;
	}

	.wechat-login-btn {
		width: 100%;
		background: white;
		color: #333;
		border-radius: 60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16rpx;
		font-size: 32rpx;
		font-weight: bold;
		padding: 28rpx 0;
		border: none;
		box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.1);
	}

	.btn-icon {
		width: 44rpx;
		height: 44rpx;
	}

	.tip {
		margin-top: 30rpx;
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.7);
		text-align: center;
	}
</style>