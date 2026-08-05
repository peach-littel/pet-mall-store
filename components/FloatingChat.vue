<template>
    <view class="floating-chat" v-if="show">
        <view class="unread-dot" v-if="unreadCount > 0">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
        </view>
        <view class="chat-btn" @click="goToChatList">
            <text class="chat-icon">💬</text>
        </view>
    </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getUnreadCount } from '@/api/chat'
import { getWebSocketManager } from '@/utils/websocket'

const show = ref(true)
const unreadCount = ref(0)
const userId = ref(0)
const wsManager = getWebSocketManager()

const getUserId = () => {
    const userInfo = uni.getStorageSync('userInfo') || {}
    userId.value = userInfo.id || 1
    return userId.value
}

const loadUnreadCount = async () => {
    try {
        const res = await getUnreadCount(getUserId())
        unreadCount.value = res.data || 0
    } catch (error) {
        console.error('获取未读消息数失败', error)
    }
}

const goToChatList = () => {
    uni.navigateTo({
        url: '/pages/chat/list'
    })
}

const handleWebSocketMessage = (data) => {
    loadUnreadCount()
}

onMounted(() => {
    loadUnreadCount()
    wsManager.connect(getUserId())
    wsManager.on('message', handleWebSocketMessage)
})

onUnmounted(() => {
    wsManager.off('message', handleWebSocketMessage)
})
</script>

<style scoped>
.floating-chat {
    position: fixed;
    bottom: 200rpx;
    right: 40rpx;
    z-index: 999;
}

.chat-btn {
    width: 110rpx;
    height: 110rpx;
    border-radius: 50%;
    background: linear-gradient(135deg, #FF6B35, #FF4500);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 8rpx 30rpx rgba(255, 107, 53, 0.4);
}

.chat-icon {
    font-size: 52rpx;
    color: #fff;
}

.unread-dot {
    position: absolute;
    top: -10rpx;
    right: -10rpx;
    min-width: 36rpx;
    height: 36rpx;
    padding: 0 10rpx;
    background-color: #FF6B35;
    color: #fff;
    font-size: 20rpx;
    border-radius: 18rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    border: 2rpx solid #fff;
}
</style>