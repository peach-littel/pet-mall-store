<template>
	<view class="chat-list-page">
		<!-- 会话列表 -->
		<view class="session-list" v-if="sessions.length > 0">
			<view class="session-item-wrapper" v-for="item in sessions" :key="item.sessionId">
				<!-- 左滑删除按钮（右侧隐藏） -->
				<view class="delete-btn" @click="deleteSession(item)">
					<text class="delete-icon">🗑️</text>
					<text class="delete-text">删除</text>
				</view>
				
				<!-- 会话主体（可滑动） -->
				<view 
					class="session-item" 
					@click="goToChat(item)"
					@touchstart="onTouchStart($event, item.sessionId)"
					@touchmove="onTouchMove($event, item.sessionId)"
					@touchend="onTouchEnd($event, item.sessionId)"
					:style="{ transform: 'translateX(' + (getOffset(item.sessionId) || 0) + 'px)' }"
				>
					<view class="session-avatar">
						<image :src="getPartnerAvatar(item)" mode="aspectFill" class="avatar-img" />
						<view class="unread-badge" 
						      :class="{ 
						          single: item.unreadCount === 1, 
						          many: item.unreadCount > 99 
						      }" 
						      v-if="item.unreadCount > 0">
						    {{ item.unreadCount > 99 ? '99+' : item.unreadCount }}
						</view>
						<!-- 在线状态装饰 -->
						<view class="online-dot" v-if="item.isOnline"></view>
					</view>
					<view class="session-content">
						<view class="session-top">
							<text class="session-name">{{ getPartnerDisplayName(item) }}</text>
							<text class="session-time">{{ formatTime(item.lastMessageTime) }}</text>
						</view>
						<view class="session-bottom">
							<text class="session-last-msg">{{ getLastMessageText(item) }}</text>
							<!-- 已读/未读状态 -->
							<!-- <text class="read-status" v-if="item.lastMessage && item.lastMessageFrom !== userId">
								{{ item.isRead ? '已读' : '未读' }}
							</text> -->
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view class="empty-state" v-else>
			<view class="empty-icon-wrap">
				<text class="empty-icon">💬</text>
			</view>
			<text class="empty-text">暂无消息</text>
			<text class="empty-desc">去浏览商品，联系商家吧</text>
		</view>
	</view>
</template>

