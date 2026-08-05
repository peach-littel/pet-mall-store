<template>
    <view class="logistics-page" v-if="logisticsData">
        <!-- ===== 物流状态头部 ===== -->
        <view class="status-header" :class="statusClass">
            <view class="status-icon-wrapper">
                <text class="status-icon">{{ statusIcon }}</text>
            </view>
            <view class="status-info">
                <text class="status-text">{{ logisticsData.statusDesc }}</text>
                <text class="status-time">更新于 {{ formatTime(logisticsData.updateTime) }}</text>
                <text class="status-sub" v-if="logisticsData.estimatedTime">
                    预计 {{ logisticsData.estimatedTime }} 送达
                </text>
            </view>
        </view>

        <!-- ===== 快递信息卡片 ===== -->
        <view class="express-card">
            <view class="express-row">
                <text class="express-label">快递公司</text>
                <text class="express-value">{{ logisticsData.logisticsCompany }}</text>
            </view>
            <view class="express-row">
                <text class="express-label">快递单号</text>
                <view class="express-no-wrapper">
                    <text class="express-value no">{{ logisticsData.logisticsNo }}</text>
                    <text class="copy-btn" @click="copyNo">复制</text>
                </view>
            </view>
            <view class="express-row" v-if="logisticsData.courierName">
                <text class="express-label">派送员</text>
                <text class="express-value">
                    {{ logisticsData.courierName }}
                    <text v-if="logisticsData.courierPhone" class="courier-phone">
                        {{ logisticsData.courierPhone }}
                    </text>
                </text>
            </view>
        </view>

        <!-- ===== 收货信息（拼多多风格） ===== -->
        <view class="receiver-card" v-if="logisticsData.receiverName">
            <view class="receiver-header">
                <text class="receiver-icon">📍</text>
                <text class="receiver-title">收货信息</text>
            </view>
            <view class="receiver-body">
                <view class="receiver-name-row">
                    <text class="receiver-name">{{ logisticsData.receiverName }}</text>
                    <text class="receiver-phone">{{ logisticsData.receiverPhone }}</text>
                </view>
                <text class="receiver-address">{{ logisticsData.receiverAddress }}</text>
            </view>
        </view>

        <!-- ===== 物流轨迹时间线 ===== -->
        <view class="trace-card">
            <view class="trace-title">
                <text class="trace-title-text">📋 物流轨迹</text>
                <text class="trace-count">{{ logisticsData.traces ? logisticsData.traces.length : 0 }}条</text>
            </view>
            <view class="trace-list">
                <view class="trace-item" v-for="(trace, index) in logisticsData.traces" :key="index"
                    :class="{
                        'is-first': index === 0,
                        'is-current': trace.isCurrent,
                        'is-signed': trace.status === 5
                    }">
                    <!-- 时间线左侧 -->
                    <view class="trace-dot-wrapper">
                        <view class="trace-dot" :class="{
                            'active': index === 0 || trace.isCurrent,
                            'signed': trace.status === 5
                        }"></view>
                        <view class="trace-line" v-if="index < logisticsData.traces.length - 1"></view>
                    </view>
                    
                    <!-- 时间线右侧内容 -->
                    <view class="trace-content">
                        <view class="trace-header">
                            <text class="trace-status-icon">{{ trace.statusIcon }}</text>
                            <text class="trace-status-text" :class="{
                                'text-arrived': trace.status === 3,
                                'text-signed': trace.status === 5,
                                'text-current': trace.isCurrent
                            }">{{ trace.statusText }}</text>
                        </view>
                        <text class="trace-desc">{{ trace.desc }}</text>
                        <view class="trace-footer">
                            <text class="trace-time">{{ formatTime(trace.time) }}</text>
                            <text class="trace-location" v-if="trace.location">| {{ trace.location }}</text>
                        </view>
                    </view>
                </view>
            </view>
        </view>

        <!-- ===== 客服入口 ===== -->
        <view class="service-entry" @click="contactService">
            <text class="service-icon">💬</text>
            <text class="service-text">联系物流客服</text>
            <text class="service-arrow">›</text>
        </view>

        <!-- ===== 底部提示 ===== -->
        <view class="footer-tip">
            <text class="tip-text">物流信息由快递公司提供</text>
        </view>
    </view>

    <!-- 加载状态 -->
    <view class="loading" v-else-if="loading">
        <text class="loading-text">加载中...</text>
    </view>

    <!-- 空状态 -->
    <view class="empty" v-else>
        <text class="empty-icon">📦</text>
        <text class="empty-title">暂无物流信息</text>
        <text class="empty-desc">请稍后查看物流更新</text>
        <view class="retry-btn" @click="loadLogistics">重新加载</view>
    </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import request from '@/utils/request'

const logisticsData = ref(null)
const orderId = ref(null)
const loading = ref(true)

// 状态图标
const statusIcon = computed(() => {
    if (!logisticsData.value) return '📦'
    return logisticsData.value.statusIcon || '📦'
})

