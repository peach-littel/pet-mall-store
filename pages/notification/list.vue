<!-- pages/notification/list.vue -->
<template>
    <view class="notification-page">
        <view class="header">
            <text class="title">系统通知</text>
            <text class="mark-all" v-if="hasUnread" @click="markAllRead">全部已读</text>
        </view>
        
        <view class="list">
            <view class="item" 
                  v-for="item in list" 
                  :key="item.id"
                  :class="{ unread: item.isRead === 0 }"
                  @click="viewDetail(item)">
                <view class="item-icon">
                    <text>{{ getTypeIcon(item.type) }}</text>
                </view>
                <view class="item-content">
                    <view class="item-title">{{ item.title }}</view>
                    <view class="item-desc">{{ getShortContent(item.content) }}</view>
                    <view class="item-time">{{ formatTime(item.createTime) }}</view>
                </view>
                <view class="item-status">
                    <view class="dot" v-if="item.isRead === 0"></view>
                </view>
            </view>
            
            <view class="empty" v-if="list.length === 0">
                <text>暂无通知</text>
            </view>
        </view>
        
        <!-- 详情弹窗 -->
        <view class="detail-modal-mask" v-if="showDetail" @click="showDetail = false">
            <view class="detail-modal" @click.stop>
                <view class="modal-header">
                    <view class="modal-header-left">
                        <text class="modal-icon">⚠️</text>
                        <text class="modal-title">{{ currentDetail?.title }}</text>
                    </view>
                    <text class="modal-close" @click="showDetail = false">✕</text>
                </view>
                <view class="modal-body">
                    <text class="modal-time">{{ formatTime(currentDetail?.createTime) }}</text>
                    <view class="modal-divider"></view>
                    <text class="modal-content">{{ currentDetail?.content }}</text>
                    
                    <!-- 违规详情（仅违规通知显示） -->
                    <view v-if="currentDetail?.type === 1 && extraData" class="modal-extra">
                        <view class="extra-title">📋 违规详情（共 {{ extraData.totalViolations || 0 }} 条记录）</view>
                        
                        <!-- 违规记录列表 -->
                        <view class="violation-list">
                            <view class="violation-item" 
                                  v-for="(violation, index) in extraData.allViolations" 
                                  :key="violation.id || index">
                                <view class="violation-index">#{{ index + 1 }}</view>
                                <view class="violation-content">
                                    <view class="violation-text">
                                        <text class="violation-label">消息内容：</text>
                                        <text class="violation-value">{{ violation.content || '无' }}</text>
                                    </view>
                                    <view class="violation-tags">
                                        <text class="violation-label">敏感词：</text>
                                        <text class="violation-word" 
                                              v-for="word in (violation.matchedWords || '').split(',')" 
                                              :key="word">
                                            {{ word }}
                                        </text>
                                    </view>
                                    <view class="violation-meta">
                                        <text class="violation-label">风险：</text>
                                        <text class="violation-risk" :style="{ color: getRiskColor(violation.riskLevel) }">
                                            {{ violation.riskText || '未知' }}
                                        </text>
                                        <text class="violation-label">| 时间：</text>
                                        <text class="violation-time">{{ formatTime(violation.createTime) }}</text>
                                    </view>
                                </view>
                            </view>
                        </view>
                    </view>
                </view>
                <view class="modal-footer">
                    <view class="modal-btn" @click="showDetail = false">我知道了</view>
                </view>
            </view>
        </view>
    </view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../api/notification'

const list = ref([])
const loading = ref(false)
const showDetail = ref(false)
const currentDetail = ref(null)
const extraData = ref(null)

const hasUnread = computed(() => {
    return list.value.some(item => item.isRead === 0)
})

// 获取简短内容（用于列表显示）
const getShortContent = (content) => {
    if (!content) return ''
    if (content.length > 30) {
        return content.substring(0, 30) + '...'
    }
    return content
}