<script setup>
	import { ref, reactive } from 'vue'
	import { onShow, onUnload } from '@dcloudio/uni-app'
	import { getSessionList, markAsRead, createSession } from '@/api/chat'
	import { getWebSocketManager } from '@/utils/websocket'
	import request from '@/utils/request'

	const sessions = ref([])
	const userId = ref(0)
	const wsManager = getWebSocketManager()

	//  左滑删除状态 
	const swipeOffsets = reactive({})
	const startX = ref(0)
	const currentSessionId = ref('')
	const isSwiping = ref(false)
	const DELETE_WIDTH = 160 // 删除按钮宽度（rpx换算为px约80px）

	const getUserId = () => {
	    const info = wx.getStorageSync('userInfo')
	    let userInfo = {}
	    try {
	        userInfo = info ? (typeof info === 'string' ? JSON.parse(info) : info) : {}
	    } catch (e) {
	        userInfo = {}
	    }
	    userId.value = userInfo.id || 0
	    return userId.value
	}

	const getOffset = (sessionId) => {
		return swipeOffsets[sessionId] || 0
	}

	//  触摸事件 - 左滑 
	const onTouchStart = (e, sessionId) => {
		if (isSwiping.value) {
			resetAllSwipes()
		}
		const touch = e.touches[0]
		startX.value = touch.clientX
		currentSessionId.value = sessionId
		isSwiping.value = false
	}

	const onTouchMove = (e, sessionId) => {
		const touch = e.touches[0]
		const diff = startX.value - touch.clientX
		
		if (Math.abs(diff) < 10) return
		
		isSwiping.value = true
		
		if (diff > 0) {
			const offset = Math.min(diff, DELETE_WIDTH)
			swipeOffsets[sessionId] = -offset
		} else {
			if (swipeOffsets[sessionId] && swipeOffsets[sessionId] < 0) {
				const offset = Math.max(diff, 0)
				swipeOffsets[sessionId] = offset
			}
		}
	}

	const onTouchEnd = (e, sessionId) => {
		const offset = swipeOffsets[sessionId] || 0
		
		if (Math.abs(offset) > DELETE_WIDTH * 0.4) {
			swipeOffsets[sessionId] = -DELETE_WIDTH
		} else {
			swipeOffsets[sessionId] = 0
		}
		
		setTimeout(() => {
			isSwiping.value = false
		}, 100)
	}

	const resetAllSwipes = () => {
		Object.keys(swipeOffsets).forEach(key => {
			swipeOffsets[key] = 0
		})
	}
	
	const deleteSession = async (item) => {
		uni.showModal({
			title: '提示',
			content: '确定要删除该会话吗？删除后将清空聊天记录',
			confirmColor: '#FF3B30',
			success: async (res) => {
				if (res.confirm) {
					try {
						uni.showLoading({ title: '删除中...', mask: true })
						
						const result = await request({
							url: `/chat/session/delete/${item.sessionId}`,
							method: 'DELETE'
						})
						
						uni.hideLoading()
						
						if (result.code === 200) {
							uni.showToast({ title: '已删除', icon: 'success' })
							sessions.value = sessions.value.filter(s => s.sessionId !== item.sessionId)
							delete swipeOffsets[item.sessionId]
						} else {
							uni.showToast({ title: result.msg || '删除失败', icon: 'none' })
						}
					} catch (error) {
						uni.hideLoading()
						uni.showToast({ 
							title: error.msg || error.message || '删除失败', 
							icon: 'none' 
						})
					}
				}
			}
		})
	}

	const loadSessions = async () => {
	    try {
	        const currentUserId = getUserId()
	        if (!currentUserId || currentUserId === 0) {
	            sessions.value = []
	            return
	        }
	        
	        const res = await getSessionList(currentUserId)
	        const allSessions = res.data || []
	        
	        const filteredSessions = allSessions.filter(s => {
	            const match = s.sessionId.match(/user_(\d+)_merchant_(\d+)/)
	            if (match) {
	                const userId = parseInt(match[1])
	                const merchantId = parseInt(match[2])
	                return userId === currentUserId || merchantId === currentUserId
	            }
	            return false
	        })
	        
	        sessions.value = filteredSessions
	    } catch (error) {
	        console.error('加载会话列表失败', error)
	        sessions.value = []
	    }
	}

	const formatTime = (timeStr) => {
	    if (!timeStr) return ''
	    
	    const date = new Date(timeStr)
	    if (isNaN(date.getTime())) return ''
	    
	    const pad = n => n < 10 ? '0' + n : '' + n
	    
	    const year = date.getFullYear()
	    const month = pad(date.getMonth() + 1)
	    const day = pad(date.getDate())
	    const hours = pad(date.getHours())
	    const minutes = pad(date.getMinutes())
	    
	    return year + '/' + month + '/' + day + ' ' + hours + ':' + minutes
	}

	const getLastMessageText = (item) => {
	    if (!item.lastMessage) return ''
	    
	    if (item.lastMessage.startsWith('[订单]') || 
	        item.lastMessage.startsWith('[商品]') || 
	        item.lastMessage.startsWith('[图片]') || 
	        item.lastMessage.startsWith('[视频]')) {
	        return item.lastMessage
	    }
	    
	    if (item.lastMessageType === 4) {
	        return '[订单] ' + item.lastMessage
	    } else if (item.lastMessageType === 5) {
	        return '[商品] ' + item.lastMessage
	    } else if (item.lastMessageType === 2) {
	        return '[图片]'
	    } else if (item.lastMessageType === 3) {
	        return '[视频]'
	    }
	    return item.lastMessage
	}

	const getPartnerDisplayName = (item) => {
		if (item.partnerShopName) {
			return item.partnerShopName
		}
		return item.partnerName || '用户'
	}

	const getPartnerAvatar = (item) => {
		let avatar = item.partnerShopAvatar || item.partnerAvatar || '/static/default-shop.png'
		if (avatar && avatar.includes('localhost')) {
			avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
		}
		return avatar
	}

	const goToChat = async (item) => {
		if (isSwiping.value) {
			if (item.sessionId) {
				swipeOffsets[item.sessionId] = 0
			}
			return
		}
		
		if (swipeOffsets[item.sessionId] && swipeOffsets[item.sessionId] < 0) {
			swipeOffsets[item.sessionId] = 0
			return
		}
		
		let avatar = item.partnerShopAvatar || item.partnerAvatar || ''
		if (avatar && avatar.includes('localhost')) {
			avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
		}
		
		const displayName = item.partnerShopName || item.partnerName || '商家'
		
		uni.navigateTo({
			url: `/pages/chat/detail?partnerId=${item.partnerId}&partnerName=${encodeURIComponent(displayName)}&partnerAvatar=${encodeURIComponent(avatar)}`
		})
	}

	const handleWebSocketMessage = (data) => {
		loadSessions()
	}

	onShow(() => {
	    loadSessions()
	    const currentUserId = getUserId()
	    if (currentUserId && currentUserId !== 0) {
	        if (!wsManager.isConnected) {
	            wsManager.connect(currentUserId)
	        }
	    }
	})

	onUnload(() => {})
