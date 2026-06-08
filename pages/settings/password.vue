<template>
  <view class="password">
    <view class="form-card">
      <view class="input-item">
        <text class="label">原密码</text>
        <input type="password" v-model="oldPassword" placeholder="请输入原密码" class="input" />
      </view>
      
      <view class="input-item">
        <text class="label">新密码</text>
        <input type="password" v-model="newPassword" placeholder="请输入新密码（至少6位）" class="input" />
      </view>
      
      <view class="input-item">
        <text class="label">确认密码</text>
        <input type="password" v-model="confirmPassword" placeholder="请再次输入新密码" class="input" />
      </view>
      
      <button class="submit-btn" @click="updatePassword">确认修改</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import request from '@/utils/request'

const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')

const updatePassword = async () => {
  if (!oldPassword.value) {
    uni.showToast({ title: '请输入原密码', icon: 'none' })
    return
  }
  if (!newPassword.value || newPassword.value.length < 6) {
    uni.showToast({ title: '新密码至少6位', icon: 'none' })
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    uni.showToast({ title: '两次输入的新密码不一致', icon: 'none' })
    return
  }
  
  uni.showLoading({ title: '修改中...', mask: true })
  try {
    await request({
      url: '/user/updatePassword',
      method: 'PUT',
      data: {
        oldPassword: oldPassword.value,
        newPassword: newPassword.value
      }
    })
    uni.hideLoading()
    uni.showToast({ title: '密码修改成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    uni.hideLoading()
    uni.showToast({ title: error.msg || '修改失败', icon: 'none' })
  }
}
</script>

<style scoped>
.password {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding: 20rpx;
}

.form-card {
  background-color: white;
  border-radius: 20rpx;
  padding: 40rpx;
}

.input-item {
  margin-bottom: 40rpx;
}

.label {
  display: block;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 16rpx;
}

.input {
  width: 100%;
  padding: 24rpx;
  background-color: #f5f5f5;
  border-radius: 16rpx;
  font-size: 28rpx;
}

.submit-btn {
  background: linear-gradient(135deg, #FF6B35, #FF8C42);
  color: white;
  border-radius: 60rpx;
  font-size: 32rpx;
  font-weight: bold;
  padding: 28rpx 0;
  margin-top: 40rpx;
  border: none;
  width: 100%;
}
</style>