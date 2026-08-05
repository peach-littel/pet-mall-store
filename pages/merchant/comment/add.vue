<template>
	<view class="comment-add">
		<view class="order-info-card">
			<text class="card-title">订单信息</text>
			<view class="order-item" v-for="item in orderItems" :key="item.id">
				<image :src="getImageUrl(item.productImg)" class="product-img" mode="aspectFill" />
				<view class="item-info">
					<text class="product-name">{{ item.productName }}</text>
					<text class="product-sku">{{ item.skuName }}</text>
					<text class="product-price">¥{{ item.price }} × {{ item.num }}</text>
				</view>
			</view>
		</view>

		<view class="form-card">
			<view class="form-group">
				<text class="label">商品评分 <text class="required">*</text></text>
				<view class="score-select">
					<text v-for="i in 5" :key="i" :class="['star', i <= score ? 'active' : '']"
						@click="score = i">★</text>
				</view>
			</view>

			<view class="form-group">
				<text class="label">评价内容</text>
				<textarea v-model="content" placeholder="分享您的使用感受" class="textarea" maxlength="500" />
				<text class="count">{{ content.length }}/500</text>
			</view>

			<view class="form-group">
				<text class="label">上传图片</text>
				<view class="upload-list">
					<view class="upload-item" v-for="(img, idx) in images" :key="idx">
						<image :src="img" mode="aspectFill" />
						<view class="delete-btn" @click="removeImage(idx)">×</view>
					</view>
					<view class="upload-btn" @click="chooseImage" v-if="images.length < 6">
						<text class="plus">+</text>
					</view>
				</view>
			</view>
		</view>

		<view class="submit-btn" @click="submitComment">
			<text>{{ submitting ? '提交中...' : '发表评价' }}</text>
		</view>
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
	import {
		getImageUrl
	} from '@/utils/image'

	const orderId = ref(null)
	const orderItems = ref([])
	const score = ref(5)
	const content = ref('')
	const images = ref([])
	const submitting = ref(false)

	const loadOrderItems = async () => {
		try {
			const res = await request({
				url: `/merchant/order/${orderId.value}/items`
			})
			orderItems.value = res.data || []
		} catch (error) {
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		}
	}

	const chooseImage = () => {
		uni.chooseImage({
			count: 6 - images.value.length,
			sizeType: ['compressed'],
			success: async (res) => {
				for (const path of res.tempFilePaths) {
					try {
						const url = await uploadImage(path)
						images.value.push(url)
					} catch (e) {
						console.error('上传失败', e)
					}
				}
			}
		})
	}

	const uploadImage = (filePath) => {
		return new Promise((resolve, reject) => {
			const token = uni.getStorageSync('token')
			uni.uploadFile({
				url: 'http://localhost:8080/api/upload/image',
				filePath,
				name: 'file',
				header: {
					'Authorization': token || ''
				},
				success: (res) => {
					try {
						const data = JSON.parse(res.data)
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
	}

	const removeImage = (idx) => {
		images.value.splice(idx, 1)
	}

	const submitComment = async () => {
		if (!content.value.trim() && images.value.length === 0) {
			uni.showToast({
				title: '请填写评价内容或上传图片',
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
			await request({
				url: '/merchant/comment/add',
				method: 'POST',
				data: {
					orderId: orderId.value,
					score: score.value,
					content: content.value.trim(),
					images: images.value.join(',')
				}
			})
			uni.hideLoading()
			uni.showToast({
				title: '评价成功',
				icon: 'success'
			})
			setTimeout(() => uni.navigateBack(), 1500)
		} catch (error) {
			uni.hideLoading()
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
			loadOrderItems()
		}
	})
</script>

<style scoped>
	.comment-add {
		min-height: 100vh;
		background: #f5f5f5;
		padding: 20rpx;
		padding-bottom: 140rpx;
	}

	.order-info-card,
	.form-card {
		background: white;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;
	}

	.card-title {
		font-size: 28rpx;
		font-weight: 600;
		display: block;
		margin-bottom: 16rpx;
	}

	.order-item {
		display: flex;
		gap: 16rpx;
		padding: 12rpx 0;
		border-bottom: 1rpx solid #f5f5f5;
	}

	.order-item:last-child {
		border-bottom: none;
	}

	.product-img {
		width: 100rpx;
		height: 100rpx;
		border-radius: 8rpx;
		flex-shrink: 0;
	}

	.item-info {
		flex: 1;
	}

	.product-name {
		font-size: 26rpx;
		font-weight: 500;
	}

	.product-sku {
		font-size: 22rpx;
		color: #999;
		display: block;
	}

	.product-price {
		font-size: 24rpx;
		color: #FF6B35;
	}

	.form-group {
		margin-bottom: 24rpx;
	}

	.form-group:last-child {
		margin-bottom: 0;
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

	.score-select {
		display: flex;
		gap: 16rpx;
	}

	.star {
		font-size: 44rpx;
		color: #ddd;
	}

	.star.active {
		color: #FFC107;
	}

	.textarea {
		width: 100%;
		min-height: 150rpx;
		font-size: 26rpx;
		padding: 16rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
	}

	.count {
		font-size: 22rpx;
		color: #999;
		text-align: right;
		display: block;
		margin-top: 4rpx;
	}

	.upload-list {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
	}

	.upload-item {
		position: relative;
		width: 120rpx;
		height: 120rpx;
		border-radius: 8rpx;
		overflow: hidden;
	}

	.upload-item image {
		width: 100%;
		height: 100%;
	}

	.delete-btn {
		position: absolute;
		top: -8rpx;
		right: -8rpx;
		width: 40rpx;
		height: 40rpx;
		background: #FF4D4F;
		color: white;
		border-radius: 50%;
		text-align: center;
		line-height: 36rpx;
		font-size: 28rpx;
	}

	.upload-btn {
		width: 120rpx;
		height: 120rpx;
		border: 2rpx dashed #ddd;
		border-radius: 8rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.plus {
		font-size: 48rpx;
		color: #ccc;
	}

	.submit-btn {
		position: fixed;
		bottom: 30rpx;
		left: 30rpx;
		right: 30rpx;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		text-align: center;
		padding: 28rpx;
		border-radius: 60rpx;
		font-size: 32rpx;
		font-weight: bold;
	}
</style>