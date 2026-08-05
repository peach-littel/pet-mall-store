// utils/websocket.js
import { WS_URL } from '@/config'

/**
 * WebSocket 连接管理
 * 用于小程序端实时聊天
 */

class WebSocketManager {
    constructor() {
        this.socketTask = null
        this.isConnected = false
        this.reconnectTimer = null
        this.heartbeatTimer = null
        this.messageHandlers = {}
        this.userId = null
        this.reconnectAttempts = 0
        this.maxReconnectAttempts = 5
        this.isConnecting = false  //防止重复连接
    }

    /**
     * 初始化连接
     */
    connect(userId) {
        if (!userId) {
            console.error('WebSocket: userId 不能为空')
            return
        }

        // 如果正在连接中，不重复连接
        if (this.isConnecting) {
            // console.log('WebSocket 正在连接中，跳过')
            return
        }

        // 如果已经连接且是同一个用户，不重复连接
        if (this.isConnected && this.userId === userId) {
            // console.log('WebSocket 已连接，跳过')
            return
        }

        // 如果已连接但用户不同，先断开
        if (this.isConnected && this.userId !== userId) {
            this.disconnect()
        }

        this.userId = userId
        this.isConnecting = true
        this.reconnectAttempts = 0

        // 如果已有连接，先断开
        if (this.socketTask) {
            this.disconnect()
        }

        // ✅ 修改：从配置读取 WS_URL，不再硬编码
        const wsUrl = WS_URL + '?userId=' + userId
        // console.log('WebSocket 连接: ' + wsUrl)

        this.socketTask = uni.connectSocket({
            url: wsUrl,
            success: () => {
                // console.log('WebSocket 连接创建成功')
            },
            fail: (err) => {
                console.error('WebSocket 连接创建失败:', err)
                this.isConnecting = false
                this.handleReconnect()
            }
        })

        this.socketTask.onOpen(this.onOpen.bind(this))
        this.socketTask.onMessage(this.onMessage.bind(this))
        this.socketTask.onClose(this.onClose.bind(this))
        this.socketTask.onError(this.onError.bind(this))
    }

    /**
     * 连接成功回调
     */
    onOpen() {
        // console.log('WebSocket 连接成功')
        this.isConnected = true
        this.isConnecting = false
        this.reconnectAttempts = 0
        
        this.startHeartbeat()
        this.emit('connected')
    }

    /**
     * 收到消息回调
     */
    onMessage(res) {
        try {
            const data = JSON.parse(res.data)
            // console.log('WebSocket 收到消息:', data)
            
            if (data.action === 'pong') {
                return
            }
            
            this.emit('message', data)
        } catch (e) {
            console.error('WebSocket 消息解析失败:', e)
        }
    }

    /**
     * 连接关闭回调
     */
    onClose() {
        // console.log('WebSocket 连接关闭')
        this.isConnected = false
        this.isConnecting = false
        this.stopHeartbeat()
        this.emit('disconnected')
        this.handleReconnect()
    }

    /**
     * 连接错误回调
     */
    onError(err) {
        // console.error('WebSocket 错误:', err)
        this.isConnected = false
        this.isConnecting = false
        this.stopHeartbeat()
        this.emit('error', err)
    }

    /**
     * 发送消息
     */
    sendMessage(data) {
        if (!this.isConnected || !this.socketTask) {
            // console.warn('WebSocket 未连接，消息将存储为离线消息')
            this.storeOfflineMessage(data)
            return false
        }

        try {
            const message = JSON.stringify({
                action: 'send',
                data: data
            })
            this.socketTask.send({
                data: message,
                success: () => {
                    console.log('WebSocket 发送成功:', data)
                },
                fail: (err) => {
                    console.error('WebSocket 发送失败:', err)
                }
            })
            return true
        } catch (e) {
            // console.error('WebSocket 发送失败:', e)
            return false
        }
    }

    /**
     * 标记消息已读
     */
    markAsRead(sessionId) {
        if (!this.isConnected || !this.socketTask) {
            return
        }

        try {
            const message = JSON.stringify({
                action: 'read',
                sessionId: sessionId
            })
            this.socketTask.send({
                data: message,
                success: () => {
                    console.log(sessionId)
                }
            })
        } catch (e) {
            console.error('标记已读发送失败:', e)
        }
    }

