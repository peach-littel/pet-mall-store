<template>
	<view class="profile">
		<view class="info-list">
			<view class="info-item">
				<text class="label">头像</text>
				<view class="avatar-wrapper">
					<image :src="avatarUrl" class="avatar" @click="handleAvatarClick" />
					<text class="change-tip" @click="changeAvatar">点击更换</text>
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
	    let avatar = userInfo.value?.avatar
	    
	    //检查头像是否有效
	    const isInvalid = !avatar || 
	        typeof avatar !== 'string' || 
	        avatar === '' || 
	        avatar === 'null' || 
	        avatar === 'undefined' ||
	        avatar.includes('[object Object]')
	    
	    if (isInvalid) {
	        return '/static/icon/default-avatar.png'
	    }
	    
	    if (avatar.includes('/uploads//uploads/')) {
	        avatar = avatar.replace('/uploads//uploads/', '/uploads/')
	    }
	    
	    // 如果是相对路径，拼接完整URL
	    if (avatar.startsWith('/uploads/')) {
	        return 'http://localhost:8080' + avatar
	    }
	    
	    return avatar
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

				//如果 avatar 是对象或无效值，置空
				if (res.data && res.data.avatar) {
					if (typeof res.data.avatar !== 'string' || res.data.avatar.includes('[object Object]')) {
						console.warn('检测到无效的avatar，已重置')
						res.data.avatar = null
					}
				}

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
						// 从 data.data 中提取 url 字符串
						const imageData = data.data
						// 如果返回的是对象，取 url 字段
						const url = typeof imageData === 'string' ? imageData : (imageData.url ||
							imageData.compressed || '')
						if (url) {
							resolve(url) // 返回字符串 URL
						} else {
							reject('上传成功但未返回图片地址')
						}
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
					// 1. 上传图片 - 返回的是字符串 URL
					const uploadedUrl = await uploadImage(tempFilePath)

					// 2. 更新用户头像 - 使用 uploadedUrl
					const updateRes = await request({
						url: '/user/update',
						method: 'PUT',
						data: {
							avatar: uploadedUrl // ← 关键：使用 uploadedUrl，不是 avatarUrl
						}
					})

					if (updateRes.code === 200) {
						if (updateRes.data) {
							userInfo.value = updateRes.data
							uni.setStorageSync('userInfo', JSON.stringify(updateRes.data))
							// 发送更新事件
							uni.$emit('userInfoUpdated')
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
					uni.hideLoading()
					uni.showToast({
						title: typeof error === 'string' ? error : '操作失败',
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
							data: {
								nickname: res.content
							}
						})

						if (updateRes.code === 200) {
							if (updateRes.data) {
								userInfo.value = updateRes.data
								uni.setStorageSync('userInfo', JSON.stringify(updateRes.data))
								uni.$emit('userInfoUpdated')
							} else {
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

	// 点击头像弹出操作菜单
	const handleAvatarClick = () => {
		if (!avatarUrl.value || avatarUrl.value === '/static/default-avatar.png') {
			uni.showToast({
				title: '暂无头像',
				icon: 'none'
			})
			return
		}
		
		uni.showActionSheet({
			itemList: ['预览图片', '保存图片'],
			success: (res) => {
				if (res.tapIndex === 0) {
					uni.previewImage({
						urls: [avatarUrl.value],
						current: 0,
						indicator: 'number'
					})
				} else if (res.tapIndex === 1) {
					saveAvatarToAlbum()
				}
			}
		})
	}
	
	// 保存头像到相册
	const saveAvatarToAlbum = () => {
		uni.showLoading({
			title: '保存中...',
			mask: true
		})
		
		uni.downloadFile({
			url: avatarUrl.value,
			success: (res) => {
				uni.hideLoading()
				if (res.statusCode === 200) {
					uni.saveImageToPhotosAlbum({
						filePath: res.tempFilePath,
						success: () => {
							uni.showModal({
								title: '保存成功',
								content: '头像已保存到相册',
								showCancel: false,
								confirmText: '知道了'
							})
						},
						fail: (err) => {
							if (err.errMsg.includes('auth deny') || err.errMsg.includes('authorize')) {
								uni.showModal({
									title: '提示',
									content: '需要相册权限才能保存图片，请在设置中开启',
									confirmText: '去设置',
									success: (modalRes) => {
										if (modalRes.confirm) {
											uni.openSetting()
										}
									}
								})
							} else {
								uni.showModal({
									title: '保存失败',
									content: '保存图片到相册失败，请重试',
									showCancel: false,
									confirmText: '知道了'
								})
							}
						}
					})
				} else {
					uni.showModal({
						title: '提示',
						content: '获取图片失败，请检查网络',
						showCancel: false,
						confirmText: '知道了'
					})
				}
			},
			fail: () => {
				uni.hideLoading()
				uni.showModal({
					title: '提示',
					content: '网络错误，请重试',
					showCancel: false,
					confirmText: '知道了'
				})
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