// 状态样式
const statusClass = computed(() => {
    if (!logisticsData.value) return ''
    const statusMap = {
        'pending': 'status-pending',
        'picked': 'status-picked',
        'transporting': 'status-transporting',
        'arrived': 'status-arrived',
        'delivering': 'status-delivering',
        'signed': 'status-signed',
        'problem': 'status-problem'
    }
    return statusMap[logisticsData.value.status] || 'status-pending'
})

const formatTime = (time) => {
    if (!time) return ''
    const date = new Date(time)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}`
}

// 复制单号
const copyNo = () => {
    uni.setClipboardData({
        data: logisticsData.value.logisticsNo,
        success: () => {
            uni.showToast({
                title: '已复制',
                icon: 'success'
            })
        }
    })
}

// 联系客服
const contactService = () => {
    uni.showToast({
        title: '客服功能开发中',
        icon: 'none'
    })
}

// 加载物流数据
const loadLogistics = async () => {
    if (!orderId.value) {
        uni.showToast({
            title: '订单不存在',
            icon: 'none'
        })
        setTimeout(() => uni.navigateBack(), 1500)
        return
    }

    loading.value = true

    try {
        const res = await request({
            url: `/logistics/order/${orderId.value}`,
            method: 'GET'
        })
        
        logisticsData.value = res.data
        
        if (!logisticsData.value.traces || logisticsData.value.traces.length === 0) {
            logisticsData.value.traces = [{
                desc: '暂无物流轨迹，请稍后查看',
                time: new Date(),
                status: 0,
                statusText: '待揽收',
                statusIcon: '📦',
                isCurrent: true
            }]
        }
    } catch (error) {
        console.error('获取物流信息失败:', error)
        uni.showToast({
            title: error.msg || '获取物流信息失败',
            icon: 'none'
        })
        setTimeout(() => uni.navigateBack(), 1500)
    } finally {
        loading.value = false
    }
}

onLoad((options) => {
    if (options.orderId) {
        orderId.value = options.orderId
        loadLogistics()
    } else {
        uni.showToast({
            title: '订单不存在',
            icon: 'none'
        })
        setTimeout(() => uni.navigateBack(), 1500)
    }
})
</script>

<style scoped>
.logistics-page {
    min-height: 100vh;
    background: #f5f5f5;
    padding-bottom: 100rpx;
}

/* ===== 状态头部 ===== */
.status-header {
    padding: 40rpx 30rpx;
    display: flex;
    align-items: center;
    gap: 24rpx;
}

.status-header.status-pending { background: #FFF8E6; }
.status-header.status-picked { background: #E6F7FF; }
.status-header.status-transporting { background: #E6F7FF; }
.status-header.status-arrived { background: #F0F5FF; }
.status-header.status-delivering { background: #FFF0E8; }
.status-header.status-signed { background: #E6F7E6; }
.status-header.status-problem { background: #FFF1F0; }

.status-icon-wrapper {
    width: 88rpx;
    height: 88rpx;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.status-icon {
    font-size: 48rpx;
}

.status-info {
    flex: 1;
}

.status-text {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    display: block;
}

.status-time {
    font-size: 22rpx;
    color: #999;
    display: block;
    margin-top: 4rpx;
}

.status-sub {
    font-size: 24rpx;
    color: #FF6B35;
    margin-top: 6rpx;
    display: block;
}

/* ===== 快递信息卡片 ===== */
.express-card {
    background: white;
    margin: 0 20rpx 20rpx;
    border-radius: 16rpx;
    padding: 24rpx;
}

.express-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14rpx 0;
    border-bottom: 1rpx solid #f5f5f5;
}

.express-row:last-child {
    border-bottom: none;
}

.express-label {
    font-size: 26rpx;
    color: #999;
    flex-shrink: 0;
}

.express-value {
    font-size: 26rpx;
    color: #333;
    text-align: right;
}

.express-value.no {
    color: #1890FF;
    font-weight: 500;
    letter-spacing: 2rpx;
}

.express-no-wrapper {
    display: flex;
    align-items: center;
    gap: 16rpx;
}

.copy-btn {
    font-size: 22rpx;
    color: #FF6B35;
    padding: 4rpx 16rpx;
    border: 1rpx solid #FF6B35;
    border-radius: 20rpx;
}

.copy-btn:active {
    opacity: 0.6;
}

.courier-phone {
    color: #666;
    font-weight: normal;
    margin-left: 12rpx;
}

/* ===== 收货信息 ===== */
.receiver-card {
    background: white;
    margin: 0 20rpx 20rpx;
    border-radius: 16rpx;
    padding: 20rpx 24rpx;
}

.receiver-header {
    display: flex;
    align-items: center;
    gap: 12rpx;
    padding-bottom: 14rpx;
    border-bottom: 1rpx solid #f5f5f5;
}

.receiver-icon {
    font-size: 28rpx;
}

.receiver-title {
    font-size: 26rpx;
    font-weight: 500;
    color: #333;
}

.receiver-body {
    padding-top: 14rpx;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
}

.receiver-name-row {
    display: flex;
    align-items: center;
    gap: 20rpx;
}

.receiver-name {
    font-size: 28rpx;
    font-weight: 500;
    color: #333;
}

.receiver-phone {
    font-size: 26rpx;
    color: #666;
}

.receiver-address {
    font-size: 24rpx;
    color: #999;
    line-height: 1.5;
}

/* ===== 物流轨迹 ===== */
.trace-card {
    background: white;
    margin: 0 20rpx 20rpx;
    border-radius: 16rpx;
    padding: 24rpx;
}

.trace-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20rpx;
    border-bottom: 1rpx solid #f0f0f0;
    margin-bottom: 20rpx;
}

.trace-title-text {
    font-size: 28rpx;
    font-weight: bold;
    color: #333;
}

.trace-count {
    font-size: 22rpx;
    color: #999;
}

.trace-list {
    padding: 0 0 0 20rpx;
}

.trace-item {
    display: flex;
    gap: 24rpx;
    padding-bottom: 30rpx;
    position: relative;
}

.trace-item:last-child {
    padding-bottom: 0;
}

.trace-dot-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex-shrink: 0;
    padding-top: 6rpx;
}

.trace-dot {
    width: 18rpx;
    height: 18rpx;
    border-radius: 50%;
    background: #d9d9d9;
    border: 4rpx solid #f0f0f0;
    flex-shrink: 0;
    z-index: 1;
    transition: all 0.3s;
}

.trace-dot.active {
    width: 24rpx;
    height: 24rpx;
    background: #FF6B35;
    border-color: #FFE8E0;
}

.trace-dot.signed {
    background: #52C41A;
    border-color: #E6F7E6;
}

.trace-line {
    width: 4rpx;
    flex: 1;
    background: #e8e8e8;
    margin-top: 6rpx;
}

.trace-item.is-first .trace-dot {
    background: #FF6B35;
    border-color: #FFE8E0;
}

.trace-item.is-first .trace-line {
    background: #e8e8e8;
}

.trace-item.is-current .trace-dot {
    background: #FF6B35;
    border-color: #FFE8E0;
    width: 24rpx;
    height: 24rpx;
}

/* ===== 轨迹内容 ===== */
.trace-content {
    flex: 1;
    padding-top: 2rpx;
}

.trace-header {
    display: flex;
    align-items: center;
    gap: 10rpx;
    margin-bottom: 4rpx;
}

.trace-status-icon {
    font-size: 24rpx;
}

.trace-status-text {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
}

.trace-status-text.text-current {
    color: #FF6B35;
}

.trace-status-text.text-arrived {
    color: #1890FF;
}

.trace-status-text.text-signed {
    color: #52C41A;
}

.trace-item.is-first .trace-status-text {
    color: #FF6B35;
}

.trace-desc {
    font-size: 28rpx;
    color: #333;
    display: block;
    line-height: 1.6;
}

.trace-item.is-first .trace-desc {
    font-weight: 500;
    color: #333;
}

.trace-item:not(.is-first) .trace-desc {
    color: #666;
}

.trace-footer {
    display: flex;
    align-items: center;
    gap: 8rpx;
    margin-top: 6rpx;
}

.trace-time {
    font-size: 22rpx;
    color: #999;
}

.trace-location {
    font-size: 22rpx;
    color: #bbb;
}

/* ===== 客服入口 ===== */
.service-entry {
    display: flex;
    align-items: center;
    background: white;
    margin: 0 20rpx 20rpx;
    border-radius: 16rpx;
    padding: 24rpx 30rpx;
}

.service-icon {
    font-size: 32rpx;
    margin-right: 16rpx;
}

.service-text {
    flex: 1;
    font-size: 28rpx;
    color: #333;
}

.service-arrow {
    font-size: 32rpx;
    color: #ccc;
}

.service-entry:active {
    opacity: 0.7;
}

/* ===== 底部提示 ===== */
.footer-tip {
    text-align: center;
    padding: 20rpx 0 40rpx;
}

.tip-text {
    font-size: 22rpx;
    color: #ccc;
}

/* ===== 加载状态 ===== */
.loading {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
}

.loading-text {
    font-size: 28rpx;
    color: #999;
}

/* ===== 空状态 ===== */
.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    padding: 40rpx;
}

.empty-icon {
    font-size: 80rpx;
}

.empty-title {
    font-size: 32rpx;
    color: #333;
    margin-top: 20rpx;
}

.empty-desc {
    font-size: 26rpx;
    color: #999;
    margin-top: 10rpx;
}

.retry-btn {
    margin-top: 40rpx;
    padding: 16rpx 60rpx;
    background: linear-gradient(135deg, #FF6B35, #FF8C42);
    color: white;
    border-radius: 40rpx;
    font-size: 28rpx;
}
</style>