<template>
	<view class="address-list">
		<!-- 地址列表（选择模式） -->
		<view class="address-item" v-for="address in addressList" :key="address.id" @click="selectAddress(address)"
			v-if="isSelectMode">
			<view class="address-icon">
				<text class="icon-text">📍</text>
			</view>
			<view class="address-info">
				<view class="address-header">
					<text class="name">{{ address.name }}</text>
					<text class="phone">{{ address.phone }}</text>
					<text class="default-tag" v-if="address.isDefault === 1">默认</text>
				</view>
				<text
					class="address-detail">{{ address.province }}{{ address.city }}{{ address.district }}{{ address.detail }}</text>
			</view>
			<view class="radio-icon" v-if="isSelectMode">
				<view :class="['radio', selectedId === address.id ? 'checked' : '']"></view>
			</view>
		</view>

		<!-- 地址列表（普通模式） -->
		<view class="address-item" v-for="address in addressList" :key="address.id" v-else>
			<view class="address-icon">
				<text class="icon-text">📍</text>
			</view>
			<view class="address-info">
				<view class="address-header">
					<text class="name">{{ address.name }}</text>
					<text class="phone">{{ address.phone }}</text>
					<text class="default-tag" v-if="address.isDefault === 1">默认</text>
				</view>
				<text
					class="address-detail">{{ address.province }}{{ address.city }}{{ address.district }}{{ address.detail }}</text>
			</view>
			<view class="action-buttons">
				<text class="edit-btn" @click.stop="editAddress(address)">编辑</text>
				<text class="delete-btn" @click.stop="deleteAddress(address)">删除</text>
			</view>
		</view>

		<!-- 空状态 - 美化后 -->
		<view class="empty" v-if="!loading && addressList.length === 0">
			<view class="empty-icon-wrapper">
				<text class="empty-icon">📍</text>
			</view>
			<text class="empty-title">暂无收货地址</text>
			<text class="empty-desc">添加收货地址，轻松购物~</text>
		</view>

		<!-- 新增地址按钮 -->
		<view class="add-btn" @click="addAddress">
			<text>+ 新增收货地址</text>
		</view>
	</view>
</template>

<script setup>
	import {
		ref
	} from 'vue'
	import {
		onShow
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

	const addressList = ref([])
	const loading = ref(false)
	const isSelectMode = ref(false)
	const selectedId = ref(null)

	// 加载地址列表
	const loadAddressList = async () => {
		loading.value = true
		try {
			const res = await request({
				url: '/address/list'
			})
			addressList.value = res.data || []
		} catch (error) {
			console.error('加载地址失败', error)
		} finally {
			loading.value = false
		}
	}

	// 删除地址
	const deleteAddress = (address) => {
		uni.showModal({
			title: '提示',
			content: '确定要删除该地址吗？',
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: `/address/delete/${address.id}`,
							method: 'DELETE'
						})
						uni.showToast({
							title: '删除成功',
							icon: 'success'
						})
						loadAddressList()
					} catch (error) {
						console.error('删除失败', error)
					}
				}
			}
		})
	}

	// 编辑地址
	const editAddress = (address) => {
		uni.navigateTo({
			url: `/pages/address/edit?id=${address.id}`
		})
	}

	// 新增地址
	const addAddress = () => {
		uni.navigateTo({
			url: '/pages/address/edit'
		})
	}

	// 选择地址
	const selectAddress = (address) => {
		if (isSelectMode.value) {
			selectedId.value = address.id
			// 发送全局事件，通知确认订单页更新地址
			uni.$emit('addressSelected', address)
			setTimeout(() => {
				uni.navigateBack()
			}, 200)
		}
	}

	onShow(() => {
		loadAddressList()

		// 检查是否为选择模式
		const pages = getCurrentPages()
		const currentPage = pages[pages.length - 1]
		if (currentPage.$page && currentPage.$page.options && currentPage.$page.options.select === 'true') {
			isSelectMode.value = true
		}
	})
</script>

<style scoped>
	.address-list {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding: 20rpx;
		padding-bottom: 140rpx;
	}

	.address-item {
		background-color: white;
		border-radius: 20rpx;
		padding: 30rpx;
		margin-bottom: 20rpx;
		display: flex;
		align-items: flex-start;
		gap: 20rpx;
	}

	/* 地址图标样式 */
	.address-icon {
		width: 70rpx;
		height: 70rpx;
		background: linear-gradient(135deg, #FFF3E8, #FFE4D6);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.icon-text {
		font-size: 36rpx;
	}

	.address-info {
		flex: 1;
	}

	.address-header {
		display: flex;
		align-items: center;
		gap: 20rpx;
		margin-bottom: 16rpx;
		flex-wrap: wrap;
	}

	.name {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}

	.phone {
		font-size: 28rpx;
		color: #666;
	}

	.default-tag {
		background-color: #FFF3E8;
		color: #FF6B35;
		padding: 4rpx 16rpx;
		border-radius: 20rpx;
		font-size: 22rpx;
	}

	.address-detail {
		font-size: 26rpx;
		color: #666;
		line-height: 1.5;
	}

	/* 操作按钮区域 */
	.action-buttons {
		display: flex;
		gap: 24rpx;
		align-items: center;
		flex-shrink: 0;
	}

	.edit-btn {
		font-size: 28rpx;
		color: #409EFF;
		padding: 8rpx 0;
	}

	.delete-btn {
		font-size: 28rpx;
		color: #FF4D4F;
		padding: 8rpx 0;
	}

	/* 选择模式样式 */
	.radio-icon {
		margin-left: 20rpx;
		flex-shrink: 0;
	}

	.radio {
		width: 44rpx;
		height: 44rpx;
		border: 2rpx solid #ddd;
		border-radius: 50%;
	}

	.radio.checked {
		border-color: #FF6B35;
		background-color: #FF6B35;
		position: relative;
	}

	.radio.checked::after {
		content: '✓';
		color: white;
		font-size: 28rpx;
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
	}

	/* 空状态样式 - 美化后 */
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 180rpx 60rpx;
		background-color: #f5f5f5;
		border-radius: 20rpx;
	}

	.empty-icon-wrapper {
		width: 200rpx;
		height: 200rpx;
		background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 40rpx;
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
	}

	.empty-icon {
		font-size: 100rpx;
		opacity: 0.7;
	}

	.empty-title {
		font-size: 32rpx;
		font-weight: 500;
		color: #333;
		margin-bottom: 12rpx;
	}

	.empty-desc {
		font-size: 26rpx;
		color: #999;
		margin-bottom: 0;
		text-align: center;
	}

	/* 底部新增按钮 */
	.add-btn {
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
		box-shadow: 0 8rpx 20rpx rgba(255, 107, 53, 0.3);
	}
</style>