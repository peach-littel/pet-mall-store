<template>
	<view class="phone-login-page">
		<view class="form">
			<view class="input-group">
				<text class="area-code">+86</text>
				<input type="number" v-model="phone" placeholder="请输入手机号" maxlength="11" class="input" />
			</view>

			<view class="input-group code-group">
				<input type="number" v-model="code" placeholder="请输入验证码" maxlength="6" class="input" />
				<button class="get-code-btn" :disabled="codeCountdown > 0" @click="sendCode"
					:style="{ background: codeCountdown > 0 ? '#ccc' : '#FF6B35' }">
					{{ codeCountdown > 0 ? `${codeCountdown}s` : '获取验证码' }}
				</button>
			</view>

			<button class="login-btn" @click="phoneLogin">登录</button>
		</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import request from '@/utils/request'
	import {
		saveAccount,
		ACCOUNT_TYPE
	} from '@/utils/account'

	const phone = ref('')
	const code = ref('')
	const codeCountdown = ref(0)

	const sendCode = async () => {
		if (!phone.value || phone.value.length !== 11) {
			uni.showToast({
				title: '请输入正确的手机号',
				icon: 'none'
			})
			return
		}
		if (codeCountdown.value > 0) return

		uni.showLoading({
			title: '发送中...',
			mask: true
		})

		try {
			await request({
				url: '/user/sendCode',
				method: 'POST',
				data: {
					phone: phone.value
				}
			})
			uni.hideLoading()
			uni.showToast({
				title: '验证码已发送',
				icon: 'success'
			})

			codeCountdown.value = 60
			const timer = setInterval(() => {
				codeCountdown.value--
				if (codeCountdown.value <= 0) clearInterval(timer)
			}, 1000)
		} catch (error) {
			uni.hideLoading()
			uni.showToast({
				title: error.msg || '发送失败',
				icon: 'none'
			})
		}
	}

	const phoneLogin = async () => {
		if (!phone.value || phone.value.length !== 11) {
			uni.showToast({
				title: '请输入正确的手机号',
				icon: 'none'
			})
			return
		}
		if (!code.value || code.value.length !== 6) {
			uni.showToast({
				title: '请输入验证码',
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
				url: '/user/phone/login',
				method: 'POST',
				data: {
					phone: phone.value,
					code: code.value
				}
			})

			// 保存账号信息到历史记录
			saveAccount({
				type: ACCOUNT_TYPE.PHONE,
				phone: phone.value,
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
			uni.showToast({
				title: error.msg || '登录失败',
				icon: 'none'
			})
		}
	}
</script>

<style scoped>
	.phone-login-page {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-top: 60rpx;
	}

	.form {
		background-color: white;
		margin: 30rpx;
		border-radius: 20rpx;
		padding: 40rpx;
	}

	.input-group {
		background-color: #f5f7fa;
		border-radius: 60rpx;
		margin-bottom: 30rpx;
		display: flex;
		align-items: center;
		padding: 0 30rpx;
	}

	.area-code {
		color: #333;
		font-size: 32rpx;
		padding-right: 20rpx;
		border-right: 1rpx solid #e0e0e0;
	}

	.input {
		flex: 1;
		padding: 28rpx 20rpx;
		font-size: 30rpx;
	}

	.code-group {
		padding-right: 16rpx;
	}

	.get-code-btn {
		background: #FF6B35;
		color: white;
		font-size: 26rpx;
		padding: 16rpx 24rpx;
		border-radius: 60rpx;
		width: auto;
		border: none;
		margin: 8rpx 0;
	}

	.get-code-btn[disabled] {
		background: #ccc;
	}

	.login-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		border-radius: 60rpx;
		font-size: 32rpx;
		font-weight: bold;
		padding: 28rpx 0;
		margin-top: 40rpx;
		border: none;
	}
</style>