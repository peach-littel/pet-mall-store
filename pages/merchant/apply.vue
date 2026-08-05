<!-- pages/merchant/apply/index.vue -->
<template>
	<view class="apply-page">
		<!--  审核中状态  -->
		<view v-if="applyStatus && applyStatus.auditStatus === 0" class="status-container">
			<view class="status-card pending-card">
				<view class="status-icon-wrapper">
					<view class="status-icon pending-icon">
						<text class="icon-emoji">⏳</text>
					</view>
				</view>
				<view class="status-content">
					<text class="status-title">申请审核中</text>
					<text class="status-desc">您的商家申请正在审核中，请耐心等待</text>
					<view class="status-tips">
						<view class="tip-item">
							<text class="tip-dot">•</text>
							<text class="tip-text">审核通常需要 1-3 个工作日</text>
						</view>
						<view class="tip-item">
							<text class="tip-dot">•</text>
							<text class="tip-text">审核结果将通过消息通知您</text>
						</view>
						<view class="tip-item">
							<text class="tip-dot">•</text>
							<text class="tip-text">期间请保持电话畅通</text>
						</view>
					</view>
				</view>
			</view>
			
			<!-- 审核备注 -->
			<view v-if="applyStatus.auditRemark" class="remark-card">
				<text class="remark-label">📝 审核备注</text>
				<text class="remark-content">{{ applyStatus.auditRemark }}</text>
			</view>
			
			<!-- 返回按钮 -->
			<view class="back-btn" @click="goBack">
				<text>返回个人中心</text>
			</view>
		</view>

		<!--  审核通过  -->
		<view v-else-if="applyStatus && applyStatus.auditStatus === 1" class="status-container">
			<view class="status-card approved-card">
				<view class="status-icon-wrapper">
					<view class="status-icon approved-icon">
						<text class="icon-emoji">✅</text>
					</view>
				</view>
				<view class="status-content">
					<text class="status-title">审核通过！</text>
					<text class="status-desc">恭喜您已成为商家，现在可以开始经营您的店铺了</text>
					<view class="approved-actions">
						<view class="action-btn enter-btn" @click="goToMerchantCenter">
							<text>进入商家中心</text>
							<text class="btn-arrow">›</text>
						</view>
					</view>
				</view>
			</view>
			<view v-if="applyStatus.auditRemark" class="remark-card">
				<text class="remark-label">📝 审核备注</text>
				<text class="remark-content">{{ applyStatus.auditRemark }}</text>
			</view>
		</view>

		<!--  审核拒绝  -->
		<view v-else-if="applyStatus && applyStatus.auditStatus === 2" class="status-container">
			<view class="status-card rejected-card">
				<view class="status-icon-wrapper">
					<view class="status-icon rejected-icon">
						<text class="icon-emoji">❌</text>
					</view>
				</view>
				<view class="status-content">
					<text class="status-title">申请被拒绝</text>
					<text class="status-desc">您的申请未通过审核，请修改信息后重新提交</text>
					<view v-if="applyStatus.auditRemark" class="reject-reason">
						<text class="reason-label">拒绝原因：</text>
						<text class="reason-text">{{ applyStatus.auditRemark }}</text>
					</view>
				</view>
			</view>
			
			<!-- 重新申请表单 -->
			<view class="form-card">
				<view class="form-title">
					<text class="form-title-text">重新申请</text>
					<text class="form-title-tip">请修改以下信息后重新提交</text>
				</view>
				
				<view v-if="todaySubmitCount >= 2" class="limit-tip">
					<text class="limit-text">⚠️ 今日提交次数已达上限（2次），请明天再试</text>
				</view>

				<view class="form-group">
					<text class="label">店铺名称 <text class="required">*</text></text>
					<input v-model="form.shopName" placeholder="请输入店铺名称" class="input" />
				</view>

				<view class="form-group">
					<text class="label">店铺头像</text>
					<view class="avatar-upload" @click="chooseAvatar">
						<image v-if="form.shopAvatar" :src="form.shopAvatar" class="avatar" />
						<view v-else class="avatar-placeholder">
							<text class="plus-icon">+</text>
							<text class="tip-text">上传头像</text>
						</view>
					</view>
				</view>

				<view class="form-group">
					<text class="label">联系人姓名</text>
					<input v-model="form.contactName" placeholder="请输入联系人姓名" class="input" />
				</view>

				<view class="form-group">
					<text class="label">联系电话 <text class="required">*</text></text>
					<input 
						v-model="form.contactPhone" 
						type="number" 
						placeholder="请输入联系电话（需与登录手机号一致）" 
						class="input" 
						:class="{ error: phoneError }"
						@input="validatePhone"
						@blur="validatePhone"
						maxlength="11"
					/>
					<text v-if="phoneError" class="error-text">{{ phoneError }}</text>
				</view>

				<view class="submit-btn" @click="submitApply" :class="{ disabled: todaySubmitCount >= 2 || submitting }">
					<text>{{ submitting ? '提交中...' : todaySubmitCount >= 2 ? '今日已达上限' : '重新提交申请' }}</text>
				</view>

				<view v-if="todaySubmitCount > 0 && todaySubmitCount < 2" class="submit-count">
					今日已提交 {{ todaySubmitCount }} 次，还可提交 {{ 2 - todaySubmitCount }} 次
				</view>
			</view>
		</view>

		<!--  未申请 - 显示申请表单  -->
		<view v-else class="status-container">
			<view class="intro-card">
				<view class="intro-icon">🏪</view>
				<text class="intro-title">申请成为商家</text>
				<text class="intro-desc">开启您的店铺，赚取更多收益</text>
				<view class="intro-features">
					<view class="feature-item">
						<text class="feature-icon">📦</text>
						<text class="feature-text">发布商品，在线销售</text>
					</view>
					<view class="feature-item">
						<text class="feature-icon">💰</text>
						<text class="feature-text">自主定价，利润丰厚</text>
					</view>
					<view class="feature-item">
						<text class="feature-icon">📊</text>
						<text class="feature-text">数据统计，经营分析</text>
					</view>
				</view>
			</view>

			<view class="form-card">
				<view class="form-title">
					<text class="form-title-text">填写申请信息</text>
				</view>

				<view class="form-group">
					<text class="label">店铺名称 <text class="required">*</text></text>
					<input v-model="form.shopName" placeholder="请输入店铺名称" class="input" />
				</view>

				<view class="form-group">
					<text class="label">店铺头像</text>
					<view class="avatar-upload" @click="chooseAvatar">
						<image v-if="form.shopAvatar" :src="form.shopAvatar" class="avatar" />
						<view v-else class="avatar-placeholder">
							<text class="plus-icon">+</text>
							<text class="tip-text">上传头像</text>
						</view>
					</view>
				</view>

				<view class="form-group">
					<text class="label">联系人姓名</text>
					<input v-model="form.contactName" placeholder="请输入联系人姓名" class="input" />
				</view>

				<view class="form-group">
					<text class="label">联系电话 <text class="required">*</text></text>
					<input 
						v-model="form.contactPhone" 
						type="number" 
						placeholder="请输入联系电话（需与登录手机号一致）" 
						class="input" 
						:class="{ error: phoneError }"
						@input="validatePhone"
						@blur="validatePhone"
						maxlength="11"
					/>
					<text v-if="phoneError" class="error-text">{{ phoneError }}</text>
				</view>

				<view class="submit-btn" @click="submitApply" :class="{ disabled: submitting || !isFormValid }">
					<text>{{ submitting ? '提交中...' : '提交申请' }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import request from '@/utils/request'

const form = ref({
	shopName: '',
	shopAvatar: '',
	contactName: '',
	contactPhone: ''
})

const applyStatus = ref(null)
const submitting = ref(false)
const todaySubmitCount = ref(0)

//手机号校验
const phoneError = ref('')
const loginUserPhone = ref('')

const validatePhone = () => {
	const phone = form.value.contactPhone.trim()
	phoneError.value = ''
	
	if (!phone) {
		phoneError.value = '请输入联系电话'
		return false
	}
	
	if (!/^1\d{10}$/.test(phone)) {
		phoneError.value = '请输入正确的11位手机号（以1开头）'
		return false
	}
	
	if (loginUserPhone.value && phone !== loginUserPhone.value) {
		phoneError.value = '联系电话必须与登录账号的手机号一致'
		return false
	}
	
	return true
}

const isFormValid = computed(() => {
	if (!form.value.shopName.trim()) return false
	if (!validatePhone()) return false
	return true
})

const loadLoginUserInfo = () => {
	try {
		const userInfoStr = uni.getStorageSync('userInfo')
		if (userInfoStr) {
			const userInfo = typeof userInfoStr === 'string' ? JSON.parse(userInfoStr) : userInfoStr
			loginUserPhone.value = userInfo.phone || ''
			if (loginUserPhone.value) {
				form.value.contactPhone = loginUserPhone.value
				validatePhone()
			}
		}
	} catch (e) {
		console.error('获取用户信息失败', e)
	}
}

//加载申请状态
const loadApplyStatus = async () => {
	const token = uni.getStorageSync('token')
	if (!token) return

	try {
		const res = await request({
			url: '/merchant/apply/status'
		})
		if (res && res.code === 200 && res.data) {
			const status = res.data.auditStatus
			if (status !== null && status !== undefined && status >= 0) {
				applyStatus.value = res.data
			} else {
				applyStatus.value = null
			}
			if (status === 1) {
				setTimeout(() => {
					goToMerchantCenter()
				}, 2000)
			}
		}
	} catch (error) {
		console.log('加载申请状态失败:', error)
	}
}

//加载今日提交次数
const loadTodaySubmitCount = async () => {
	try {
		const res = await request({
			url: '/merchant/apply/today-count'
		})
		if (res && res.code === 200) {
			todaySubmitCount.value = res.data || 0
		}
	} catch (error) {
		console.log('加载今日提交次数失败:', error)
	}
}

//选择头像
const chooseAvatar = () => {
	uni.chooseImage({
		count: 1,
		sizeType: ['compressed'],
		sourceType: ['album', 'camera'],
		success: async (res) => {
			try {
				const token = uni.getStorageSync('token')
				uni.showLoading({ title: '上传中...' })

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
				form.value.shopAvatar = uploadRes
			} catch (error) {
				uni.hideLoading()
				uni.showToast({ title: '上传失败', icon: 'none' })
			}
		}
	})
}

//提交申请 
const submitApply = async () => {
	const token = uni.getStorageSync('token')
	if (!token) {
		uni.showToast({ title: '请先登录', icon: 'none' })
		setTimeout(() => uni.navigateTo({ url: '/pages/login/index' }), 500)
		return
	}

	if (todaySubmitCount.value >= 2) {
		uni.showToast({ title: '今日提交次数已达上限', icon: 'none' })
		return
	}

	if (!form.value.shopName.trim()) {
		uni.showToast({ title: '请输入店铺名称', icon: 'none' })
		return
	}

	submitting.value = true
	uni.showLoading({ title: '提交中...', mask: true })

	try {
		await request({
			url: '/merchant/apply',
			method: 'POST',
			data: form.value
		})

		uni.hideLoading()
		uni.showToast({ title: '申请已提交', icon: 'success' })

		await loadApplyStatus()
		await loadTodaySubmitCount()

	} catch (error) {
		uni.hideLoading()

		if (error.msg && error.msg.includes('已提交申请')) {
			uni.showToast({ title: '您已提交申请，请等待审核', icon: 'none' })
			await loadApplyStatus()
			return
		}

		uni.showToast({ title: error.msg || '提交失败', icon: 'none' })
	} finally {
		submitting.value = false
	}
}

//进入商家中心 
const goToMerchantCenter = () => {
	uni.navigateTo({
		url: '/pages/merchant/index',
		fail: () => {
			uni.reLaunch({ url: '/pages/merchant/index' })
		}
	})
}

//返回个人中心
const goBack = () => {
	uni.switchTab({
		url: '/pages/user/index'
	})
}

//页面显示时加载数据
onShow(() => {
	loadLoginUserInfo()
	loadApplyStatus()
	loadTodaySubmitCount()
})
</script>

<style scoped>
.apply-page {
	min-height: 100vh;
	background: #f5f6fa;
	padding: 20rpx 24rpx 40rpx;
}

/*  状态容器  */
.status-container {
	display: flex;
	flex-direction: column;
	gap: 16rpx;
}

/*  介绍卡片  */
.intro-card {
	background: linear-gradient(135deg, #FF6B35, #FF8C42);
	border-radius: 20rpx;
	padding: 40rpx 30rpx 32rpx;
	text-align: center;
	margin-bottom: 20rpx;
}

.intro-icon {
	font-size: 72rpx;
	display: block;
	margin-bottom: 16rpx;
}

.intro-title {
	font-size: 36rpx;
	font-weight: bold;
	color: white;
	display: block;
}

.intro-desc {
	font-size: 26rpx;
	color: rgba(255, 255, 255, 0.85);
	display: block;
	margin-top: 8rpx;
}

.intro-features {
	display: flex;
	justify-content: center;
	gap: 40rpx;
	margin-top: 24rpx;
}

.feature-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6rpx;
}

.feature-icon {
	font-size: 36rpx;
}

.feature-text {
	font-size: 20rpx;
	color: rgba(255, 255, 255, 0.9);
}

/*  状态卡片  */
.status-card {
	background: white;
	border-radius: 20rpx;
	padding: 40rpx 30rpx;
	text-align: center;
	box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
}

.status-icon-wrapper {
	display: flex;
	justify-content: center;
	margin-bottom: 16rpx;
}

.status-icon {
	width: 120rpx;
	height: 120rpx;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.status-icon .icon-emoji {
	font-size: 56rpx;
}

.pending-icon {
	background: #FFF7E6;
}

.approved-icon {
	background: #E6F7E6;
}

.rejected-icon {
	background: #FFE6E6;
}

.status-title {
	font-size: 34rpx;
	font-weight: bold;
	display: block;
}

.status-desc {
	font-size: 26rpx;
	color: #999;
	display: block;
	margin-top: 8rpx;
}

/*  审核中提示  */
.status-tips {
	margin-top: 24rpx;
	padding-top: 24rpx;
	border-top: 1rpx solid #f0f0f0;
}

.tip-item {
	display: flex;
	align-items: center;
	gap: 12rpx;
	padding: 6rpx 0;
}

.tip-dot {
	color: #FF6B35;
	font-size: 28rpx;
}

.tip-text {
	font-size: 24rpx;
	color: #666;
}

/*  审核通过  */
.approved-actions {
	margin-top: 24rpx;
}

.enter-btn {
	background: linear-gradient(135deg, #52C41A, #73D13D);
	color: white;
	padding: 20rpx 48rpx;
	border-radius: 60rpx;
	display: inline-flex;
	align-items: center;
	gap: 8rpx;
	font-size: 30rpx;
	font-weight: bold;
}

.enter-btn .btn-arrow {
	font-size: 36rpx;
}

/*  审核拒绝  */
.reject-reason {
	margin-top: 20rpx;
	padding: 16rpx 20rpx;
	background: #FFF2F0;
	border-radius: 12rpx;
	text-align: left;
}

.reason-label {
	font-size: 24rpx;
	color: #FF4D4F;
	font-weight: 500;
}

.reason-text {
	font-size: 24rpx;
	color: #666;
	margin-left: 4rpx;
}

/*  备注卡片  */
.remark-card {
	background: #f0f7ff;
	border-radius: 12rpx;
	padding: 16rpx 20rpx;
	border-left: 4rpx solid #409EFF;
}

.remark-label {
	font-size: 24rpx;
	color: #409EFF;
	font-weight: 500;
	display: block;
}

.remark-content {
	font-size: 24rpx;
	color: #666;
	display: block;
	margin-top: 4rpx;
}

/*  返回按钮  */
.back-btn {
	text-align: center;
	padding: 20rpx;
	color: #999;
	font-size: 28rpx;
}

/*  表单卡片  */
.form-card {
	background: white;
	border-radius: 20rpx;
	padding: 30rpx;
	box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
}

.form-title {
	margin-bottom: 28rpx;
}

.form-title-text {
	font-size: 32rpx;
	font-weight: bold;
	color: #333;
	display: block;
}

.form-title-tip {
	font-size: 24rpx;
	color: #999;
	display: block;
	margin-top: 4rpx;
}

.form-group {
	margin-bottom: 28rpx;
}

.label {
	font-size: 28rpx;
	font-weight: 500;
	color: #333;
	display: block;
	margin-bottom: 12rpx;
}

.required {
	color: #FF4D4F;
}

.input {
	width: 100%;
	padding: 20rpx;
	background: #f5f6fa;
	border-radius: 12rpx;
	font-size: 28rpx;
}

/*  头像上传  */
.avatar-upload {
	width: 120rpx;
	height: 120rpx;
	border-radius: 50%;
	overflow: hidden;
	background: #f5f6fa;
	border: 2rpx dashed #ddd;
}

.avatar-upload .avatar {
	width: 100%;
	height: 100%;
}

.avatar-placeholder {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

.plus-icon {
	font-size: 48rpx;
	color: #ccc;
}

.tip-text {
	font-size: 20rpx;
	color: #ccc;
	margin-top: 4rpx;
}

/*  提交按钮  */
.submit-btn {
	background: linear-gradient(135deg, #FF6B35, #FF8C42);
	color: white;
	text-align: center;
	padding: 28rpx;
	border-radius: 60rpx;
	font-size: 32rpx;
	font-weight: bold;
}

.submit-btn.disabled {
	background: #ccc;
	pointer-events: none;
}

.submit-count {
	text-align: center;
	font-size: 24rpx;
	color: #999;
	margin-top: 16rpx;
}

/*  限制提示  */
.limit-tip {
	background: #FFF7E6;
	border-radius: 12rpx;
	padding: 16rpx 20rpx;
	margin-bottom: 24rpx;
	border-left: 4rpx solid #FAAD14;
}

.limit-text {
	font-size: 26rpx;
	color: #D48806;
	display: block;
}

.error-text {
	display: block;
	font-size: 22rpx;
	color: #FF4D4F;
	margin-top: 8rpx;
	padding-left: 4rpx;
}

.input.error {
	border: 2rpx solid #FF4D4F;
	background: #FFF2F0;
}
</style>