<template>
	<view class="login">
		<!-- Logo区域 -->
		<view class="logo-area">
			<image src="/static/icon/logo.png" class="logo" mode="aspectFit" />
			<text class="app-name">宠物资讯</text>
			<text class="slogan">品质宠物用品 · 用心服务</text>
		</view>

		<!-- 历史账号列表 -->
		<view class="account-section" v-if="accounts.length > 0">
			<view class="account-list">
				<view v-for="account in accounts" :key="account.type + (account.phone || account.openid)"
					class="account-item" @click="quickLogin(account)">
					<view class="account-avatar">
						<image 
							:src="account.avatar || '/static/default-avatar.png'" 
							class="avatar-img"
							mode="aspectFill"
						/>
					</view>
					<view class="account-info">
						<text class="account-name">{{ account.type === 'phone' ? formatPhone(account.phone) : (account.nickname || '微信用户') }}</text>
					</view>
					<view class="account-badge">
						<text class="badge-text">{{ account.type === 'phone' ? '手机' : '微信' }}</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 登录按钮 -->
		<view class="button-group">
			<button class="login-btn wechat-btn" open-type="getUserInfo" @getuserinfo="onGetUserInfo">
				<!-- <image src="/static/icon/wechat.png" class="btn-icon" mode="aspectFit" /> -->
				<text>微信登录</text>
			</button>

			<button class="login-btn phone-btn" @click="goToPhoneLogin">
				<text>手机号登录</text>
			</button>
		</view>

		<!-- 用户协议 -->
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
		getDeviceId
	} from '@/utils/account'

	const agreeChecked = ref(false)
	const accounts = ref([])

	// 格式化手机号
	const formatPhone = (phone) => {
		if (!phone || phone.length !== 11) return phone
		return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
	}

	// 加载历史账号
	const loadAccounts = () => {
		const allAccounts = getAccounts()
		const currentDeviceId = getDeviceId()
		accounts.value = allAccounts.filter(acc => acc.deviceId === currentDeviceId)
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
	                userId: Number(account.userId),
	                type: account.type
	            }
	        })
	
	        if (res.code === 200) {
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
	
	            saveAccount({
	                ...account,
	                avatar: avatar,
	                lastLoginTime: new Date().toISOString(),
	                deviceId: getDeviceId()
	            })
	
	            uni.setStorageSync('token', userData.token)
	            uni.setStorageSync('userInfo', JSON.stringify(userData))
	
	            uni.hideLoading()
	            uni.showToast({
	                title: '登录成功',
	                icon: 'success'
	            })
	
	            uni.$emit('loginSuccess')
				uni.$emit('refreshHome')
				uni.$emit('refreshUser')  //刷新个人中心
	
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
	            removeAccount(account)
	            loadAccounts()
	        }
	    } catch (error) {
	        uni.hideLoading()
	        console.error('快速登录失败:', error)
	        uni.showToast({
	            title: '登录失败',
	            icon: 'none'
	        })
	        removeAccount(account)
	        loadAccounts()
	    }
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

	onLoad(() => {
		uni.$on('refreshAccounts', () => {
			loadAccounts()
		})
	})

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
		background: #f5f5f5;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 120rpx 60rpx 60rpx;
		box-sizing: border-box;
	}

	/* Logo区域 */
	.logo-area {
		text-align: center;
		margin-bottom: 80rpx;
	}

	.logo {
		width: 120rpx;
		height: 120rpx;
		margin-bottom: 24rpx;
		border-radius: 32rpx;
	}

	.app-name {
		display: block;
		font-size: 44rpx;
		font-weight: bold;
		color: #333;
		margin-bottom: 12rpx;
	}

	.slogan {
		font-size: 24rpx;
		color: #999;
	}

	/* 历史账号列表 */
	.account-section {
		width: 100%;
		margin-bottom: 60rpx;
	}

	.account-list {
		display: flex;
		flex-direction: column;
		gap: 16rpx;
	}

	.account-item {
		display: flex;
		align-items: center;
		gap: 24rpx;
		background: white;
		padding: 20rpx 24rpx;
		border-radius: 24rpx;
		box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
		transition: all 0.2s;
	}

	.account-item:active {
		background: #f5f5f5;
		transform: scale(0.98);
	}

	.account-avatar {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
		overflow: hidden;
		background: #eee;
	}

	.avatar-img {
		width: 100%;
		height: 100%;
	}

	.account-info {
		flex: 1;
	}

	.account-name {
		font-size: 30rpx;
		font-weight: 500;
		color: #333;
	}

	.account-badge {
		background: #f0f0f0;
		padding: 8rpx 16rpx;
		border-radius: 20rpx;
	}

	.badge-text {
		font-size: 22rpx;
		color: #999;
	}

	/* 登录按钮组 */
	.button-group {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 24rpx;
	}
	
	.login-btn {
		width: 100%;
		height: 96rpx;
		border-radius: 48rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 30rpx;
		font-weight: 500;
		border: none;
		margin: 0;
		line-height: 1;
		padding: 0;
		box-sizing: border-box;
	}
	
	.btn-icon {
		width: 40rpx;
		height: 40rpx;
		display: block;           /* 确保图标也是块级元素 */
	}
	
	.wechat-btn {
		background: #07C160;
		color: white;
	}
	
	.phone-btn {
		background: white;
		color: #333;
		border: 1rpx solid #ddd;
	}

	/* 用户协议 */
	.agree-area {
		position: fixed;
		bottom: 50rpx;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 24rpx;
		color: #999;
	}

	.checkbox-wrapper {
		width: 32rpx;
		height: 32rpx;
	}

	.checkbox {
		width: 28rpx;
		height: 28rpx;
		border: 2rpx solid #ccc;
		border-radius: 6rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: white;
	}

	.checkbox.checked {
		background-color: #FF6B35;
		border-color: #FF6B35;
	}

	.check-mark {
		color: white;
		font-size: 18rpx;
		font-weight: bold;
	}

	.link-text {
		color: #FF6B35;
		text-decoration: none;
	}

	.agree-text {
		color: #999;
	}
</style>