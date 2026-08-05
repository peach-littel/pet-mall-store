<script>
import { getWebSocketManager } from '@/utils/websocket'

export default {
  onLaunch: function() {
    // console.log('App Launch')
    
    // 初始化 WebSocket 连接
    this.initWebSocket()
    
    // 监听用户登录状态变化
    this.initAppListeners()
  },
  onShow: function() {
    console.log('App Show')
    
    // 每次显示时检查 WebSocket 连接状态
    this.checkWebSocketConnection()
  },
  onHide: function() {
    console.log('App Hide')
  },
  methods: {
    /**
     * 初始化 WebSocket 连接
     */
    initWebSocket() {
      try {
        // 获取用户信息
        const userInfo = uni.getStorageSync('userInfo')
        if (userInfo && userInfo.id) {
          const wsManager = getWebSocketManager()
          wsManager.connect(userInfo.id)
          // console.log('WebSocket 已初始化，用户ID:', userInfo.id)
        } else {
          // console.log('用户未登录，跳过 WebSocket 初始化')
        }
      } catch (error) {
        console.error('WebSocket 初始化失败:', error)
      }
    },
    
    /**
     * 检查 WebSocket 连接状态
     */
    checkWebSocketConnection() {
      try {
        const userInfo = uni.getStorageSync('userInfo')
        if (userInfo && userInfo.id) {
          const wsManager = getWebSocketManager()
          // 如果未连接，尝试重新连接
          if (!wsManager.isConnected) {
            wsManager.connect(userInfo.id)
            // console.log('WebSocket 重新连接中...')
          }
        }
      } catch (error) {
        console.error('检查 WebSocket 连接失败:', error)
      }
    },
    
    /**
     * 初始化应用事件监听
     */
    initAppListeners() {
      // 监听用户登录成功事件
      uni.$on('userLogin', (data) => {
        // console.log('用户登录成功，初始化 WebSocket', data)
        if (data && data.userId) {
          const wsManager = getWebSocketManager()
          wsManager.connect(data.userId)
        }
      })
      
      // 监听用户登出事件
      uni.$on('userLogout', () => {
        // console.log('用户登出，断开 WebSocket')
        const wsManager = getWebSocketManager()
        wsManager.disconnect()
      })
      
      // 监听用户信息更新
      uni.$on('userInfoUpdate', (data) => {
        // console.log('用户信息更新', data)
        if (data && data.id) {
          const wsManager = getWebSocketManager()
          // 如果当前连接的用户ID与更新后的不同，重新连接
          if (wsManager.userId !== data.id) {
            wsManager.connect(data.id)
          }
        }
      })
      
      // 监听 App 进入后台
      uni.onAppHide(() => {
        // console.log('App 进入后台')
        // 可以在这里暂停一些操作
      })
      
      // 监听 App 进入前台
      uni.onAppShow(() => {
        // console.log('App 进入前台')
        // 重新检查 WebSocket 连接
        this.checkWebSocketConnection()
      })
    }
  }
}
</script>

<style>
/* 全局样式 */
page {
  background-color: #F5F5F5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.container {
  padding: 20rpx;
}

.btn-primary {
  background: linear-gradient(135deg, #FF6B35, #FF8C42);
  color: white;
  border-radius: 60rpx;
  font-size: 28rpx;
  padding: 24rpx 0;
  text-align: center;
}

.card {
  background-color: white;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
}

.price {
  color: #FF6B35;
  font-weight: bold;
}

.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/*  聊天相关全局样式  */

/* 消息气泡动画 */
.msg-bubble {
  animation: msgFadeIn 0.3s ease-in;
}

@keyframes msgFadeIn {
  from {
    opacity: 0;
    transform: translateY(20rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 悬浮按钮脉冲动画 */
.floating-chat .chat-btn {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    box-shadow: 0 8rpx 30rpx rgba(255, 107, 53, 0.4);
  }
  50% {
    box-shadow: 0 8rpx 50rpx rgba(255, 107, 53, 0.6);
  }
  100% {
    box-shadow: 0 8rpx 30rpx rgba(255, 107, 53, 0.4);
  }
}

/* 未读消息红点闪烁 */
.unread-dot {
  animation: dotPulse 1.5s ease-in-out infinite;
}

@keyframes dotPulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

/* 滚动条美化 */
::-webkit-scrollbar {
  width: 4rpx;
  height: 4rpx;
}

::-webkit-scrollbar-thumb {
  background-color: #ccc;
  border-radius: 4rpx;
}

::-webkit-scrollbar-track {
  background-color: transparent;
}
</style>