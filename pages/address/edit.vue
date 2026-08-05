<template>
	<view class="address-edit">
		<view class="form-card">
			<!-- 收货人 -->
			<view class="form-item">
				<text class="label">收货人</text>
				<input v-model="form.name" placeholder="请输入收货人姓名" class="input" />
			</view>

			<!-- 联系电话 -->
			<view class="form-item">
				<text class="label">联系电话</text>
				<input v-model="form.phone" type="number" placeholder="请输入手机号码" maxlength="11" class="input" />
			</view>

			<!-- 所在地区 -->
			<view class="form-item" @click="showRegionPicker">
				<text class="label">所在地区</text>
				<view class="region-value">
					<text :class="{ placeholder: !regionText }">{{ regionText || '请选择省市区' }}</text>
					<image src="/static/enter.png" class="arrow-icon" />
				</view>
			</view>

			<!-- 详细地址 -->
			<view class="form-item address-detail-item">
				<text class="label">详细地址</text>
				<textarea v-model="form.detail" placeholder="街道、楼牌号等" class="textarea" :auto-height="true"
					maxlength="100" />
			</view>

			<!-- 设为默认 -->
			<view class="form-item switch-item">
				<text class="label">设为默认地址</text>
				<switch :checked="form.isDefault === 1" @change="onSwitchChange" color="#FF6B35" />
			</view>
		</view>

		<view class="save-btn" @click="saveAddress">
			<text>{{ form.id ? '保存修改' : '保存地址' }}</text>
		</view>

		<view class="delete-btn" v-if="form.id" @click="deleteAddress">
			<text>删除地址</text>
		</view>

		<!-- 省市区三级联动选择器 -->
		<view class="picker-mask" v-if="showRegionPickerFlag" @click="closeRegionPicker">
			<view class="picker-container" @click.stop>
				<view class="picker-header">
					<text class="cancel" @click="closeRegionPicker">取消</text>
					<text class="title">选择地区</text>
					<text class="confirm" @click="confirmRegion">确定</text>
				</view>

				<picker-view class="picker-view" :value="pickerValue" @change="onPickerChange">
					<picker-view-column>
						<view v-for="item in provinces" :key="item.code" class="picker-item">{{ item.name }}</view>
					</picker-view-column>
					<picker-view-column>
						<view v-for="item in currentCities" :key="item.code" class="picker-item">{{ item.name }}</view>
					</picker-view-column>
					<picker-view-column>
						<view v-for="item in currentDistricts" :key="item.code" class="picker-item">{{ item.name }}
						</view>
					</picker-view-column>
				</picker-view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		reactive,
		computed
	} from 'vue'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		provinces,
		getCities,
		getDistricts
	} from '@/utils/region'

	const form = reactive({
		id: null,
		name: '',
		phone: '',
		province: '',
		provinceCode: '',
		city: '',
		cityCode: '',
		district: '',
		districtCode: '',
		detail: '',
		isDefault: 0
	})

	const regionText = ref('')
	const showRegionPickerFlag = ref(false)

	// 当前选择器的索引
	const pickerValue = ref([0, 0, 0])
	const currentCities = ref([])
	const currentDistricts = ref([])

	// 临时选中的值
	const tempProvince = ref(null)
	const tempCity = ref(null)
	const tempDistrict = ref(null)

	// 加载地址详情
	const loadAddressDetail = async (id) => {
		try {
			const res = await request({
				url: `/address/detail/${id}`
			})
			Object.assign(form, res.data)
			regionText.value = `${form.province} ${form.city} ${form.district}`

			// 初始化选择器的位置
			initPickerIndex()
		} catch (error) {
			console.error('加载地址失败', error)
		}
	}

	// 初始化选择器索引
	const initPickerIndex = () => {
		// 查找省份索引
		const provinceIndex = provinces.findIndex(p => p.name === form.province)
		if (provinceIndex !== -1) {
			pickerValue.value[0] = provinceIndex
			tempProvince.value = provinces[provinceIndex]

			// 加载城市列表
			currentCities.value = getCities(tempProvince.value.code)

			// 查找城市索引
			const cityIndex = currentCities.value.findIndex(c => c.name === form.city)
			if (cityIndex !== -1) {
				pickerValue.value[1] = cityIndex
				tempCity.value = currentCities.value[cityIndex]

				// 加载区县列表
				currentDistricts.value = getDistricts(tempCity.value.code)

				// 查找区县索引
				const districtIndex = currentDistricts.value.findIndex(d => d.name === form.district)
				if (districtIndex !== -1) {
					pickerValue.value[2] = districtIndex
					tempDistrict.value = currentDistricts.value[districtIndex]
				} else {
					pickerValue.value[2] = 0
					tempDistrict.value = currentDistricts.value[0] || null
				}
			} else {
				pickerValue.value[1] = 0
				tempCity.value = currentCities.value[0] || null
				currentDistricts.value = tempCity.value ? getDistricts(tempCity.value.code) : []
				pickerValue.value[2] = 0
				tempDistrict.value = currentDistricts.value[0] || null
			}
		} else {
			pickerValue.value = [0, 0, 0]
			tempProvince.value = provinces[0]
			currentCities.value = getCities(tempProvince.value.code)
			tempCity.value = currentCities.value[0] || null
			currentDistricts.value = tempCity.value ? getDistricts(tempCity.value.code) : []
			tempDistrict.value = currentDistricts.value[0] || null
		}
	}

	// 显示地区选择器
	const showRegionPicker = () => {
		showRegionPickerFlag.value = true
		// 重置临时变量为当前值
		initPickerIndex()
	}

	// 关闭地区选择器
	const closeRegionPicker = () => {
		showRegionPickerFlag.value = false
	}

	// 选择器变化
	const onPickerChange = (e) => {
		const val = e.detail.value
		pickerValue.value = val

		// 更新省份
		const province = provinces[val[0]]
		if (province) {
			tempProvince.value = province
			currentCities.value = getCities(province.code)

			// 确保城市索引有效
			let cityIndex = val[1]
			if (cityIndex >= currentCities.value.length) {
				cityIndex = 0
				pickerValue.value[1] = 0
			}

			const city = currentCities.value[cityIndex]
			if (city) {
				tempCity.value = city
				currentDistricts.value = getDistricts(city.code)

				// 确保区县索引有效
				let districtIndex = val[2]
				if (districtIndex >= currentDistricts.value.length) {
					districtIndex = 0
					pickerValue.value[2] = 0
				}

				tempDistrict.value = currentDistricts.value[districtIndex] || null
			} else {
				tempCity.value = null
				currentDistricts.value = []
				tempDistrict.value = null
			}
		}
	}

	// 确认选择
	const confirmRegion = () => {
		if (tempProvince.value) {
			form.province = tempProvince.value.name
			form.provinceCode = tempProvince.value.code
		}
		if (tempCity.value) {
			form.city = tempCity.value.name
			form.cityCode = tempCity.value.code
		} else {
			form.city = ''
			form.cityCode = ''
		}
		if (tempDistrict.value) {
			form.district = tempDistrict.value.name
			form.districtCode = tempDistrict.value.code
		} else {
			form.district = ''
			form.districtCode = ''
		}

		regionText.value = `${form.province} ${form.city} ${form.district}`.trim()
		closeRegionPicker()
	}

	// 开关变化
	const onSwitchChange = (e) => {
		form.isDefault = e.detail.value ? 1 : 0
	}

	// 保存地址
	const saveAddress = async () => {
		if (!form.name) {
			uni.showToast({
				title: '请输入收货人姓名',
				icon: 'none'
			})
			return
		}
		if (!form.phone || !/^1[3-9]\d{9}$/.test(form.phone)) {
			uni.showToast({
				title: '请输入正确的手机号',
				icon: 'none'
			})
			return
		}
		if (!form.province) {
			uni.showToast({
				title: '请选择所在地区',
				icon: 'none'
			})
			return
		}
		if (!form.detail) {
			uni.showToast({
				title: '请输入详细地址',
				icon: 'none'
			})
			return
		}

		uni.showLoading({
			title: '保存中...',
			mask: true
		})

		try {
			const url = form.id ? '/address/update' : '/address/add'
			const method = form.id ? 'PUT' : 'POST'
			await request({
				url,
				method,
				data: form
			})
			uni.hideLoading()
			uni.showToast({
				title: '保存成功',
				icon: 'success'
			})
			setTimeout(() => {
				uni.navigateBack()
			}, 1500)
		} catch (error) {
			uni.hideLoading()
			uni.showToast({
				title: error.msg || '保存失败',
				icon: 'none'
			})
		}
	}

	// 删除地址
	const deleteAddress = () => {
		uni.showModal({
			title: '提示',
			content: '确定要删除该地址吗？',
			success: async (res) => {
				if (res.confirm) {
					try {
						await request({
							url: `/address/delete/${form.id}`,
							method: 'DELETE'
						})
						uni.showToast({
							title: '删除成功',
							icon: 'success'
						})
						setTimeout(() => {
							uni.navigateBack()
						}, 1500)
					} catch (error) {
						console.error('删除失败', error)
					}
				}
			}
		})
	}

	onLoad((options) => {
		if (options && options.id) {
			loadAddressDetail(options.id)
		}
	})