</script>

<style scoped>
	/* ============================================
	   全局
	   ============================================ */
	.chat-list-page {
		min-height: 100vh;
		background: #f5f5f7;
		padding-top: 12rpx;
	}

	.session-list {
		padding: 0 20rpx;
	}

	/* ============================================
	   左滑删除
	   ============================================ */
	.session-item-wrapper {
		position: relative;
		overflow: hidden;
		border-radius: 16rpx;
		margin-bottom: 12rpx;
	}

	.delete-btn {
		position: absolute;
		right: 0;
		top: 0;
		bottom: 0;
		width: 160rpx;
		background: #ff3b30;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		color: #fff;
		border-radius: 0 16rpx 16rpx 0;
	}

	.delete-icon {
		font-size: 32rpx;
	}

	.delete-text {
		font-size: 22rpx;
		margin-top: 4rpx;
		font-weight: 500;
	}

	/* ============================================
	   会话卡片
	   ============================================ */
	.session-item {
		display: flex;
		align-items: center;
		padding: 22rpx 20rpx;
		background: #ffffff;
		border-radius: 16rpx;
		transition: transform 0.3s ease;
		position: relative;
		z-index: 2;
		will-change: transform;
		min-height: 112rpx;
	}

	.session-item:active {
		background: #f5f5f7;
	}

	/* ============================================
	   头像
	   ============================================ */
	.session-avatar {
		position: relative;
		width: 96rpx;
		height: 96rpx;
		flex-shrink: 0;
	}

	.avatar-img {
		width: 96rpx;
		height: 96rpx;
		border-radius: 50%;
		background: #e8e8ed;
	}

	/* 在线状态 - 小绿点 */
	.online-dot {
		position: absolute;
		bottom: 2rpx;
		right: 2rpx;
		width: 18rpx;
		height: 18rpx;
		background: #34c759;
		border-radius: 50%;
		border: 3rpx solid #fff;
		box-shadow: 0 2rpx 8rpx rgba(52, 199, 89, 0.3);
	}

	/* 未读角标 */
	.unread-badge {
		position: absolute;
		top: -4rpx;
		right: -4rpx;
		min-width: 34rpx;
		height: 34rpx;
		padding: 0 8rpx;
		background: #ff3b30;
		color: #fff;
		font-size: 20rpx;
		font-weight: 700;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 3rpx solid #fff;
		line-height: 1;
		box-sizing: border-box;
	}

	.unread-badge.single {
		min-width: 24rpx;
		height: 24rpx;
		padding: 0;
		font-size: 0;
	}

	.unread-badge.many {
		min-width: 40rpx;
		height: 34rpx;
		padding: 0 10rpx;
		font-size: 18rpx;
		border-radius: 17rpx;
	}

	/* ============================================
	   内容
	   ============================================ */
	.session-content {
		flex: 1;
		margin-left: 20rpx;
		overflow: hidden;
		min-width: 0;
	}

	.session-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		width: 100%;
	}

	.session-name {
		font-size: 28rpx;
		font-weight: 500;
		color: #1c1c1e;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.session-time {
		font-size: 20rpx;
		color: #aeaeb2;
		flex-shrink: 0;
		margin-left: 16rpx;
		white-space: nowrap;
	}

	.session-bottom {
		display: flex;
		align-items: center;
		margin-top: 8rpx;
		gap: 12rpx;
	}

	.session-last-msg {
		font-size: 24rpx;
		color: #8e8e93;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		flex: 1;
	}

	.read-status {
		font-size: 18rpx;
		color: #aeaeb2;
		flex-shrink: 0;
		background: #f0f0f2;
		padding: 2rpx 14rpx;
		border-radius: 30rpx;
	}

	/* ============================================
	   空状态
	   ============================================ */
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding-top: 240rpx;
	}

	.empty-icon-wrap {
		width: 144rpx;
		height: 144rpx;
		background: #f0f0f2;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 28rpx;
	}

	.empty-icon {
		font-size: 72rpx;
		opacity: 0.5;
	}

	.empty-text {
		font-size: 30rpx;
		font-weight: 500;
		color: #333;
	}

	.empty-desc {
		font-size: 22rpx;
		color: #aeaeb2;
		margin-top: 10rpx;
	}
</style>