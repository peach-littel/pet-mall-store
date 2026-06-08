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
        <textarea 
          v-model="form.detail" 
          placeholder="街道、楼牌号等" 
          class="textarea"
          :auto-height="true"
          maxlength="100"
        />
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

    <!-- 省选择器 -->
    <view class="picker-mask" v-if="showProvincePicker" @click="closeProvincePicker">
      <view class="picker-container" @click.stop>
        <view class="picker-header">
          <text class="cancel" @click="closeProvincePicker">取消</text>
          <text class="title">选择省份</text>
        </view>
        <picker-view class="picker-view" :value="[provinceIndex]" @change="onProvinceChange">
          <picker-view-column>
            <view v-for="item in provinces" :key="item.code" class="picker-item">{{ item.name }}</view>
          </picker-view-column>
        </picker-view>
        <view class="picker-footer">
          <button class="confirm-btn" @click="confirmProvince">确定</button>
        </view>
      </view>
    </view>

    <!-- 市选择器 -->
    <view class="picker-mask" v-if="showCityPicker" @click="closeCityPicker">
      <view class="picker-container" @click.stop>
        <view class="picker-header">
          <text class="cancel" @click="closeCityPicker">取消</text>
          <text class="title">选择城市</text>
        </view>
        <picker-view class="picker-view" :value="[cityIndex]" @change="onCityChange">
          <picker-view-column>
            <view v-for="item in currentCities" :key="item.code" class="picker-item">{{ item.name }}</view>
          </picker-view-column>
        </picker-view>
        <view class="picker-footer">
          <button class="confirm-btn" @click="confirmCity">确定</button>
        </view>
      </view>
    </view>

    <!-- 区选择器 -->
    <view class="picker-mask" v-if="showDistrictPicker" @click="closeDistrictPicker">
      <view class="picker-container" @click.stop>
        <view class="picker-header">
          <text class="cancel" @click="closeDistrictPicker">取消</text>
          <text class="title">选择区/县</text>
        </view>
        <picker-view class="picker-view" :value="[districtIndex]" @change="onDistrictChange">
          <picker-view-column>
            <view v-for="item in currentDistricts" :key="item.code" class="picker-item">{{ item.name }}</view>
          </picker-view-column>
        </picker-view>
        <view class="picker-footer">
          <button class="confirm-btn" @click="confirmDistrict">确定</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import request from '@/utils/request'
import { provinces, getCities, getDistricts } from '@/utils/region'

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
const showProvincePicker = ref(false)
const showCityPicker = ref(false)
const showDistrictPicker = ref(false)
const provinceIndex = ref(0)
const cityIndex = ref(0)
const districtIndex = ref(0)
const currentCities = ref([])
const currentDistricts = ref([])
const selectedProvince = ref(null)
const selectedCity = ref(null)

// 加载地址详情
const loadAddressDetail = async (id) => {
  try {
    const res = await request({ url: `/address/detail/${id}` })
    Object.assign(form, res.data)
    regionText.value = `${form.province} ${form.city} ${form.district}`
  } catch (error) {
    console.error('加载地址失败', error)
  }
}

// 显示省份选择器
const showRegionPicker = () => {
  showProvincePicker.value = true
}

// 关闭省份选择器
const closeProvincePicker = () => {
  showProvincePicker.value = false
}

// 省份选择变化
const onProvinceChange = (e) => {
  provinceIndex.value = e.detail.value[0]
  selectedProvince.value = provinces[provinceIndex.value]
}

// 确认省份
const confirmProvince = () => {
  if (selectedProvince.value) {
    form.province = selectedProvince.value.name
    form.provinceCode = selectedProvince.value.code
    form.city = ''
    form.cityCode = ''
    form.district = ''
    form.districtCode = ''
    regionText.value = form.province
    
    // 加载城市列表
    currentCities.value = getCities(form.provinceCode)
    cityIndex.value = 0
    closeProvincePicker()
    showCityPicker.value = true
  }
}

// 关闭城市选择器
const closeCityPicker = () => {
  showCityPicker.value = false
}

// 城市选择变化
const onCityChange = (e) => {
  cityIndex.value = e.detail.value[0]
  selectedCity.value = currentCities.value[cityIndex.value]
}

// 确认城市
const confirmCity = () => {
  if (selectedCity.value) {
    form.city = selectedCity.value.name
    form.cityCode = selectedCity.value.code
    form.district = ''
    form.districtCode = ''
    regionText.value = `${form.province} ${form.city}`
    
    // 加载区县列表
    currentDistricts.value = getDistricts(form.cityCode)
    if (currentDistricts.value.length > 0) {
      districtIndex.value = 0
      closeCityPicker()
      showDistrictPicker.value = true
    } else {
      closeCityPicker()
    }
  }
}

// 关闭区县选择器
const closeDistrictPicker = () => {
  showDistrictPicker.value = false
}

// 区县选择变化
const onDistrictChange = (e) => {
  districtIndex.value = e.detail.value[0]
}

// 确认区县
const confirmDistrict = () => {
  const district = currentDistricts.value[districtIndex.value]
  if (district) {
    form.district = district.name
    form.districtCode = district.code
    regionText.value = `${form.province} ${form.city} ${form.district}`
  }
  closeDistrictPicker()
}

// 开关变化
const onSwitchChange = (e) => {
  form.isDefault = e.detail.value ? 1 : 0
}

// 保存地址
const saveAddress = async () => {
  if (!form.name) {
    uni.showToast({ title: '请输入收货人姓名', icon: 'none' })
    return
  }
  if (!form.phone || !/^1[3-9]\d{9}$/.test(form.phone)) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (!form.province) {
    uni.showToast({ title: '请选择所在地区', icon: 'none' })
    return
  }
  if (!form.detail) {
    uni.showToast({ title: '请输入详细地址', icon: 'none' })
    return
  }

  uni.showLoading({ title: '保存中...', mask: true })

  try {
    const url = form.id ? '/address/update' : '/address/add'
    const method = form.id ? 'PUT' : 'POST'
    await request({ url, method, data: form })
    uni.hideLoading()
    uni.showToast({ title: '保存成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    uni.hideLoading()
    uni.showToast({ title: error.msg || '保存失败', icon: 'none' })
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
          await request({ url: `/address/delete/${form.id}`, method: 'DELETE' })
          uni.showToast({ title: '删除成功', icon: 'success' })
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

/* 选择器弹窗样式 */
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
}

.picker-header .title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  text-align: center;
  flex: 1;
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

.picker-footer {
  padding: 20rpx 30rpx;
  border-top: 1rpx solid #f0f0f0;
}

.confirm-btn {
  background: linear-gradient(135deg, #FF6B35, #FF8C42);
  color: white;
  border-radius: 60rpx;
  font-size: 28rpx;
  padding: 20rpx;
  width: 100%;
  border: none;
}
</style>