</script>

<style scoped>
	.address-edit {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding: 20rpx;
		padding-bottom: 180rpx;
	}

	.form-card {
		background-color: white;
		border-radius: 20rpx;
		overflow: hidden;
	}

	.form-item {
		display: flex;
		align-items: center;
		padding: 30rpx;
		border-bottom: 1rpx solid #f0f0f0;
		min-height: 90rpx;
	}

	.form-item:last-child {
		border-bottom: none;
	}

	.label {
		width: 160rpx;
		font-size: 28rpx;
		color: #333;
	}

	.input {
		flex: 1;
		font-size: 28rpx;
		height: 60rpx;
	}

	.region-value {
		flex: 1;
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.placeholder {
		color: #999;
	}

	.arrow-icon {
		width: 32rpx;
		height: 32rpx;
		opacity: 0.5;
	}

	.address-detail-item {
		align-items: flex-start;
		padding-top: 30rpx;
		padding-bottom: 30rpx;
		min-height: auto;
	}

	.textarea {
		flex: 1;
		font-size: 28rpx;
		min-height: 80rpx;
		max-height: 120rpx;
		line-height: 1.4;
		padding: 8rpx 0;
	}

	.switch-item {
		justify-content: space-between;
		white-space: nowrap;  /*防止文字换行 */
	}
	
	/* 调整 label 宽度，确保有足够空间 */
	.switch-item .label {
		width: auto;  /* 改为自动宽度，不固定 */
		min-width: 160rpx;  /* 设置最小宽度 */
	}

	.save-btn {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		color: white;
		text-align: center;
		padding: 28rpx;
		border-radius: 60rpx;
		font-size: 32rpx;
		font-weight: bold;
		margin: 40rpx 20rpx 20rpx;
	}

	.delete-btn {
		background-color: white;
		color: #FF4D4F;
		text-align: center;
		padding: 28rpx;
		border-radius: 60rpx;
		font-size: 32rpx;
		margin: 0 20rpx;
		border: 1rpx solid #FF4D4F;
	}

	/* 省市区三级联动选择器 */
	.picker-mask {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background-color: rgba(0, 0, 0, 0.5);
		z-index: 1000;
		display: flex;
		align-items: flex-end;
	}

	.picker-container {
		background-color: white;
		border-radius: 32rpx 32rpx 0 0;
		width: 100%;
		height: 500rpx;
		display: flex;
		flex-direction: column;
	}

	.picker-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 30rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}

	.picker-header .cancel,
	.picker-header .confirm {
		font-size: 28rpx;
		color: #FF6B35;
		padding: 10rpx 20rpx;
	}

	.picker-header .title {
		font-size: 30rpx;
		font-weight: bold;
		color: #333;
	}

	.picker-view {
		flex: 1;
		height: 300rpx;
	}

	.picker-item {
		text-align: center;
		line-height: 68rpx;
		font-size: 28rpx;
		color: #333;
	}
</style>