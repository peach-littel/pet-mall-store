<template>
  <view class="settings">
    <view class="menu-list">
      <!-- 个人信息 -->
      <view class="menu-item" @click="goToProfile">
        <view class="menu-left">
          <text class="menu-icon">👤</text>
          <text>个人信息</text>
        </view>
        <image src="/static/enter.png" class="arrow-icon" />
      </view>
      
      <!-- 修改密码 -->
      <view class="menu-item" @click="goToPassword">
        <view class="menu-left">
          <text class="menu-icon">🔒</text>
          <text>修改密码</text>
        </view>
        <image src="/static/enter.png" class="arrow-icon" />
      </view>
      
      <!-- 清除缓存 -->
      <view class="menu-item" @click="clearCache">
        <view class="menu-left">
          <text class="menu-icon">🗑️</text>
          <text>清除缓存</text>
        </view>
        <image src="/static/enter.png" class="arrow-icon" />
      </view>
      
      <!-- 关于我们 -->
      <view class="menu-item" @click="goToAbout">
        <view class="menu-left">
          <text class="menu-icon">ℹ️</text>
          <text>关于我们</text>
        </view>
        <image src="/static/enter.png" class="arrow-icon" />
      </view>
    </view>
  </view>
</template>

<script setup>
const goToProfile = () => {
  uni.navigateTo({ url: '/pages/settings/profile' })
}

const goToPassword = () => {
  uni.navigateTo({ url: '/pages/settings/password' })
}

const clearCache = () => {
  uni.showModal({
    title: '提示',
    content: '确定要清除缓存吗？清除后需要重新登录',
    success: (res) => {
      if (res.confirm) {
        uni.clearStorageSync()
        uni.showToast({ title: '清除成功', icon: 'success' })
        setTimeout(() => {
          uni.reLaunch({ url: '/pages/index/index' })
        }, 1500)
      }
    }
  })
}

const goToAbout = () => {
  uni.navigateTo({ url: '/pages/about/index' })
}
</script>

<style scoped>
.settings {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding: 20rpx;
}

.menu-list {
  background-color: white;
  border-radius: 20rpx;
  overflow: hidden;
}

.menu-item {
  padding: 30rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1rpx solid #f0f0f0;
  font-size: 28rpx;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-left {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.menu-icon {
  font-size: 36rpx;
}

.arrow-icon {
  width: 32rpx;
  height: 32rpx;
  opacity: 0.5;
}
</style>