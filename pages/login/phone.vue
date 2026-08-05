<template>
	<view class="phone-login-page">
		<view class="form">
			<view class="input-group">
				<text class="area-code">+86</text>
				<input 
					type="number" 
					v-model="phone" 
					placeholder="请输入手机号" 
					maxlength="11" 
					class="input" 
					:class="{ error: phoneError }"
					@input="onPhoneInput"
					@blur="validatePhone"
				/>
			</view>
			<text v-if="phoneError" class="error-text">{{ phoneError }}</text>

			<view class="input-group code-group">
				<input type="number" v-model="code" placeholder="请输入验证码" maxlength="6" class="input" @input="onCodeInput" />
				<button class="get-code-btn" :disabled="codeCountdown > 0 || !isPhoneValid" @click="sendCode"
					:style="{ background: codeCountdown > 0 || !isPhoneValid ? '#ccc' : '#FF6B35' }">
					{{ codeCountdown > 0 ? `${codeCountdown}s` : '获取验证码' }}
				</button>
			</view>

			<button class="login-btn" @click="phoneLogin">登录</button>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed
	} from 'vue'
	import request from '@/utils/request'
	import {
		saveAccount,
		ACCOUNT_TYPE
	} from '@/utils/account'

	const phone = ref('')
	const code = ref('')
	const codeCountdown = ref(0)
	
	const phoneError = ref('')
	
	const validatePhone = () => {
		const phoneStr = phone.value.trim()
		phoneError.value = ''
		
		if (!phoneStr) {
			phoneError.value = '请输入手机号'
			return false
		}
		
		if (!/^1\d{10}$/.test(phoneStr)) {
			phoneError.value = '请输入正确的11位手机号（以1开头）'
			return false
		}
		
		return true
	}

	//手机号校验：必须是11位纯数字
	const isPhoneValid = computed(() => {
		const phoneStr = phone.value.trim()
		if (!phoneStr) return false
		return /^1\d{10}$/.test(phoneStr)
	})

	//验证码校验：必须是6位纯数字
	const isCodeValid = computed(() => {
		const codeStr = code.value.trim()
		return codeStr.length === 6 && /^\d{6}$/.test(codeStr)
	})

	//手机号输入时过滤非数字字符
	const onPhoneInput = (e) => {
		const value = e.detail.value
		// 只保留数字
		phone.value = value.replace(/\D/g, '')
	}

	//验证码输入时过滤非数字字符
	const onCodeInput = (e) => {
		const value = e.detail.value
		code.value = value.replace(/\D/g, '')
	}

	const sendCode = async () => {
		// 再次校验手机号
		if (!validatePhone()) {
			uni.showToast({
				title: phoneError.value || '请输入正确的手机号',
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
			const res = await request({
				url: '/user/sendCode',
				method: 'POST',
				data: {
					phone: phone.value.trim()
				}
			})
			uni.hideLoading()
			// 显示验证码（开发环境）
			if (res.data && res.data.code) {
				uni.showModal({
					title: '验证码',
					content: `您的验证码是：${res.data.code}`,
					showCancel: false,
					confirmText: '知道了'
				})
			} else {
				uni.showToast({
					title: '验证码已发送',
					icon: 'success'
				})
			}
			// 开始倒计时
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
		const phoneStr = phone.value.trim()
		const codeStr = code.value.trim()

		//使用校验函数
		if (!validatePhone()) {
			uni.showToast({
				title: phoneError.value || '请输入正确的手机号',
				icon: 'none'
			})
			return
		}
		if (!isCodeValid.value) {
			uni.showToast({
				title: '请输入6位数字验证码',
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
					phone: phoneStr,
					code: codeStr
				}
			})

			// 处理头像：如果为空或无效，使用本地默认头像
			let userData = res.data
			let avatar = userData.avatar

			// 检查头像是否有效
			const isInvalidAvatar = !avatar ||
				avatar === '' ||
				avatar === 'null' ||
				avatar === 'undefined' ||
				(typeof avatar === 'string' && avatar.includes('[object Object]'))

			if (isInvalidAvatar) {
				avatar = '/static/icon/default-avatar.png'
			}
			userData.avatar = avatar

			// 保存账号信息到历史记录
			saveAccount({
				type: ACCOUNT_TYPE.PHONE,
				phone: phoneStr,
				nickname: userData.nickname || `用户${phoneStr.slice(-4)}`,
				avatar: avatar,
				userId: userData.userId,
				lastLoginTime: new Date().toISOString()
			})

			// 保存登录信息
			uni.setStorageSync('token', res.data.token)
			uni.setStorageSync('userInfo', JSON.stringify(userData))

			// 发送登录成功事件
			uni.$emit('loginSuccess')
			uni.$emit('refreshAccounts')
			uni.$emit('refreshHome')  // 刷新首页
			uni.$emit('refreshUser')  //刷新个人中心
			
			// 延迟再发一次，确保个人中心已加载
			setTimeout(() => {
				uni.$emit('refreshUser')
			}, 50)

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
		flex-shrink: 0;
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
	
	.error-text {
		display: block;
		font-size: 24rpx;
		color: #FF4D4F;
		margin: -16rpx 0 16rpx 30rpx;
		padding-left: 4rpx;
	}
	
	.input.error {
		border: 2rpx solid #FF4D4F;
		background: #FFF2F0;
	}
</style>