    /**
     * 发送心跳
     */
    sendHeartbeat() {
        if (!this.isConnected || !this.socketTask) {
            return
        }

        try {
            this.socketTask.send({
                data: JSON.stringify({ action: 'heartbeat' })
            })
        } catch (e) {
            console.error('心跳发送失败:', e)
        }
    }

    /**
     * 启动心跳
     */
    startHeartbeat() {
        this.stopHeartbeat()
        this.heartbeatTimer = setInterval(() => {
            this.sendHeartbeat()
        }, 30000)
    }

    /**
     * 停止心跳
     */
    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer)
            this.heartbeatTimer = null
        }
    }

    /**
     * 重连
     */
    handleReconnect() {
        // 如果已经连接，不重连
        if (this.isConnected) {
            return
        }

        // 如果正在连接中，不重连
        if (this.isConnecting) {
            return
        }

        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.log('WebSocket 重连次数已达上限')
            return
        }

        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
        }

        const delay = Math.min(3000 * Math.pow(2, this.reconnectAttempts), 30000)
        console.log(`WebSocket 将在 ${delay}ms 后重连 (第 ${this.reconnectAttempts + 1} 次)`)

        this.reconnectTimer = setTimeout(() => {
            this.reconnectAttempts++
            if (this.userId) {
                this.connect(this.userId)
            }
        }, delay)
    }

    /**
     * 断开连接
     */
    disconnect() {
        // 如果已经断开，不重复操作
        if (!this.socketTask && !this.isConnected) {
            return
        }

        this.stopHeartbeat()
        
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
            this.reconnectTimer = null
        }

        // 重置重连次数
        this.reconnectAttempts = 0

        if (this.socketTask) {
            try {
                // 移除所有监听，避免触发 onClose 重连
                this.socketTask.onOpen(() => {})
                this.socketTask.onMessage(() => {})
                this.socketTask.onClose(() => {})
                this.socketTask.onError(() => {})
                
                this.socketTask.close({
                    code: 1000,  // 正常关闭码
                    reason: '正常关闭',
                    success: () => {
                        console.log('WebSocket 主动断开成功')
                    },
                    fail: (err) => {
                        console.error('WebSocket 断开失败:', err)
                    }
                })
            } catch (e) {
                console.error('WebSocket 断开失败:', e)
            }
            this.socketTask = null
        }
        
        this.isConnected = false
        this.isConnecting = false
    }

    /**
     * 注册事件监听
     */
    on(event, handler) {
        if (!this.messageHandlers[event]) {
            this.messageHandlers[event] = []
        }
        this.messageHandlers[event].push(handler)
    }

    /**
     * 移除事件监听
     */
    off(event, handler) {
        if (this.messageHandlers[event]) {
            const index = this.messageHandlers[event].indexOf(handler)
            if (index !== -1) {
                this.messageHandlers[event].splice(index, 1)
            }
        }
    }

    /**
     * 触发事件
     */
    emit(event, data) {
        if (this.messageHandlers[event]) {
            this.messageHandlers[event].forEach(handler => {
                try {
                    handler(data)
                } catch (e) {
                    console.error('事件处理错误:', e)
                }
            })
        }
    }

    /**
     * 存储离线消息
     */
    storeOfflineMessage(data) {
        const offlineMessages = uni.getStorageSync('offline_messages') || []
        offlineMessages.push({
            ...data,
            timestamp: Date.now()
        })
        if (offlineMessages.length > 100) {
            offlineMessages.splice(0, offlineMessages.length - 100)
        }
        uni.setStorageSync('offline_messages', offlineMessages)
    }

    /**
     * 获取并清除离线消息
     */
    getOfflineMessages() {
        const messages = uni.getStorageSync('offline_messages') || []
        uni.removeStorageSync('offline_messages')
        return messages
    }

    /**
     * 发送离线消息
     */
    sendOfflineMessages() {
        const messages = this.getOfflineMessages()
        if (messages.length === 0) {
            return
        }

        console.log(`发送 ${messages.length} 条离线消息`)
        messages.forEach(msg => {
            this.sendMessage(msg)
        })
    }
}

// 单例模式
let instance = null

export function getWebSocketManager() {
    if (!instance) {
        instance = new WebSocketManager()
    }
    return instance
}

export default {
    getWebSocketManager
}