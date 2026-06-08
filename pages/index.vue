<template>
	<view class="index">
		<!-- 搜索栏 -->
		<view class="search-bar" @click="goToSearch">
			<text class="search-icon">🔍</text>
			<text class="search-placeholder">搜索商品</text>
		</view>

		<!-- 轮播图 -->
		<swiper class="swiper" :autoplay="true" circular :indicator-dots="true" indicator-color="rgba(0,0,0,0.3)"
			indicator-active-color="#FF6B35">
			<swiper-item v-for="item in carouselList" :key="item.id" @click="goToProduct(item.productId)">
				<image :src="item.imgUrl" mode="aspectFill" class="swiper-image" />
			</swiper-item>
		</swiper>

		<!-- 分类导航 -->
		<view class="category-nav">
			<view class="nav-item" v-for="item in categories" :key="item.id" @click="goToCategory(item.id)">
				<image :src="item.icon || '/static/icon/category_default.png'" class="nav-icon" />
				<text class="nav-name">{{ item.name }}</text>
			</view>
		</view>

		<!-- 限时秒杀 -->
		<view class="section" v-if="seckillList.length > 0">
			<view class="section-header">
				<view class="header-left">
					<text class="title">限时秒杀</text>
					<view class="countdown">
						<text class="time-box">{{ countdown.hours }}</text>
						<text class="time-colon">:</text>
						<text class="time-box">{{ countdown.minutes }}</text>
						<text class="time-colon">:</text>
						<text class="time-box">{{ countdown.seconds }}</text>
					</view>
				</view>
				<text class="more" @click="goToProductList">更多 ></text>
			</view>
			<scroll-view class="seckill-scroll" scroll-x :show-scrollbar="false">
				<view class="seckill-item" v-for="item in seckillList" :key="item.id" @click="goToProduct(item.id)">
					<image :src="item.coverImg" class="seckill-img" />
					<text class="seckill-name">{{ item.name }}</text>
					<view class="seckill-price">
						<text class="price">¥{{ item.price }}</text>
						<text class="market-price">¥{{ item.marketPrice }}</text>
					</view>
				</view>
			</scroll-view>
		</view>

		<!-- 热门推荐 -->
		<view class="section">
			<view class="section-header">
				<text class="title">热门推荐</text>
				<text class="more" @click="goToProductList">更多 ></text>
			</view>
			<view class="product-grid">
				<view class="product-card" v-for="item in recommendList" :key="item.id" @click="goToProduct(item.id)">
					<image :src="item.coverImg" mode="aspectFill" class="product-img" />
					<view class="product-info">
						<text class="product-name">{{ item.name }}</text>
						<view class="product-price-row">
							<text class="product-price">¥{{ item.price }}</text>
							<text class="product-sales">已售{{ item.sales || 0 }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-more" v-if="loading">加载中...</view>
	</view>
</template>

<script setup>
	import {
		ref,
		onUnload
	} from 'vue'
	import {
		onLoad,
		onShow
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'

	const carouselList = ref([])
	const categories = ref([])
	const seckillList = ref([])
	const recommendList = ref([])
	const loading = ref(false)
	const countdown = ref({
		hours: '00',
		minutes: '00',
		seconds: '00'
	})

	// 定时器变量
	let countdownTimer = null

	// 加载轮播图
	const loadCarousel = async () => {
		try {
			const res = await request({
				url: '/carousel/list'
			})
			carouselList.value = res.data || []
		} catch (error) {
			console.error('加载轮播图失败', error)
		}
	}

	// 加载分类
	const loadCategories = async () => {
		try {
			const res = await request({
				url: '/category/list'
			})
			categories.value = (res.data || []).slice(0, 8)
		} catch (error) {
			console.error('加载分类失败', error)
		}
	}

	// 加载秒杀商品
	const loadSeckill = async () => {
		try {
			const res = await request({
				url: '/product/seckill',
				data: {
					limit: 6
				}
			})
			seckillList.value = res.data || []
		} catch (error) {
			console.error('加载秒杀商品失败', error)
			seckillList.value = []
		}
	}

	// 加载推荐商品
	const loadRecommend = async () => {
		try {
			const res = await request({
				url: '/product/recommend',
				data: {
					limit: 6
				}
			})
			recommendList.value = res.data || []
		} catch (error) {
			console.error('加载推荐商品失败', error)
		}
	}

	// 初始化倒计时
	const initCountdown = () => {
		// 清除之前的定时器
		if (countdownTimer) {
			clearInterval(countdownTimer)
			countdownTimer = null
		}

		// 设置倒计时结束时间为当天24点
		const endTime = new Date()
		endTime.setHours(24, 0, 0, 0)

		const updateCountdown = () => {
			const now = new Date()
			const diff = endTime - now
			if (diff <= 0) {
				// 倒计时结束，清除定时器
				if (countdownTimer) {
					clearInterval(countdownTimer)
					countdownTimer = null
				}
				countdown.value = {
					hours: '00',
					minutes: '00',
					seconds: '00'
				}
				return
			}
			const hours = Math.floor(diff / (1000 * 60 * 60))
			const minutes = Math.floor((diff % (3600000)) / (1000 * 60))
			const seconds = Math.floor((diff % (60000)) / 1000)
			countdown.value = {
				hours: String(hours).padStart(2, '0'),
				minutes: String(minutes).padStart(2, '0'),
				seconds: String(seconds).padStart(2, '0')
			}
		}

		// 立即执行一次
		updateCountdown()

		// 启动定时器
		countdownTimer = setInterval(updateCountdown, 1000)
	}

	// 页面跳转
	const goToSearch = () => {
		uni.navigateTo({
			url: '/pages/search/index'
		})
	}

	const goToProduct = (id) => {
		if (id) {
			uni.navigateTo({
				url: `/pages/product/detail?id=${id}`
			})
		}
	}

	const goToCategory = (id) => {
		uni.navigateTo({
			url: `/pages/category/index?id=${id}`
		})
	}

	const goToProductList = () => {
		uni.navigateTo({
			url: '/pages/product/list'
		})
	}

	onLoad(() => {
		initCountdown()
	})

	onShow(() => {
		loadCarousel()
		loadCategories()
		loadSeckill()
		loadRecommend()
		// // 延迟加载，避免阻塞页面渲染
		// setTimeout(() => {
		// 	loadCarousel()
		// 	loadCategories()
		// 	loadSeckill()
		// 	loadRecommend()
		// }, 100)
	})

	// 页面卸载时清除定时器，防止内存泄漏
	onUnload(() => {
		if (countdownTimer) {
			clearInterval(countdownTimer)
			countdownTimer = null
			console.log('倒计时定时器已清除')
		}
	})
</script>

<style scoped>
	.index {
		padding-bottom: 100rpx;
		background-color: #f5f5f5;
	}

	.search-bar {
		background-color: #f5f5f5;
		margin: 20rpx 30rpx;
		padding: 20rpx 30rpx;
		border-radius: 60rpx;
		display: flex;
		align-items: center;
		gap: 10rpx;
		background-color: white;
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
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
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.03);
	}

	.nav-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10rpx;
	}

	.nav-icon {
		width: 80rpx;
		height: 80rpx;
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
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.03);
	}

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 24rpx;
	}

	.header-left {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.section-header .title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}

	.countdown {
		display: flex;
		align-items: center;
		background-color: #FF6B35;
		padding: 6rpx 12rpx;
		border-radius: 30rpx;
	}

	.time-box {
		background-color: white;
		color: #FF6B35;
		font-size: 24rpx;
		font-weight: bold;
		padding: 4rpx 8rpx;
		border-radius: 8rpx;
		min-width: 48rpx;
		text-align: center;
	}

	.time-colon {
		color: white;
		font-size: 24rpx;
		margin: 0 4rpx;
	}

	.section-header .more {
		font-size: 24rpx;
		color: #999;
	}

	.seckill-scroll {
		white-space: nowrap;
	}

	.seckill-item {
		display: inline-block;
		width: 200rpx;
		margin-right: 20rpx;
		text-align: center;
	}

	.seckill-img {
		width: 160rpx;
		height: 160rpx;
		border-radius: 16rpx;
	}

	.seckill-name {
		font-size: 24rpx;
		color: #333;
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		margin-top: 8rpx;
	}

	.seckill-price {
		margin-top: 4rpx;
	}

	.seckill-price .price {
		color: #FF6B35;
		font-size: 28rpx;
		font-weight: bold;
	}

	.seckill-price .market-price {
		color: #999;
		font-size: 20rpx;
		text-decoration: line-through;
		margin-left: 8rpx;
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

	.product-price-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 8rpx;
	}

	.product-price {
		color: #FF6B35;
		font-size: 30rpx;
		font-weight: bold;
	}

	.product-sales {
		font-size: 22rpx;
		color: #999;
	}

	.loading-more {
		text-align: center;
		padding: 30rpx;
		font-size: 24rpx;
		color: #999;
	}
</style>