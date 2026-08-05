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

			<!-- 测试按钮：仅在开发环境显示 -->
			<button v-if="isDev" class="test-login-btn" @click="mockLogin"
				style="margin-top: 30rpx; background: rgba(255,255,255,0.2); color: white;">
				测试登录（跳过微信）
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

	// ✅ 判断是否为开发环境
	const isDev = process.env.NODE_ENV === 'development'

	const onGetPhoneNumber = async (e) => {

		if (e.detail.errMsg !== 'getPhoneNumber:ok') {
			uni.showToast({
				title: '获取手机号失败',
				icon: 'none',
				duration: 2000
			})
			return
		}

		uni.showLoading({
			title: '登录中...',
			mask: true
		})

		try {
			// 获取微信登录code
			const loginRes = await new Promise((resolve, reject) => {
				uni.login({
					success: (res) => {
						console.log('uni.login 成功:', res)
						resolve(res)
					},
					fail: (err) => {
						console.log('uni.login 失败:', err)
						reject(err)
					}
				})
			})

			// 调用后端接口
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

			if (res.code === 200 && res.data) {
				// 保存账号信息
				saveAccount({
					type: ACCOUNT_TYPE.WECHAT,
					openid: res.data.openid,
					nickname: res.data.nickname,
					avatar: res.data.avatar,
					userId: res.data.userId,
					lastLoginTime: new Date().toISOString()
				})

				uni.setStorageSync('token', res.data.token)
				uni.setStorageSync('userInfo', JSON.stringify(res.data))

				uni.$emit('loginSuccess')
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
			} else {
				uni.hideLoading()
				uni.showToast({
					title: res.msg || '登录失败',
					icon: 'none'
				})
			}
		} catch (error) {
			uni.hideLoading()
			console.error('微信登录异常:', error)
			uni.showToast({
				title: error.msg || '登录失败',
				icon: 'none'
			})
		}
	}

	// 测试登录（跳过微信）- 仅开发环境可用
	// ✅ 添加环境判断，防止在生产环境误用
	const mockLogin = async () => {
		// 仅在开发环境可用
		if (!isDev) {
			uni.showToast({
				title: '仅开发环境可用',
				icon: 'none'
			})
			return
		}

		uni.showLoading({
			title: '测试登录...',
			mask: true
		})

		try {
			const res = await request({
				url: '/user/phone/login',
				method: 'POST',
				data: {
					phone: '13800138000',
					code: '123456'
				}
			})

			if (res.code === 200 && res.data) {
				//处理头像
				let userData = res.data
				let avatar = userData.avatar

				const isInvalidAvatar = !avatar ||
					avatar === '' ||
					avatar === 'null' ||
					avatar === 'undefined' ||
					(typeof avatar === 'string' && avatar.includes('[object Object]'))
					
				if (isInvalidAvatar) {
					avatar = '/static/icon/default-avatar.png'
				}
				userData.avatar = avatar

				// 保存账号信息
				saveAccount({
					type: ACCOUNT_TYPE.WECHAT,
					openid: userData.openid,
					nickname: userData.nickname,
					avatar: avatar,
					userId: userData.userId,
					lastLoginTime: new Date().toISOString()
				})

				uni.setStorageSync('token', res.data.token)
				uni.setStorageSync('userInfo', JSON.stringify(userData))

				uni.$emit('loginSuccess')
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
			} else {
				uni.hideLoading()
				uni.showToast({
					title: res.msg || '登录失败',
					icon: 'none'
				})
			}
		} catch (error) {
			uni.hideLoading()
			console.error('测试登录失败:', error)
			uni.showToast({
				title: '登录失败',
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

	.test-login-btn {
		width: 100%;
		border-radius: 60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 28rpx;
		padding: 24rpx 0;
		border: 1rpx solid rgba(255, 255, 255, 0.3);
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