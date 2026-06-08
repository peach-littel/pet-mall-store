<template>
	<view class="profile">
		<view class="info-list">
			<view class="info-item" @click="changeAvatar">
				<text class="label">头像</text>
				<view class="avatar-wrapper">
					<image :src="avatarUrl" class="avatar" />
					<text class="change-tip">点击更换</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>

			<view class="info-item" @click="editNickname">
				<text class="label">昵称</text>
				<text class="value">{{ nickname }}</text>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>

			<view class="info-item">
				<text class="label">手机号</text>
				<text class="value">{{ phoneNumber }}</text>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed
	} from 'vue'
	import {
		onShow
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

	const userInfo = ref(null)

	// 使用计算属性确保响应式更新
	const avatarUrl = computed(() => {
		return userInfo.value?.avatar || '/static/default-avatar.png'
	})

	const nickname = computed(() => {
		return userInfo.value?.nickname || '未设置'
	})

	const phoneNumber = computed(() => {
		return userInfo.value?.phone || '未绑定'
	})

	// 加载用户信息
	const loadUserInfo = async () => {
		try {
			const token = uni.getStorageSync('token')
			if (token) {
				const res = await request({
					url: '/user/info'
				})
				console.log('加载用户信息:', res.data)
				userInfo.value = res.data
				// 更新本地存储
				uni.setStorageSync('userInfo', JSON.stringify(res.data))
			}
		} catch (error) {
			console.error('获取用户信息失败', error)
		}
	}

	// 上传图片
	const uploadImage = (filePath) => {
		return new Promise((resolve, reject) => {
			uni.uploadFile({
				url: 'http://localhost:8080/api/upload/image',
				filePath: filePath,
				name: 'file',
				header: {
					'Authorization': uni.getStorageSync('token')
				},
				success: (res) => {
					const data = JSON.parse(res.data)
					if (data.code === 200) {
						resolve(data.data)
					} else {
						reject(data.msg || '上传失败')
					}
				},
				fail: (err) => {
					reject(err)
				}
			})
		})
	}

	// 更换头像
	const changeAvatar = () => {
		uni.chooseImage({
			count: 1,
			sizeType: ['compressed'],
			sourceType: ['album', 'camera'],
			success: async (res) => {
				const tempFilePath = res.tempFilePaths[0]
				uni.showLoading({
					title: '上传中...',
					mask: true
				})

				try {
					// 1. 上传图片
					const avatarUrl = await uploadImage(tempFilePath)

					// 2. 更新用户头像
					const updateRes = await request({
						url: '/user/update',
						method: 'PUT',
						params: {
							avatar: avatarUrl
						}
					})

					if (updateRes.code === 200) {
						// 直接使用接口返回的用户信息
						if (updateRes.data) {
							userInfo.value = updateRes.data
							uni.setStorageSync('userInfo', JSON.stringify(updateRes.data))
						} else {
							await loadUserInfo()
						}

						uni.hideLoading()
						uni.showToast({
							title: '头像更新成功',
							icon: 'success'
						})
					} else {
						uni.hideLoading()
						uni.showToast({
							title: updateRes.msg || '更新失败',
							icon: 'none'
						})
					}
				} catch (error) {
					console.error('上传或更新失败:', error)
					uni.hideLoading()
					uni.showToast({
						title: '操作失败',
						icon: 'none'
					})
				}
			}
		})
	}

	// 编辑昵称
	const editNickname = () => {
		uni.showModal({
			title: '修改昵称',
			content: '请输入新昵称',
			editable: true,
			placeholderText: userInfo.value?.nickname || '请输入昵称',
			success: async (res) => {
				if (res.confirm && res.content) {
					uni.showLoading({
						title: '更新中...',
						mask: true
					})
					try {
						const updateRes = await request({
							url: '/user/update',
							method: 'PUT',
							params: {
								nickname: res.content
							}
						})

						if (updateRes.code === 200) {
							// 直接使用接口返回的用户信息
							if (updateRes.data) {
								userInfo.value = updateRes.data
								uni.setStorageSync('userInfo', JSON.stringify(updateRes.data))
							} else {
								// 如果没有返回数据，再重新加载
								await loadUserInfo()
							}

							uni.hideLoading()
							uni.showToast({
								title: '昵称更新成功',
								icon: 'success'
							})
						} else {
							uni.hideLoading()
							uni.showToast({
								title: updateRes.msg || '更新失败',
								icon: 'none'
							})
						}
					} catch (error) {
						console.error('更新昵称失败:', error)
						uni.hideLoading()
						uni.showToast({
							title: '更新失败',
							icon: 'none'
						})
					}
				}
			}
		})
	}

	onShow(() => {
		loadUserInfo()
	})
</script>

<style scoped>
	.profile {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding: 20rpx;
	}

	.info-list {
		background-color: white;
		border-radius: 20rpx;
		overflow: hidden;
	}

	.info-item {
		display: flex;
		align-items: center;
		padding: 30rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.info-item:last-child {
		border-bottom: none;
	}

	.label {
		width: 120rpx;
		font-size: 28rpx;
		color: #666;
	}

	.value {
		flex: 1;
		font-size: 28rpx;
		color: #333;
	}

	.avatar-wrapper {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.avatar {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
		background-color: #f0f0f0;
	}

	.change-tip {
		font-size: 24rpx;
		color: #FF6B35;
	}

	.arrow-icon {
		width: 32rpx;
		height: 32rpx;
		opacity: 0.5;
		margin-left: 16rpx;
	}
</style>