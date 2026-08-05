<template>
	<view class="comment-add">
		<view class="product-card">
			<!--使用 computed 处理图片URL -->
			<image :src="productImageUrl" class="product-img" @error="onImageError" />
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
		ref,
		computed
	} from 'vue'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		getImageUrl
	} from '@/utils/image'

	const BASE_URL = 'http://localhost:8080/api'
	const IMAGE_BASE_URL = 'http://localhost:8080'

	const orderId = ref(null)
	const orderItemId = ref(null)
	const product = ref(null)
	const orderItem = ref(null)
	const score = ref(5)
	const content = ref('')
	const images = ref([])
	const submitting = ref(false)

	// 计算属性：获取商品图片URL
	const productImageUrl = computed(() => {
		if (!product.value) return '/static/default-product.png'

		let coverImg = product.value.coverImg

		// 如果 coverImg 是 Proxy 或其他对象，转为字符串
		if (typeof coverImg !== 'string') {
			try {
				coverImg = JSON.stringify(coverImg)
			} catch (e) {
				coverImg = String(coverImg || '')
			}
		}

		// 如果是 JSON 数组字符串，取第一张
		if (typeof coverImg === 'string' && coverImg.startsWith('[')) {
			try {
				const parsed = JSON.parse(coverImg)
				if (Array.isArray(parsed) && parsed.length > 0) {
					coverImg = parsed[0]
				}
			} catch (e) {
				// 保持原样
			}
		}

		// 使用 getImageUrl 处理
		return getImageUrl(coverImg)
	})

	// 图片加载失败处理
	const onImageError = (e) => {
		console.error('商品图片加载失败:', productImageUrl.value)
		// 可以设置默认图
		// e.target.src = '/static/default-product.png'
	}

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

				// 获取原始 productImg
				let rawProductImg = orderItem.value.productImg

				// 如果 rawProductImg 是 Proxy 或其他对象，转为字符串
				if (typeof rawProductImg !== 'string') {
					try {
						rawProductImg = JSON.stringify(rawProductImg)
					} catch (e) {
						rawProductImg = String(rawProductImg || '')
					}
				}

				// 处理封面图片 - 提取第一张
				let coverImg = rawProductImg
				if (typeof coverImg === 'string' && coverImg.startsWith('[')) {
					try {
						const parsed = JSON.parse(coverImg)
						if (Array.isArray(parsed) && parsed.length > 0) {
							coverImg = parsed[0]
						}
					} catch (e) {
						// 不是 JSON，保持原样
					}
				}

				product.value = {
					id: orderItem.value.productId,
					name: orderItem.value.productName,
					coverImg: coverImg
				}
			} else {
				uni.showToast({
					title: '未找到商品信息',
					icon: 'none'
				})
			}
		} catch (error) {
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
				url: 'http://localhost:8080/api/upload/image',
				filePath: filePath,
				name: 'file',
				header: {
					'Authorization': token || ''
				},
				success: (uploadRes) => {
					try {
						const data = JSON.parse(uploadRes.data)

						if (data.code === 200) {
							let imageUrl = data.data
							if (typeof imageUrl === 'object' && imageUrl !== null) {
								imageUrl = imageUrl.url || imageUrl.compressed || ''
							}
							resolve(String(imageUrl))
						} else {
							reject(new Error(data.msg || '上传失败'))
						}
					} catch (e) {
						reject(new Error('解析失败'))
					}
				},
				fail: (err) => {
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
				const isServerImage = img.startsWith('http://localhost:8080/uploads/') ||
					img.startsWith('https://localhost:8080/uploads/')

				if (isServerImage) {
					uploadedImages.push(img)
				} else {
					try {
						const uploadedUrl = await uploadImage(img)
						if (typeof uploadedUrl === 'string') {
							uploadedImages.push(uploadedUrl)
						} else {
							console.error('上传返回的不是字符串:', uploadedUrl)
							if (uploadedUrl && typeof uploadedUrl === 'object') {
								const url = uploadedUrl.url || uploadedUrl.compressed || ''
								if (url) {
									uploadedImages.push(url)
								} else {
									throw new Error('无法获取图片URL')
								}
							} else {
								throw new Error('上传返回格式错误')
							}
						}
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

			const imagesStr = uploadedImages.filter(url => typeof url === 'string').join(',')

			// 获取 productImg
			let productImg = product.value?.coverImg || ''
			if (typeof productImg !== 'string') {
				try {
					productImg = JSON.stringify(productImg)
				} catch (e) {
					productImg = String(productImg || '')
				}
			}
			if (typeof productImg === 'string' && productImg.startsWith('[')) {
				try {
					const parsed = JSON.parse(productImg)
					if (Array.isArray(parsed) && parsed.length > 0) {
						productImg = parsed[0]
					}
				} catch (e) {
					// 保持原样
				}
			}

			const submitData = {
				orderItemId: orderItem.value.id,
				productId: product.value.id,
				productName: product.value.name,
				productImg: productImg,
				skuName: orderItem.value.skuName || '',
				score: score.value,
				content: content.value.trim(),
				images: imagesStr
			}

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
		background-color: #f5f5f5;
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