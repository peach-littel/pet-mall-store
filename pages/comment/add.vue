<template>
	<view class="comment-add">
		<view class="product-card">
			<image :src="product?.coverImg" class="product-img" />
			<view class="product-info">
				<text class="product-name">{{ product?.name }}</text>
				<text class="product-sku">{{ orderItem?.skuName || product?.name }}</text>
				<text class="product-price">¥{{ orderItem?.price }}</text>
			</view>
		</view>

		<view class="form-card">
			<!-- 评分 -->
			<view class="form-item">
				<text class="label">商品评分</text>
				<view class="score-select">
					<text v-for="i in 5" :key="i" :class="['star', i <= score ? 'active' : '']"
						@click="score = i">★</text>
				</view>
			</view>

			<!-- 评价内容 -->
			<view class="form-item">
				<text class="label">评价内容</text>
				<textarea v-model="content" placeholder="分享您的使用感受，帮助更多铲屎官~" maxlength="500" class="textarea" />
				<text class="count">{{ content.length }}/500</text>
			</view>

			<!-- 上传图片 -->
			<view class="form-item">
				<text class="label">晒图片</text>
				<view class="upload-list">
					<view class="upload-item" v-for="(img, idx) in images" :key="idx">
						<image :src="img" mode="aspectFill" />
						<view class="delete" @click="deleteImage(idx)">×</view>
					</view>
					<view class="upload-btn" v-if="images.length < 6" @click="chooseImage">
						<text>+</text>
					</view>
				</view>
			</view>
		</view>

		<button class="submit-btn" @click="submitComment" :disabled="submitting">发表评价</button>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

	const BASE_URL = 'http://172.20.159.5:8080/api'
	const IMAGE_BASE_URL = 'http://172.20.159.5:8080'

	const orderId = ref(null)
	const orderItemId = ref(null)
	const product = ref(null)
	const orderItem = ref(null)
	const score = ref(5)
	const content = ref('')
	const images = ref([])
	const submitting = ref(false)

	// 加载订单商品信息
	const loadOrderInfo = async () => {
		if (!orderId.value) {
			console.error('orderId 为空')
			return
		}

		try {
			uni.showLoading({
				title: '加载中...',
				mask: true
			})
			const res = await request({
				url: `/order/detail/${orderId.value}`
			})
			console.log('订单详情:', res.data)

			const order = res.data
			if (order.orderItems && order.orderItems.length > 0) {
				if (orderItemId.value) {
					const targetItem = order.orderItems.find(item => item.id === orderItemId.value)
					if (targetItem) {
						orderItem.value = targetItem
					} else {
						orderItem.value = order.orderItems[0]
					}
				} else {
					orderItem.value = order.orderItems[0]
				}

				product.value = {
					id: orderItem.value.productId,
					name: orderItem.value.productName,
					coverImg: orderItem.value.productImg
				}

				console.log('商品信息:', product.value)
				console.log('订单项:', orderItem.value)
			} else {
				uni.showToast({
					title: '未找到商品信息',
					icon: 'none'
				})
			}
		} catch (error) {
			console.error('加载订单信息失败', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		} finally {
			uni.hideLoading()
		}
	}

	// 选择图片
	const chooseImage = () => {
		uni.chooseImage({
			count: 6 - images.value.length,
			sizeType: ['compressed'],
			sourceType: ['album', 'camera'],
			success: (res) => {
				images.value.push(...res.tempFilePaths)
			}
		})
	}

	// 删除图片
	const deleteImage = (index) => {
		images.value.splice(index, 1)
	}

	// 上传单张图片到服务器
	const uploadImage = (filePath) => {
		return new Promise((resolve, reject) => {
			const token = uni.getStorageSync('token')

			uni.uploadFile({
				url: 'http://172.20.159.5:8080/api/upload/image',
				filePath: filePath,
				name: 'file',
				header: {
					'Authorization': token || ''
				},
				success: (uploadRes) => {
					console.log('上传响应原始数据:', uploadRes.data)
					try {
						const data = JSON.parse(uploadRes.data)
						console.log('上传响应解析后:', data)

						if (data.code === 200) {
							// 后端返回的图片URL：http://172.20.159.5:8080/uploads/xxx.jpg
							let imageUrl = data.data
							console.log('图片URL:', imageUrl)
							resolve(imageUrl)
						} else {
							reject(new Error(data.msg || '上传失败'))
						}
					} catch (e) {
						console.error('解析上传响应失败:', e)
						reject(new Error('解析失败'))
					}
				},
				fail: (err) => {
					console.error('上传失败:', err)
					reject(err)
				}
			})
		})
	}

	// 提交评价
	const submitComment = async () => {
		if (!content.value.trim() && images.value.length === 0) {
			uni.showToast({
				title: '请填写评价内容或上传图片',
				icon: 'none'
			})
			return
		}

		if (!orderItem.value || !orderItem.value.id) {
			uni.showToast({
				title: '商品信息错误',
				icon: 'none'
			})
			return
		}

		submitting.value = true
		uni.showLoading({
			title: '提交中...',
			mask: true
		})

		try {
			// 上传图片
			let uploadedImages = []
			for (let i = 0; i < images.value.length; i++) {
				const img = images.value[i]
				// 判断是否是网络图片（已上传过的）
				const isServerImage = img.startsWith('http://172.20.159.5:8080/uploads/') ||
					img.startsWith('https://172.20.159.5:8080/uploads/')

				if (isServerImage) {
					uploadedImages.push(img)
				} else {
					try {
						const uploadedUrl = await uploadImage(img)
						uploadedImages.push(uploadedUrl)
					} catch (uploadError) {
						console.error('图片上传失败:', uploadError)
						uni.hideLoading()
						uni.showToast({
							title: `第${i+1}张图片上传失败`,
							icon: 'none'
						})
						submitting.value = false
						return
					}
				}
			}

			const submitData = {
				orderItemId: orderItem.value.id,
				productId: product.value.id,
				productName: product.value.name, // 商品名称
				productImg: product.value.coverImg, // 商品图片
				skuName: orderItem.value.skuName, // SKU名称
				score: score.value,
				content: content.value.trim(),
				images: uploadedImages.join(',')
			}

			console.log('提交评价数据:', submitData)

			const res = await request({
				url: '/comment/add',
				method: 'POST',
				data: submitData
			})

			uni.hideLoading()
			uni.showToast({
				title: '评价成功',
				icon: 'success'
			})
			//触发事件通知订单列表刷新
			uni.$emit('commentSuccess', {
				orderId: orderId.value
			})

			setTimeout(() => {
				uni.navigateBack()
			}, 1500)
		} catch (error) {
			uni.hideLoading()
			console.error('提交评价失败:', error)
			uni.showToast({
				title: error.msg || '提交失败',
				icon: 'none'
			})
		} finally {
			submitting.value = false
		}
	}

	onLoad((options) => {
		console.log('评价页面加载参数:', options)

		if (options.orderId) {
			orderId.value = parseInt(options.orderId)
		}
		if (options.orderItemId) {
			orderItemId.value = parseInt(options.orderItemId)
		}

		if (orderId.value) {
			loadOrderInfo()
		} else {
			uni.showToast({
				title: '参数错误',
				icon: 'none'
			})
		}
	})
</script>

<style scoped>
	.comment-add {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding: 20rpx;
		padding-bottom: 160rpx;
		/* 增加底部内边距，防止按钮遮挡 */
	}

	.product-card {
		background-color: white;
		border-radius: 20rpx;
		padding: 30rpx;
		display: flex;
		gap: 20rpx;
		margin-bottom: 20rpx;
	}

	.product-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		flex-shrink: 0;
	}

	.product-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		overflow: hidden;
	}

	.product-name {
		font-size: 28rpx;
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.product-sku {
		font-size: 24rpx;
		color: #999;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.product-price {
		color: #FF6B35;
		font-size: 30rpx;
		font-weight: bold;
	}

	.form-card {
		background-color: white;
		border-radius: 20rpx;
		padding: 30rpx;
		margin-bottom: 20rpx;
	}

	.form-item {
		margin-bottom: 40rpx;
	}

	.form-item:last-child {
		margin-bottom: 0;
	}

	.label {
		font-size: 28rpx;
		font-weight: 500;
		color: #333;
		display: block;
		margin-bottom: 20rpx;
	}

	.score-select {
		display: flex;
		gap: 16rpx;
	}

	.star {
		font-size: 48rpx;
		color: #ddd;
		transition: color 0.2s;
	}

	.star.active {
		color: #FFC107;
	}

	.textarea {
		width: 100%;
		min-height: 200rpx;
		font-size: 28rpx;
		padding: 20rpx;
		background-color: #f5f5f5;
		border-radius: 16rpx;
		box-sizing: border-box;
	}

	.count {
		display: block;
		text-align: right;
		font-size: 22rpx;
		color: #999;
		margin-top: 8rpx;
	}

	.upload-list {
		display: flex;
		flex-wrap: wrap;
		gap: 20rpx;
	}

	.upload-item {
		position: relative;
		width: 160rpx;
		height: 160rpx;
	}

	.upload-item image {
		width: 100%;
		height: 100%;
		border-radius: 12rpx;
	}

	.upload-item .delete {
		position: absolute;
		top: -12rpx;
		right: -12rpx;
		width: 40rpx;
		height: 40rpx;
		background-color: #FF4D4F;
		color: white;
		border-radius: 50%;
		text-align: center;
		line-height: 36rpx;
		font-size: 28rpx;
		z-index: 10;
	}

	.upload-btn {
		width: 160rpx;
		height: 160rpx;
		background-color: #f5f5f5;
		border-radius: 12rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 60rpx;
		color: #999;
		border: 1rpx dashed #ddd;
	}

	.submit-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		border-radius: 60rpx;
		font-size: 32rpx;
		padding: 28rpx 0;
		position: fixed;
		bottom: 30rpx;
		left: 30rpx;
		right: 30rpx;
		margin: 0;
		border: none;
		z-index: 100;
	}
</style>