// 自定义时间格式化
const formatTime = (dateTime) => {
    if (!dateTime) return ''
    const date = new Date(dateTime)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const loadData = async () => {
    loading.value = true
    try {
        const res = await getNotifications()
        list.value = res.data || []
    } catch (error) {
        console.error('加载通知失败', error)
        uni.showToast({ title: '加载失败', icon: 'none' })
    } finally {
        loading.value = false
    }
}

const getTypeIcon = (type) => {
    const map = { 1: '⚠️', 2: '📢', 3: '📦' }
    return map[type] || '📋'
}

const getRiskColor = (level) => {
    const map = { 1: '#E6A23C', 2: '#F56C6C', 3: '#F56C6C' }
    return map[level] || '#909399'
}

const viewDetail = async (item) => {
    // 标记为已读
    if (item.isRead === 0) {
        try {
            await markNotificationRead(item.id)
            item.isRead = 1
            const unreadCount = list.value.filter(i => i.isRead === 0).length
            uni.$emit('updateUnreadCount', unreadCount)
        } catch (error) {
            console.error('标记已读失败', error)
        }
    }
    
    // 显示详情弹窗
    currentDetail.value = item
    
    // 解析 extraData
    if (item.extraData) {
        try {
            extraData.value = typeof item.extraData === 'string' 
                ? JSON.parse(item.extraData) 
                : item.extraData
        } catch (e) {
            console.error('解析扩展数据失败', e)
            extraData.value = null
        }
    } else {
        extraData.value = null
    }
    
    showDetail.value = true
}

const markAllRead = async () => {
    try {
        await markAllNotificationsRead()
        list.value.forEach(item => item.isRead = 1)
        uni.$emit('updateUnreadCount', 0)
        uni.showToast({ title: '全部已读', icon: 'success' })
    } catch (error) {
        console.error('标记全部已读失败', error)
        uni.showToast({ title: '操作失败', icon: 'none' })
    }
}

onMounted(() => {
    loadData()
})
</script>

<style scoped>
.notification-page {
    min-height: 100vh;
    background: #f5f5f5;
    padding: 20rpx 30rpx;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20rpx 0;
}

.title {
    font-size: 36rpx;
    font-weight: bold;
}

.mark-all {
    font-size: 26rpx;
    color: #409EFF;
    padding: 10rpx 20rpx;
}

.mark-all:active {
    opacity: 0.7;
}

.list {
    background: #fff;
    border-radius: 16rpx;
    overflow: hidden;
}

.item {
    display: flex;
    padding: 30rpx;
    border-bottom: 1rpx solid #f0f0f0;
    align-items: flex-start;
    gap: 20rpx;
}

.item.unread {
    background: #f8f9ff;
}

.item:active {
    background: #f0f0f0;
}

.item-icon {
    font-size: 40rpx;
    width: 60rpx;
    flex-shrink: 0;
    text-align: center;
}

.item-content {
    flex: 1;
    min-width: 0;
}

.item-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
}

.item-desc {
    font-size: 26rpx;
    color: #666;
    margin-top: 8rpx;
    line-height: 1.5;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    white-space: pre-line;
}

.item-time {
    font-size: 22rpx;
    color: #999;
    margin-top: 12rpx;
}

.item-status {
    flex-shrink: 0;
    padding-top: 4rpx;
}

.dot {
    width: 16rpx;
    height: 16rpx;
    border-radius: 50%;
    background: #FF4D4F;
}

.empty {
    text-align: center;
    padding: 100rpx 0;
    color: #999;
    font-size: 28rpx;
}

/* ========== 详情弹窗样式 ========== */
.detail-modal-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999;
}

.detail-modal {
    width: 90%;
    max-height: 85vh;
    background: #fff;
    border-radius: 24rpx;
    overflow: hidden;
    animation: modalFadeIn 0.3s ease;
}

@keyframes modalFadeIn {
    from { transform: scale(0.9); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx 30rpx 20rpx;
    border-bottom: 2rpx solid #f0f0f0;
}

.modal-header-left {
    display: flex;
    align-items: center;
    gap: 16rpx;
    flex: 1;
    min-width: 0;
}

.modal-icon {
    font-size: 40rpx;
}

.modal-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
    flex: 1;
}

.modal-close {
    font-size: 40rpx;
    color: #999;
    padding: 0 10rpx;
}

.modal-close:active {
    opacity: 0.5;
}

.modal-body {
    padding: 30rpx;
    max-height: 60vh;
    overflow-y: auto;
}

.modal-time {
    font-size: 24rpx;
    color: #999;
}

.modal-divider {
    height: 2rpx;
    background: #f0f0f0;
    margin: 16rpx 0 20rpx;
}

.modal-content {
    font-size: 28rpx;
    color: #333;
    line-height: 1.8;
    white-space: pre-line;
}

/* 违规详情 */
.modal-extra {
    margin-top: 24rpx;
    padding-top: 20rpx;
    border-top: 2rpx solid #f0f0f0;
}

.extra-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 16rpx;
}

/* 违规记录列表 */
.violation-list {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
}

.violation-item {
    display: flex;
    gap: 16rpx;
    padding: 16rpx;
    background: #f8f9fa;
    border-radius: 12rpx;
    border-left: 4rpx solid #FF6B35;
}

.violation-index {
    font-size: 24rpx;
    color: #999;
    font-weight: 600;
    flex-shrink: 0;
    width: 50rpx;
}

.violation-content {
    flex: 1;
    min-width: 0;
}

.violation-text {
    font-size: 26rpx;
    color: #333;
    line-height: 1.6;
    margin-bottom: 6rpx;
}

.violation-tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6rpx;
    margin-bottom: 6rpx;
}

.violation-word {
    font-size: 22rpx;
    background: #FF4D4F;
    color: #fff;
    padding: 2rpx 12rpx;
    border-radius: 20rpx;
}

.violation-meta {
    font-size: 22rpx;
    color: #999;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4rpx;
}

.violation-label {
    color: #999;
    font-size: 24rpx;
    flex-shrink: 0;
}

.violation-value {
    color: #333;
    font-size: 24rpx;
    word-break: break-all;
}

.violation-risk {
    font-weight: 600;
    font-size: 24rpx;
}

.violation-time {
    font-size: 22rpx;
    color: #999;
}

.modal-footer {
    padding: 20rpx 30rpx 30rpx;
    border-top: 2rpx solid #f0f0f0;
}

.modal-btn {
    width: 100%;
    text-align: center;
    padding: 20rpx 0;
    background: linear-gradient(135deg, #FF6B35, #FF8C42);
    color: #fff;
    border-radius: 40rpx;
    font-size: 28rpx;
    font-weight: 500;
}

.modal-btn:active {
    opacity: 0.8;
}
</style>