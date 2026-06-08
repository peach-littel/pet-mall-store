<template>
  <view class="category">
    <!-- 左侧分类 -->
    <scroll-view class="left-menu" scroll-y>
      <view 
        v-for="(item, index) in categories" 
        :key="item.id"
        :class="['menu-item', currentIndex === index ? 'active' : '']"
        @click="switchCategory(index, item.id)"
      >
        {{ item.name }}
      </view>
    </scroll-view>
    
    <!-- 右侧商品列表 -->
    <scroll-view class="right-content" scroll-y @scrolltolower="loadMore">
      <image v-if="currentBanner" :src="currentBanner" class="banner" mode="widthFix" />
      
      <view class="product-grid">
        <view 
          class="product-card" 
          v-for="product in productList" 
          :key="product.id"
          @click="goToProduct(product.id)"
        >
          <image :src="product.coverImg" mode="aspectFill" class="product-img" />
          <view class="product-info">
            <text class="product-name">{{ product.name }}</text>
            <text class="product-price">¥{{ product.price }}</text>
            <text class="product-sales">已售 {{ product.sales || 0 }}</text>
          </view>
        </view>
      </view>
      
      <view class="load-more" v-if="loading">加载中...</view>
      <view class="no-more" v-if="noMore && productList.length > 0">没有更多了</view>
      <view class="empty" v-if="!loading && productList.length === 0 && !loadingMore">
        <image src="/static/empty.png" class="empty-img" />
        <text>暂无商品</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import request from '@/utils/request'

const categories = ref([])
const currentIndex = ref(0)
const currentCategoryId = ref(0)
const currentBanner = ref('')
const productList = ref([])
const pageNum = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const loadingMore = ref(false)
const noMore = ref(false)
const hasMore = ref(true)

const loadCategories = async () => {
  try {
    const res = await request({ url: '/category/list' })
    categories.value = res.data || []
    if (categories.value.length > 0) {
      currentCategoryId.value = categories.value[0].id
      await loadProducts(true)
    }
  } catch (error) {
    console.error('加载分类失败', error)
  }
}

const loadProducts = async (reset = false) => {
  if (loading.value || loadingMore.value) return
  
  if (reset) {
    pageNum.value = 1
    noMore.value = false
    hasMore.value = true
    loading.value = true
  } else {
    if (!hasMore.value) return
    loadingMore.value = true
  }
  
  try {
    const res = await request({
      url: '/product/list',
      data: {
        categoryId: currentCategoryId.value,
        pageNum: pageNum.value,
        pageSize: pageSize.value
      }
    })
    
    const newList = res.data.records || []
    if (reset) {
      productList.value = newList
    } else {
      productList.value = [...productList.value, ...newList]
    }
    
    hasMore.value = newList.length === pageSize.value
    noMore.value = !hasMore.value && productList.value.length > 0
    if (newList.length > 0) {
      pageNum.value++
    }
  } catch (error) {
    console.error('加载商品失败', error)
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

const switchCategory = (index, categoryId) => {
  if (currentIndex.value === index) return
  currentIndex.value = index
  currentCategoryId.value = categoryId
  loadProducts(true)
}

const loadMore = () => {
  if (!noMore.value && hasMore.value && !loading.value && !loadingMore.value) {
    loadProducts()
  }
}

const goToProduct = (id) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
}

onLoad((options) => {
  if (options && options.id) {
    currentCategoryId.value = parseInt(options.id)
  }
  loadCategories()
})
</script>

<style scoped>
.category {
  display: flex;
  height: 100vh;
  background-color: #f5f5f5;
}

.left-menu {
  width: 200rpx;
  background-color: #f8f8f8;
  height: 100%;
}

.menu-item {
  padding: 32rpx 0;
  text-align: center;
  font-size: 28rpx;
  color: #666;
  position: relative;
}

.menu-item.active {
  background-color: white;
  color: #FF6B35;
  font-weight: 500;
}

.menu-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 6rpx;
  height: 40rpx;
  background-color: #FF6B35;
  border-radius: 0 6rpx 6rpx 0;
}

.right-content {
  flex: 1;
  padding: 20rpx;
  background-color: white;
  margin-left: 20rpx;
  border-radius: 20rpx 0 0 0;
}

.banner {
  width: 100%;
  border-radius: 16rpx;
  margin-bottom: 20rpx;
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

.load-more, .no-more {
  text-align: center;
  padding: 30rpx;
  font-size: 24rpx;
  color: #999;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
  color: #999;
  font-size: 28rpx;
}

.empty-img {
  width: 200rpx;
  height: 200rpx;
  margin-bottom: 20rpx;
}
</style>