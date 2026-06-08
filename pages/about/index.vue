<template>
  <view class="about">
    <view class="logo-area">
      <image src="/static/logo.png" class="logo" />
      <text class="app-name">宠物资讯</text>
    </view>
    
    <view class="info-list">
      <view class="info-item">
        <text class="label">版本号</text>
        <text class="value">v1.0.0</text>
      </view>
      <view class="info-item">
        <text class="label">客服电话</text>
        <text class="value" @click="callPhone">400-888-8888</text>
      </view>
      <view class="info-item">
        <text class="label">客服邮箱</text>
        <text class="value">service@petmall.com</text>
      </view>
    </view>
    
    <view class="copyright">
      <text>© 2024 宠物资讯 版权所有</text>
    </view>
  </view>
</template>

<script setup>
const callPhone = () => {
  uni.makePhoneCall({ phoneNumber: '4008888888' })
}
</script>

<style scoped>
.about {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding: 60rpx 40rpx;
}

.logo-area {
  text-align: center;
  margin-bottom: 60rpx;
}

.logo {
  width: 120rpx;
  height: 120rpx;
  margin-bottom: 20rpx;
}

.app-name {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.info-list {
  background-color: white;
  border-radius: 20rpx;
  overflow: hidden;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.info-item:last-child {
  border-bottom: none;
}

.label {
  font-size: 28rpx;
  color: #666;
}

.value {
  font-size: 28rpx;
  color: #333;
}

.copyright {
  text-align: center;
  margin-top: 60rpx;
  font-size: 24rpx;
  color: #999;
}
</style>