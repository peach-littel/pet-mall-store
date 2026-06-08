<template>
  <view class="search">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input">
        <text class="search-icon">🔍</text>
        <input 
          v-model="keyword" 
          placeholder="搜索商品" 
          confirm-type="search"
          @confirm="doSearch"
          class="input"
          focus
        />
      </view>
      <text class="cancel" @click="goBack">取消</text>
    </view>

    <!-- 搜索历史 -->
    <view class="history-section" v-if="!searchKeyword && historyList.length > 0">
      <view class="section-header">
        <text class="title">搜索历史</text>
        <text class="clear" @click="clearHistory">清空</text>
      </view>
      <view class="history-list">
        <view class="history-item" v-for="item in historyList" :key="item" @click="searchHistory(item)">
          {{ item }}
        </view>
      </view>
    </view>

    <!-- 热门搜索 -->
    <view class="hot-section" v-if="!searchKeyword">
      <view class="section-header">
        <text class="title">热门搜索</text>
      </view>
      <view class="hot-list">
        <view class="hot-item" v-for="item in hotKeywords" :key="item" @click="searchHistory(item)">
          {{ item }}
        </view>
      </view>
    </view>

    <!-- 搜索结果 -->
    <view class="result-section" v-else>
      <view class="result-count">共找到 {{ total }} 件商品</view>
      <view class="product-grid" v-if="productList.length > 0">
        <view class="product-card" v-for="product in productList" :key="product.id" @click="goToProduct(product.id)">
          <image :src="product.coverImg" mode="aspectFill" class="product-img" />
          <view class="product-info">
            <text class="product-name">{{ product.name }}</text>
            <text class="product-price">¥{{ product.price }}</text>
            <text class="product-sales">已售 {{ product.sales || 0 }}</text>
          </view>
        </view>
      </view>
      <view class="empty" v-else-if="!loading">
        <image src="/static/empty-search.png" class="empty-img" />
        <text class="empty-text">没有找到相关商品</text>
        <text class="empty-tip">试试其他关键词吧~</text>
      </view>
      <view class="loading-more" v-if="loading">加载中...</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import request from '@/utils/request'

const keyword = ref('')
const searchKeyword = ref('')
const historyList = ref([])
const hotKeywords = ref(['猫粮', '狗粮', '猫砂', '宠物玩具', '宠物窝垫', '牵引绳'])
const productList = ref([])
const pageNum = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const noMore = ref(false)

// 加载搜索历史
const loadHistory = () => {
  const history = uni.getStorageSync('searchHistory') || []
  historyList.value = history
}

// 保存搜索历史
const saveHistory = (kw) => {
  if (!kw) return
  let history = uni.getStorageSync('searchHistory') || []
  history = history.filter(item => item !== kw)
  history.unshift(kw)
  if (history.length > 10) history.pop()
  uni.setStorageSync('searchHistory', history)
  loadHistory()
}

// 清空历史
const clearHistory = () => {
  uni.showModal({
    title: '提示',
    content: '确定要清空搜索历史吗？',
    success: (res) => {
      if (res.confirm) {
        uni.removeStorageSync('searchHistory')
        historyList.value = []
      }
    }
  })
}

// 执行搜索
const doSearch = async () => {
  if (!keyword.value.trim()) return
  searchKeyword.value = keyword.value
  saveHistory(keyword.value)
  pageNum.value = 1
  productList.value = []
  await loadSearchResults(true)
}

// 搜索历史点击
const searchHistory = (kw) => {
  keyword.value = kw
  doSearch()
}

// 加载搜索结果
const loadSearchResults = async (reset = false) => {
  if (loading.value) return
  if (!reset && noMore.value) return

  loading.value = true
  try {
    const res = await request({
      url: '/product/list',
      data: {
        keyword: searchKeyword.value,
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

    total.value = res.data.total || 0
    noMore.value = newList.length < pageSize.value
    if (newList.length > 0) {
      pageNum.value++
    }
  } catch (error) {
    console.error('搜索失败', error)
  } finally {
    loading.value = false
  }
}

// 跳转商品详情
const goToProduct = (id) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
}

// 返回上一页
const goBack = () => {
  uni.navigateBack()
}

// 滚动加载更多
let scrollListener = null

const onReachBottom = () => {
  if (searchKeyword.value && !loading.value && !noMore.value) {
    loadSearchResults()
  }
}

onLoad(() => {
  loadHistory()
  
  // 监听页面滚动到底部
  scrollListener = () => {
    onReachBottom()
  }
})

onUnload(() => {
  if (scrollListener) {
    // 清理监听
  }
})
</script>

<style scoped>
.search {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.search-bar {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  background-color: white;
  gap: 20rpx;
  position: sticky;
  top: 0;
  z-index: 10;
}

.search-input {
  flex: 1;
  background-color: #f5f5f5;
  border-radius: 60rpx;
  padding: 20rpx 30rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.search-icon {
  font-size: 32rpx;
}

.input {
  flex: 1;
  font-size: 28rpx;
}

.cancel {
  font-size: 28rpx;
  color: #666;
}

.history-section, .hot-section {
  background-color: white;
  margin: 20rpx;
  border-radius: 20rpx;
  padding: 30rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.section-header .title {
  font-size: 30rpx;
  font-weight: bold;
}

.section-header .clear {
  font-size: 26rpx;
  color: #999;
}

.history-list, .hot-list {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.history-item, .hot-item {
  background-color: #f5f5f5;
  padding: 16rpx 32rpx;
  border-radius: 60rpx;
  font-size: 26rpx;
  color: #666;
}

.hot-item {
  background-color: #FFF3E8;
  color: #FF6B35;
}

.result-section {
  padding: 20rpx;
}

.result-count {
  padding: 16rpx 0;
  font-size: 24rpx;
  color: #999;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
}

.product-card {
  background-color: white;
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
  font-size: 32rpx;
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

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 150rpx 0;
}

.empty-img {
  width: 200rpx;
  height: 200rpx;
}

.empty-text {
  margin-top: 30rpx;
  font-size: 28rpx;
  color: #666;
}

.empty-tip {
  margin-top: 16rpx;
  font-size: 24rpx;
  color: #999;
}

.loading-more {
  text-align: center;
  padding: 30rpx;
  font-size: 24rpx;
  color: #999;
}
</style>