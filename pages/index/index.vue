<template>
  <view class="index">
    <!-- 搜索栏 -->
    <view class="search-bar" @click="goToSearch">
      <text class="search-icon">🔍</text>
      <text class="search-placeholder">搜索商品</text>
    </view>
    
    <!-- 轮播图 -->
    <swiper class="swiper" :autoplay="true" circular :indicator-dots="true" indicator-color="rgba(0,0,0,0.3)" indicator-active-color="#FF6B35">
      <swiper-item v-for="item in carouselList" :key="item.id" @click="goToProduct(item.productId)">
        <image :src="item.imgUrl" mode="aspectFill" class="swiper-image" />
      </swiper-item>
    </swiper>
    
    <!-- 分类导航 -->
    <view class="category-nav">
      <view class="nav-item" v-for="item in categories" :key="item.id" @click="goToCategory(item.id)">
        <text class="nav-icon">{{ getCategoryIcon(item.name) }}</text>
        <text class="nav-name">{{ item.name }}</text>
      </view>
    </view>
    
    <!-- 热门推荐 -->
    <view class="section">
      <view class="section-header">
        <text class="title">热门推荐</text>
        <view class="more" @click="goToProductList">
          <text>查看更多</text>
          <image src="/static/enter.png" class="enter-icon" mode="aspectFit" />
        </view>
      </view>
      <view class="product-grid">
        <view class="product-card" v-for="item in recommendList" :key="item.id" @click="goToProduct(item.id)">
          <image :src="item.coverImg" mode="aspectFill" class="product-img" />
          <view class="product-info">
            <text class="product-name">{{ item.name }}</text>
            <text class="product-price">¥{{ item.price }}</text>
            <text class="product-sales">已售{{ item.sales || 0 }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import request from '@/utils/request'

const carouselList = ref([])
const categories = ref([])
const recommendList = ref([])

const getCategoryIcon = (name) => {
  const iconMap = {
    '猫粮': '🐱',
    '狗粮': '🐶',
    '猫砂': '🏖️',
    '宠物玩具': '🧸',
    '宠物窝垫': '🛏️',
    '牵引装备': '🦮',
    '洗护美容': '🛁',
    '宠物零食': '🍖'
  }
  return iconMap[name] || '🐾'
}

const loadCarousel = async () => {
  try {
    const res = await request({ url: '/carousel/list' })
    carouselList.value = res.data || []
  } catch (error) {
    console.error('加载轮播图失败', error)
  }
}

const loadCategories = async () => {
  try {
    const res = await request({ url: '/category/list' })
    categories.value = (res.data || []).slice(0, 8)
  } catch (error) {
    console.error('加载分类失败', error)
  }
}

const loadRecommend = async () => {
  try {
    const res = await request({ url: '/product/recommend', data: { limit: 6 } })
    recommendList.value = res.data || []
  } catch (error) {
    console.error('加载推荐商品失败', error)
  }
}

const goToSearch = () => {
  uni.navigateTo({ url: '/pages/search/index' })
}

const goToProduct = (id) => {
  if (id) {
    uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
  }
}

const goToCategory = (id) => {
  uni.navigateTo({ url: `/pages/product/list?id=${id}` })
}

const goToProductList = () => {
  uni.navigateTo({ url: '/pages/product/list' })
}

onLoad(() => {
  console.log('首页加载')
  loadCarousel()
  loadCategories()
  loadRecommend()
})

onShow(() => {
  console.log('首页显示')
})
</script>

<style scoped>
.index {
  padding-bottom: 100rpx;
  background-color: #f5f5f5;
}

.search-bar {
  background-color: white;
  margin: 20rpx 30rpx;
  padding: 20rpx 30rpx;
  border-radius: 60rpx;
  display: flex;
  align-items: center;
  gap: 10rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.05);
}

.search-icon {
  font-size: 28rpx;
}

.search-placeholder {
  color: #999;
  font-size: 28rpx;
}

.swiper {
  height: 300rpx;
  margin: 0 30rpx;
  border-radius: 16rpx;
  overflow: hidden;
}

.swiper-image {
  width: 100%;
  height: 100%;
}

.category-nav {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background-color: white;
  margin: 20rpx 30rpx;
  padding: 30rpx 0;
  border-radius: 20rpx;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
}

.nav-icon {
  font-size: 56rpx;
  width: 80rpx;
  height: 80rpx;
  text-align: center;
  line-height: 80rpx;
}

.nav-name {
  font-size: 24rpx;
  color: #333;
}

.section {
  background-color: white;
  margin: 20rpx 30rpx;
  border-radius: 20rpx;
  padding: 24rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.section-header .title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.more {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 24rpx;
  color: #999;
}

.enter-icon {
  width: 24rpx;
  height: 24rpx;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
}

.product-card {
  background-color: #f8f8f8;
  border-radius: 16rpx;
  overflow: hidden;
}

.product-img {
  width: 100%;
  height: 320rpx;
}

.product-info {
  padding: 16rpx;
}

.product-name {
  font-size: 26rpx;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

.product-price {
  color: #FF6B35;
  font-size: 30rpx;
  font-weight: bold;
  margin-top: 8rpx;
  display: block;
}

.product-sales {
  font-size: 22rpx;
  color: #999;
  margin-top: 4rpx;
  display: block;
}
</style>