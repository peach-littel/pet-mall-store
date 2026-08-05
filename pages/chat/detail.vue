<template>
	<view class="chat-page">
		<!-- 消息列表 -->
		<scroll-view class="message-list" scroll-y :scroll-top="scrollTop" @scrolltoupper="loadMoreMessages"
			:scroll-with-animation="false">
			<view v-if="loading" class="loading-tip">加载中...</view>
			<view v-if="!hasMore && messages.length > 0" class="loading-tip">—— 没有更多消息 ——</view>
			<view class="msg-item" v-for="(msg, idx) in messages" :key="msg.id || idx"
				:class="{ own: isOwnMessage(msg) }" @longpress="showActionSheet(msg, idx)">
				<view class="msg-time" v-if="shouldShowTime(idx)">{{ formatTime(msg.createdAt) }}</view>

				<!--  已撤回消息 - 微信风格（居中显示，无头像）  -->
				<view v-if="msg.isRecalled" class="recall-wrapper">
					<text class="recall-text">{{ isOwnMessage(msg) ? '你撤回了一条消息' : '对方撤回了一条消息' }}</text>
				</view>

				<!--  正常消息  -->
				<view v-else class="msg-wrapper">
					<image :src="getAvatar(msg)" class="msg-avatar" mode="aspectFill" />

					<!-- 发送状态指示器 -->
					<view class="msg-status" v-if="isOwnMessage(msg) && msg.isTemp && !msg.isRecalled">
						<view class="loading-circle" v-if="!msg.sendFailed"></view>
						<view class="send-failed" v-else @click="resendMessage(msg, idx)">
							<text class="failed-icon">⚠️</text>
						</view>
					</view>

					<view class="msg-bubble" :class="{
					    'bubble-text': msg.messageType === 1,
					    'bubble-image': msg.messageType === 2,
					    'bubble-video': msg.messageType === 3,
					    'bubble-card': msg.messageType === 4 || msg.messageType === 5,
					    'msg-sending': isOwnMessage(msg) && msg.isTemp && !msg.sendFailed && !msg.isRecalled,
					    'msg-failed': isOwnMessage(msg) && msg.sendFailed && !msg.isRecalled
					}">
						<!-- 文本 -->
						<text v-if="msg.messageType === 1" class="msg-text">{{ msg.content }}</text>

						<!-- 图片 -->
						<image v-else-if="msg.messageType === 2" :src="msg.mediaUrl" mode="aspectFill" class="msg-image"
							@click="previewImage(msg.mediaUrl)" />

						<!-- 视频 -->
						<video v-else-if="msg.messageType === 3" :src="msg.mediaUrl" class="msg-video" controls />

						<!-- 订单卡片 -->
						<view v-else-if="msg.messageType === 4" class="card-order" @click="goOrder(msg.orderId)">
							<text class="order-sn">订单号：{{ msg.orderNo || '未知' }}</text>

							<!--显示订单商品 -->
							<view class="order-items" v-if="msg.orderCard?.items && msg.orderCard.items.length > 0">
								<view class="order-item" v-for="(item, idx2) in msg.orderCard.items.slice(0, 2)"
									:key="idx2">
									<image :src="getFirstImage(item.productImg)" class="order-item-img"
										mode="aspectFill" />
									<text class="order-item-name">{{ item.productName || '商品' }}</text>
									<text class="order-item-num">×{{ item.num || 1 }}</text>
								</view>
								<view class="order-more" v-if="msg.orderCard.items.length > 2">
									+{{ msg.orderCard.items.length - 2 }}
								</view>
							</view>

							<!--如果没有商品列表，显示占位 -->
							<view class="order-placeholder" v-else>
								<text class="placeholder-icon">📦</text>
								<text class="placeholder-text">暂无商品信息</text>
							</view>

							<!--显示价格和状态 -->
							<view class="order-info">
								<text class="order-price">¥{{ msg.orderCard?.payPrice || 0 }}</text>
								<text class="order-status">{{ getOrderStatus(msg.orderCard?.orderStatus) }}</text>
							</view>
							<text class="order-tip">点击查看详情 ›</text>
						</view>

						<!-- 商品卡片 -->
						<view v-else-if="msg.messageType === 5" class="card-product" @click="goProduct(msg.productId)">
							<image :src="getProductCardImage(msg)" class="card-product-img" mode="aspectFill" />
							<view class="card-product-info">
								<text class="card-product-name">{{ getProductCardName(msg) }}</text>
								<text class="card-product-price">¥{{ getProductCardPrice(msg) }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</scroll-view>

		<!-- 底部输入 -->
		<view class="input-area" :style="{ bottom: keyboardHeight + 'px' }">
			<view class="input-row">
				<view class="tool-group">
					<text class="tool-btn" @click="chooseImage">🖼️</text>
					<text class="tool-btn" @click="chooseVideo">🎬</text>
					<text class="tool-btn" @click="showOrderPicker">📦</text>
					<text class="tool-btn" @click="showProductPicker">🛍️</text>
				</view>
				<input class="input-field" v-model="inputText" placeholder="输入消息..." confirm-type="send"
					@confirm="sendText" @focus="onFocus" @blur="onBlur" />
				<view class="send-btn" @click="sendText">发送</view>
			</view>
		</view>

		<!-- 订单选择弹窗 -->
		<view class="modal" v-if="showOrderModal" @click="showOrderModal = false">
			<view class="modal-box" @click.stop>
				<view class="modal-title">选择订单</view>
				<scroll-view class="modal-list" scroll-y>
					<view class="modal-item" v-for="o in orderList" :key="o.id" @click="selectOrder(o)">
						<text class="modal-order-no">{{ o.orderNo }}</text>
						<text class="modal-price">¥{{ o.payPrice }}</text>
						<text class="modal-status">{{ getOrderStatus(o.orderStatus) }}</text>
					</view>
					<view class="modal-empty" v-if="!orderList.length">暂无订单</view>
				</scroll-view>
				<view class="modal-close" @click="showOrderModal = false">取消</view>
			</view>
		</view>

		<!-- 商品选择弹窗 -->
		<view class="modal" v-if="showProductModal" @click="showProductModal = false">
			<view class="modal-box" @click.stop>
				<view class="modal-title">选择商品</view>
				<scroll-view class="modal-list" scroll-y>
					<view class="modal-item" v-for="p in productList" :key="p.id" @click="selectProduct(p)">
						<image :src="getFirstImage(p.coverImg)" class="modal-pimg" mode="aspectFill" />
						<view class="modal-pinfo">
							<text>{{ p.name }}</text>
							<text class="modal-price">¥{{ p.price }}</text>
						</view>
					</view>
					<view class="modal-empty" v-if="!productList.length">暂无商品</view>
				</scroll-view>
				<view class="modal-close" @click="showProductModal = false">取消</view>
			</view>
		</view>

		<!-- 长按操作菜单 -->
		<view class="action-overlay" v-if="showAction" @click="closeActionSheet">
			<view class="action-sheet" @click.stop>
				<view class="action-item" @click="handleDelete">删除</view>
				<view class="action-item" v-if="canRecall && currentMsg && !currentMsg.isRecalled"
					@click="handleRecall">撤回</view>
				<view class="action-item cancel" @click="closeActionSheet">取消</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed,
		nextTick
	} from 'vue'
	import {
		onLoad,
		onShow,
		onUnload
	} from '@dcloudio/uni-app'
	import {
		getMessages,
		sendMessage,
		markAsRead,
		recallMessage,
		deleteMessage,
		cancelSending,
		createSession
	} from '@/api/chat'
	import {
		getOrderList,
		getOrderDetail,
		getOrdersByMerchant
	} from '@/api/order'
	import {
		getProductList,
		getProductDetail,
		getMerchantProductList
	} from '@/api/product'
	import {
		getWebSocketManager
	} from '@/utils/websocket'

	//是否已发送欢迎消息
	const hasSentWelcome = ref(false)

	//  配置常量 
	const BASE_URL = 'http://10.220.73.5:8080'
	
	const isMerchant = computed(() => {
	    try {
	        const userInfo = wx.getStorageSync('userInfo')
	        if (!userInfo) return false
	        const user = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo
	        return user.role === 1
	    } catch (e) {
	        return false
	    }
	})

	//  工具函数 
	const getFirstImage = (coverImg) => {
		if (!coverImg) {
			return '/static/default-product.png'
		}
		if (typeof coverImg !== 'string') {
			if (Array.isArray(coverImg) && coverImg.length > 0) {
				const img = coverImg[0]
				if (img && typeof img === 'string') {
					if (img.startsWith('http://') || img.startsWith('https://')) {
						return img
					}
					return BASE_URL + img
				}
			}
			try {
				const str = JSON.stringify(coverImg)
				if (str && str !== '{}') {
					const parsed = JSON.parse(str)
					if (Array.isArray(parsed) && parsed.length > 0) {
						const img = parsed[0]
						if (img && typeof img === 'string') {
							if (img.startsWith('http://') || img.startsWith('https://')) {
								return img
							}
							return BASE_URL + img
						}
					}
				}
			} catch (e) {}
			return '/static/default-product.png'
		}
		if (coverImg.startsWith('http://') || coverImg.startsWith('https://')) {
			return coverImg
		}
		try {
			const data = JSON.parse(coverImg)
			if (Array.isArray(data) && data.length > 0) {
				const img = data[0]
				if (img && typeof img === 'string') {
					if (img.startsWith('http://') || img.startsWith('https://')) {
						return img
					}
					return BASE_URL + img
				}
			}
		} catch (e) {
			if (coverImg && typeof coverImg === 'string' && !coverImg.startsWith('http')) {
				return BASE_URL + coverImg
			}
			return coverImg || '/static/default-product.png'
		}
		return '/static/default-product.png'
	}

	//  商品卡片显示辅助方法 
	const getProductCardImage = (msg) => {
		if (msg.productCardObj?.coverImg) {
			return getFirstImage(msg.productCardObj.coverImg)
		}
		if (msg.productCard) {
			try {
				const card = typeof msg.productCard === 'string' ? JSON.parse(msg.productCard) : msg.productCard
				if (card?.coverImg) {
					return getFirstImage(card.coverImg)
				}
			} catch (e) {}
		}
		if (msg.productCard?.coverImg) {
			return getFirstImage(msg.productCard.coverImg)
		}
		if (msg.mediaUrl) {
			return getFirstImage(msg.mediaUrl)
		}
		return '/static/default-product.png'
	}

	const getProductCardName = (msg) => {
		if (msg.productCardObj?.name) {
			return msg.productCardObj.name
		}
		if (msg.productCard) {
			try {
				const card = typeof msg.productCard === 'string' ? JSON.parse(msg.productCard) : msg.productCard
				if (card?.name) return card.name
			} catch (e) {}
		}
		if (msg.productCard?.name) {
			return msg.productCard.name
		}
		return msg.content || '商品'
	}

	const getProductCardPrice = (msg) => {
		if (msg.productCardObj?.price) {
			return msg.productCardObj.price
		}
		if (msg.productCard) {
			try {
				const card = typeof msg.productCard === 'string' ? JSON.parse(msg.productCard) : msg.productCard
				if (card?.price) return card.price
			} catch (e) {}
		}
		if (msg.productCard?.price) {
			return msg.productCard.price
		}
		return '0.00'
	}

	//  状态 
	const sessionId = ref('')
	const partnerId = ref(0)
	const partnerName = ref('')
	const partnerAvatar = ref('')
	const userId = ref(0)

	const messages = ref([])
	const pageNum = ref(1)
	const hasMore = ref(true)
	const loading = ref(false)
	const scrollTop = ref(0)

	const inputText = ref('')
	const keyboardHeight = ref(0)
	const isOnline = ref(false)

	const showOrderModal = ref(false)
	const showProductModal = ref(false)
	const orderList = ref([])
	const productList = ref([])

	// 长按操作
	const showAction = ref(false)
	const currentMsg = ref(null)
	const currentIndex = ref(-1)
	const canRecall = ref(false)

	const wsManager = getWebSocketManager()

	//  工具 
	const getUserId = () => {
		const info = wx.getStorageSync('userInfo')
		let userInfo = {}
		try {
			userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
		} catch (e) {
			userInfo = {}
		}
		userId.value = userInfo.id || 1
		return userId.value
	}

	const isOwnMessage = (msg) => {
		const currentUserId = getUserId()
		return msg.senderId === currentUserId
	}

	const formatTime = (t) => {
		if (!t) return ''
		const d = new Date(t)
		const now = new Date()
		const pad = n => n < 10 ? '0' + n : '' + n
		if (d.toDateString() === now.toDateString()) {
			return pad(d.getHours()) + ':' + pad(d.getMinutes())
		}
		return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
	}

	const getOrderStatus = (s) => {
		const map = {
			0: '待支付',
			1: '待发货',
			2: '待收货',
			3: '已完成',
			4: '已取消'
		}
		return map[s] || '未知'
	}

	// 获取头像
	const getAvatar = (msg) => {
		if (isOwnMessage(msg)) {
			const info = wx.getStorageSync('userInfo')
			let userInfo = {}
			try {
				userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
			} catch (e) {
				userInfo = {}
			}

			//判断当前用户是否为商家
			if (userInfo.role === 1) {
				// 商家：使用店铺头像
				let avatar = userInfo.shopAvatar || userInfo.avatar || '/static/default-shop.png'
				if (avatar && avatar.includes('localhost')) {
					avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
				}
				return avatar
			}

			// 普通用户：使用个人头像
			let avatar = userInfo.avatar || '/static/default-avatar.png'
			if (avatar && avatar.includes('localhost')) {
				avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
			}
			return avatar
		}

		// 对方消息：优先使用店铺头像
		if (msg.senderShopAvatar) {
			let avatar = msg.senderShopAvatar
			if (avatar && avatar.includes('localhost')) {
				avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
			}
			return avatar
		}

		// 其次使用个人头像
		if (msg.senderAvatar) {
			let avatar = msg.senderAvatar
			if (avatar && avatar.includes('localhost')) {
				avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
			}
			return avatar
		}

		// 最后使用传入的 partnerAvatar
		if (partnerAvatar.value) {
			let avatar = partnerAvatar.value
			if (avatar && avatar.includes('localhost')) {
				avatar = avatar.replace('localhost:8080', '10.220.73.5:8080')
			}
			return avatar
		}

		return '/static/default-shop.png'
	}

	const shouldShowTime = (idx) => {
		if (idx === 0) return true
		const cur = messages.value[idx]
		const prev = messages.value[idx - 1]
		if (!cur || !prev) return true
		return new Date(cur.createdAt) - new Date(prev.createdAt) > 5 * 60 * 1000
	}

	//  刷新用户信息 
	const refreshUserInfo = () => {
		const info = wx.getStorageSync('userInfo')
		let userInfo = {}
		try {
			userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
		} catch (e) {
			userInfo = {}
		}
		userId.value = userInfo.id || 1
	}

	//  确保会话存在 
	const ensureSession = async () => {
		try {
			const res = await createSession(getUserId(), partnerId.value)
			if (res.code === 200 && res.data) {
				sessionId.value = res.data.sessionId
				return true
			}
			console.error('创建会话失败:', res.msg)
			return false
		} catch (e) {
			console.error('创建会话异常:', e)
			return false
		}
	}

	//  长按操作 
	const showActionSheet = (msg, idx) => {
		if (msg.isRecalled) {
			uni.showToast({
				title: '该消息已撤回',
				icon: 'none'
			})
			return
		}
		if (!isOwnMessage(msg)) {
			uni.showToast({
				title: '只能操作自己的消息',
				icon: 'none'
			})
			return
		}

		currentMsg.value = msg
		currentIndex.value = idx

		if (msg.isTemp || msg.status === 0) {
			uni.showActionSheet({
				itemList: ['取消发送'],
				success: (res) => {
					if (res.tapIndex === 0) {
						cancelSendingHandler()
					}
				},
				fail: () => {}
			})
			return
		}

		const now = Date.now()
		const msgTime = new Date(msg.createdAt).getTime()
		canRecall.value = (now - msgTime) < 2 * 60 * 1000 && !msg.isRecalled

		showAction.value = true
	}

	//  取消发送处理 
	const cancelSendingHandler = () => {
		const msg = currentMsg.value
		const idx = currentIndex.value

		if (!msg) {
			closeActionSheet()
			return
		}

		closeActionSheet()

		if (msg.id && typeof msg.id === 'number' && msg.id < 9999999999999) {
			uni.showLoading({
				title: '取消中...'
			})
			cancelSending({
				messageId: msg.id,
				sessionId: sessionId.value,
				userId: getUserId()
			}).then(() => {
				uni.hideLoading()
				if (idx !== -1) {
					messages.value.splice(idx, 1)
				}
				uni.showToast({
					title: '已取消发送',
					icon: 'success'
				})
			}).catch(() => {
				uni.hideLoading()
				if (idx !== -1) {
					messages.value.splice(idx, 1)
				}
				uni.showToast({
					title: '已取消发送',
					icon: 'success'
				})
			})
		} else if (msg.tempId) {
			uni.showLoading({
				title: '取消中...'
			})
			cancelSending({
				clientTempId: msg.tempId,
				sessionId: sessionId.value,
				userId: getUserId()
			}).then(() => {
				uni.hideLoading()
				if (idx !== -1) {
					messages.value.splice(idx, 1)
				}
				uni.showToast({
					title: '已取消发送',
					icon: 'success'
				})
			}).catch(() => {
				uni.hideLoading()
				if (idx !== -1) {
					messages.value.splice(idx, 1)
				}
				uni.showToast({
					title: '已取消发送',
					icon: 'success'
				})
			})
		} else {
			if (idx !== -1) {
				messages.value.splice(idx, 1)
			}
			uni.showToast({
				title: '已取消发送',
				icon: 'success'
			})
		}
	}

	const closeActionSheet = () => {
		showAction.value = false
	}

	//  删除消息 
	const handleDelete = () => {
		showAction.value = false
		if (!currentMsg.value) return

		const msg = currentMsg.value
		const idx = currentIndex.value

		if (msg.isTemp || !msg.id || msg.id > 9999999999999) {
			if (idx !== -1) {
				messages.value.splice(idx, 1)
				nextTick(() => {
					if (messages.value.length === 0) {
						scrollToBottom()
					}
				})
			}
			uni.showToast({
				title: '已删除',
				icon: 'success'
			})
			return
		}

		uni.showLoading({
			title: '删除中...'
		})
		deleteMessage({
			messageId: msg.id,
			sessionId: sessionId.value,
			userId: getUserId()
		}).then((res) => {
			uni.hideLoading()
			if (res.code === 200) {
				loadMessages()
				uni.showToast({
					title: '已删除',
					icon: 'success'
				})
			} else {
				uni.showToast({
					title: res.msg || '删除失败',
					icon: 'none'
				})
			}
		}).catch(err => {
			uni.hideLoading()
			console.error('删除失败:', err)
			uni.showToast({
				title: err.msg || '删除失败',
				icon: 'none'
			})
		})
	}

	//  撤回消息 
	const handleRecall = () => {
		showAction.value = false
		if (!currentMsg.value) return

		const msg = currentMsg.value
		const idx = currentIndex.value

		if (msg.isRecalled) {
			uni.showToast({
				title: '该消息已撤回',
				icon: 'none'
			})
			return
		}

		if (msg.isTemp || msg.status === 0) {
			cancelSendingHandler()
			return
		}

		uni.showLoading({
			title: '撤回中...'
		})

		recallMessage({
			messageId: msg.id,
			sessionId: sessionId.value,
			userId: getUserId()
		}).then((res) => {
			uni.hideLoading()
			if (res.code === 200) {
				loadMessages()
				uni.showToast({
					title: '已撤回',
					icon: 'success'
				})
			} else {
				uni.showToast({
					title: res.msg || '撤回失败',
					icon: 'none'
				})
			}
		}).catch(err => {
			uni.hideLoading()
			const errMsg = err.msg || err.message || err.data?.msg || err.errMsg || String(err) || ''
			uni.showToast({
				title: errMsg || '撤回失败',
				icon: 'none'
			})
		})
	}

	//  加载消息 
	const loadMessages = async (more = false, skipWelcome = false) => {

		if (!sessionId.value) {
			console.error('sessionId 为空，无法加载消息')
			return
		}

		if (loading.value) {
			return
		}
		if (more && !hasMore.value) {
			return
		}
		loading.value = true
		try {
			const p = more ? pageNum.value + 1 : 1

			const res = await getMessages(sessionId.value, getUserId(), p, 20)

			if (res.code !== 200) {
				console.error('加载消息失败:', res.msg)
				return
			}
			const data = res.data
			let list = data.records || []
			const total = data.total || 0

			list = list.filter(msg => msg.status !== 3)

			const deletedIds = uni.getStorageSync('deleted_message_ids_' + sessionId.value) || []
			if (deletedIds.length > 0) {
				list = list.filter(msg => !deletedIds.includes(msg.id))
			}

			for (let i = 0; i < list.length; i++) {
				const msg = list[i]

				if (msg.isRecalled === 1 || msg.isRecalled === true) {
					msg.isRecalled = true
					msg.content = msg.senderId === userId.value ? '你撤回了一条消息' : '对方撤回了一条消息'
					msg.mediaUrl = null
					msg.mediaDuration = null
					msg.orderId = null
					msg.orderNo = null
					msg.productId = null
					msg.orderCard = null
					msg.productCard = null
					msg.productCardObj = null
					continue
				}

				// 补全卡片信息
				if (msg.messageType === 5 && !msg.productCardObj && msg.productCard) {
					try {
						const card = typeof msg.productCard === 'string' ? JSON.parse(msg.productCard) : msg
							.productCard
						if (card) {
							msg.productCardObj = card
						}
					} catch (e) {
						console.error('解析商品卡片失败:', e)
					}
				}
				if (msg.messageType === 5 && !msg.productCardObj && msg.productId) {
					try {
						const productRes = await getProductDetail(msg.productId)
						const product = productRes.data
						const coverImg = getFirstImage(product.coverImg)
						msg.productCardObj = {
							id: product.id,
							name: product.name,
							coverImg: coverImg,
							price: product.price,
							sales: product.sales || 0,
							stock: product.stock || 0
						}
					} catch (e) {
						console.error('补全商品信息失败:', e)
					}
				}

				//解析订单卡片的 orderCard（如果是字符串）
				if (msg.messageType === 4 && msg.orderCard && typeof msg.orderCard === 'string') {
					try {
						msg.orderCard = JSON.parse(msg.orderCard)
					} catch (e) {
						console.error('loadMessages 解析 orderCard 失败:', e)
					}
				}

				if (msg.messageType === 4 && msg.orderId && (!msg.orderCard || !msg.orderCard.items || msg
						.orderCard.items.length === 0)) {
					try {
						const orderRes = await getOrderDetail(msg.orderId)
						const order = orderRes.data
						if (order) {
							msg.orderCard = {
								payPrice: order.payPrice,
								orderStatus: order.orderStatus,
								items: (order.orderItems || order.items || []).map(item => ({
									productName: item.productName,
									productImg: item.productImg,
									price: item.price,
									num: item.num
								}))
							}
							if (!msg.orderNo && order.orderNo) {
								msg.orderNo = order.orderNo
							}
						}
					} catch (e) {
						console.error('补全订单信息失败:', e)
					}
				}
			}

			if (more) {
				messages.value = [...list, ...messages.value]
				pageNum.value = p
			} else {
				messages.value = list
				pageNum.value = 1
				nextTick(() => scrollToBottom())
			}
			hasMore.value = messages.value.length < total

			// 只在首次加载（非加载更多）且不跳过时检查欢迎消息
			if (!more && !skipWelcome && !hasSentWelcome.value) {
				await sendMerchantWelcome()
			}
		} catch (e) {
			console.error('加载消息失败:', e)
		} finally {
			loading.value = false
		}
	}

	// 发送商家欢迎消息（仅首次进入）
	const sendMerchantWelcome = async () => {
		const userInfo = wx.getStorageSync('userInfo')
		let user = {}
		try {
			user = userInfo ? JSON.parse(userInfo) : {}
		} catch (e) {
			user = {}
		}

		const storageKey = `welcome_sent_merchant_${partnerId.value}_${user.id}`
		const alreadySent = uni.getStorageSync(storageKey)

		if (alreadySent) {
			hasSentWelcome.value = true
			return
		}

		// 检查当前用户是否是商家
		if (user.role !== 1) {
			hasSentWelcome.value = true
			return
		}

		// 如果有历史消息，说明不是首次进入
		if (messages.value.length > 0) {
			uni.setStorageSync(storageKey, true)
			hasSentWelcome.value = true
			return
		}

		// 首次进入，商家发送欢迎消息给用户
		try {
			const merchantId = user.id
			const shopName = user.shopName || '商家'
			const welcomeMessage = `您好～ 我是${shopName}的商家，请问有什么可以帮到您的？🤗`

			await sendMessage({
				sessionId: sessionId.value,
				senderId: merchantId,
				receiverId: partnerId.value,
				messageType: 1,
				content: welcomeMessage,
				clientTempId: 'welcome_' + Date.now()
			})

			uni.setStorageSync(storageKey, true)
			hasSentWelcome.value = true

			await loadMessages(false, true)
			setTimeout(() => scrollToBottom(), 300)
		} catch (error) {
			console.error('发送欢迎消息失败:', error)
		}
	}

	const loadMoreMessages = () => {
		if (!loading.value && hasMore.value) loadMessages(true)
	}

	const scrollToBottom = () => {
		nextTick(() => {
			if (messages.value.length > 0) {
				scrollTop.value = 99999
			}
		})
	}

	//  发送文本 
	const sendText = async () => {
		const text = inputText.value.trim()
		if (!text) return

		//  确保会话存在 
		const sessionCreated = await ensureSession()
		if (!sessionCreated) {
			uni.showToast({
				title: '创建会话失败',
				icon: 'none'
			})
			return
		}

		const tempId = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6)

		//获取用户信息判断是否为商家
		const info = wx.getStorageSync('userInfo')
		let userInfo = {}
		try {
			userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
		} catch (e) {
			userInfo = {}
		}
		const isMerchant = userInfo.role === 1

		const tempMsg = {
			id: tempId,
			tempId: tempId,
			senderId: getUserId(),
			receiverId: partnerId.value,
			messageType: 1,
			content: text,
			createdAt: new Date().toISOString(),
			isTemp: true,
			sendFailed: false,
			isRecalled: false,
			status: 0,
			//如果是商家，使用店铺信息
			senderAvatar: isMerchant ? (userInfo.shopAvatar || userInfo.avatar) : userInfo.avatar,
			senderNickname: isMerchant ? (userInfo.shopName || userInfo.nickname) : userInfo.nickname,
			senderShopAvatar: isMerchant ? userInfo.shopAvatar : null,
			senderShopName: isMerchant ? userInfo.shopName : null
		}
		messages.value.push(tempMsg)
		inputText.value = ''
		scrollToBottom()

		const msgData = {
			receiverId: partnerId.value,
			messageType: 1,
			content: text,
			senderId: getUserId(),
			clientTempId: tempId
		}

		sendMessage(msgData)
			.then((res) => {
				if (res.code === 200 && res.data) {
					loadMessages()
				} else {
					const failedMsg = messages.value.find(m => m.tempId === tempId)
					if (failedMsg) {
						failedMsg.sendFailed = true
						failedMsg.status = 2
						messages.value = [...messages.value]
					}
					uni.showToast({
						title: res.msg || '发送失败',
						icon: 'none'
					})
				}
			})
			.catch(() => {
				const failedMsg = messages.value.find(m => m.tempId === tempId)
				if (failedMsg) {
					failedMsg.sendFailed = true
					failedMsg.status = 2
					messages.value = [...messages.value]
				}
				uni.showToast({
					title: '发送失败，点击重试',
					icon: 'none'
				})
			})
	}

	//  重发消息 
	const resendMessage = (msg, idx) => {
		if (!msg.sendFailed) return
		msg.sendFailed = false

		const msgData = {
			receiverId: partnerId.value,
			messageType: msg.messageType,
			content: msg.content,
			mediaUrl: msg.mediaUrl || '',
			senderId: getUserId()
		}

		const sent = wsManager.sendMessage(msgData)
		if (!sent) {
			sendMessage(msgData).then((res) => {
				if (res.data && res.data.id) {
					const realMsg = messages.value.find(m => m.id === msg.id)
					if (realMsg) {
						realMsg.id = res.data.id
						realMsg.isTemp = false
						realMsg.sendFailed = false
					}
				}
			}).catch(() => {
				msg.sendFailed = true
				uni.showToast({
					title: '发送失败',
					icon: 'none'
				})
			})
		}
	}

	//  媒体 
	const chooseImage = () => {
		uni.chooseImage({
			count: 1,
			sourceType: ['album', 'camera'],
			success: (r) => {
				uploadFile(r.tempFilePaths[0], 'image')
			},
			fail: (err) => {
				console.error('选择图片失败:', err)
				uni.showToast({
					title: '选择图片失败',
					icon: 'none'
				})
			}
		})
	}

	const chooseVideo = () => {
		uni.chooseVideo({
			sourceType: ['album', 'camera'],
			maxDuration: 60,
			success: (r) => {
				uploadFile(r.tempFilePath, 'video', r.duration)
			},
			fail: (err) => {
				console.error('选择视频失败:', err)
				uni.showToast({
					title: '选择视频失败',
					icon: 'none'
				})
			}
		})
	}

	const uploadFile = async (path, type, duration) => {
		//  确保会话存在 
		const sessionCreated = await ensureSession()
		if (!sessionCreated) {
			uni.showToast({
				title: '创建会话失败',
				icon: 'none'
			})
			return
		}

		uni.showLoading({
			title: '上传中...'
		})
		const uploadUrl = BASE_URL + '/api/upload/image'

		uni.uploadFile({
			url: uploadUrl,
			filePath: path,
			name: 'file',
			success: (r) => {
				uni.hideLoading()
				try {
					const d = JSON.parse(r.data)
					if (d.code === 200) {
						const url = d.data.url || d.data.compressed
						const tempId = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(
							2, 6)

						// 获取用户信息判断是否为商家
						const info = wx.getStorageSync('userInfo')
						let userInfo = {}
						try {
							userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
						} catch (e) {
							userInfo = {}
						}
						const isMerchant = userInfo.role === 1

						const tempMsg = {
							id: tempId,
							tempId: tempId,
							senderId: getUserId(),
							receiverId: partnerId.value,
							messageType: type === 'image' ? 2 : 3,
							mediaUrl: url,
							content: type === 'image' ? '[图片]' : '[视频]',
							createdAt: new Date().toISOString(),
							isTemp: true,
							sendFailed: false,
							isRecalled: false,
							status: 0,
							//如果是商家，使用店铺信息
							senderAvatar: isMerchant ? (userInfo.shopAvatar || userInfo.avatar) :
								userInfo.avatar,
							senderNickname: isMerchant ? (userInfo.shopName || userInfo.nickname) :
								userInfo.nickname,
							senderShopAvatar: isMerchant ? userInfo.shopAvatar : null,
							senderShopName: isMerchant ? userInfo.shopName : null
						}
						messages.value.push(tempMsg)
						scrollToBottom()

						const msgData = {
							receiverId: partnerId.value,
							messageType: type === 'image' ? 2 : 3,
							mediaUrl: url,
							content: type === 'image' ? '[图片]' : '[视频]',
							senderId: getUserId(),
							clientTempId: tempId
						}

						sendMessage(msgData)
							.then((res) => {
								if (res.code === 200 && res.data) {
									loadMessages()
								} else {
									const failedMsg = messages.value.find(m => m.tempId === tempId)
									if (failedMsg) {
										failedMsg.sendFailed = true
										failedMsg.status = 2
										messages.value = [...messages.value]
									}
									uni.showToast({
										title: res.msg || '发送失败',
										icon: 'none'
									})
								}
							})
							.catch((err) => {
								console.error('发送失败:', err)
								const failedMsg = messages.value.find(m => m.tempId === tempId)
								if (failedMsg) {
									failedMsg.sendFailed = true
									failedMsg.status = 2
									messages.value = [...messages.value]
								}
								uni.showToast({
									title: '发送失败',
									icon: 'none'
								})
							})
					} else {
						uni.showToast({
							title: d.msg || '上传失败',
							icon: 'none'
						})
					}
				} catch (e) {
					console.error('解析上传响应失败:', e)
					uni.showToast({
						title: '上传失败',
						icon: 'none'
					})
				}
			},
			fail: (err) => {
				uni.hideLoading()
				console.error('上传失败:', err)
				uni.showToast({
					title: '上传失败',
					icon: 'none'
				})
			}
		})
	}

	//显示订单选择弹窗 - 只显示在当前商家购买的订单
	const showOrderPicker = async () => {
		//商家不能发送订单
		if (isMerchant.value) {
			uni.showToast({
				title: '商家不能发送订单',
				icon: 'none'
			})
			return
		}

		try {
			uni.showLoading({
				title: '加载中...',
				mask: true
			})
			// 普通用户：只显示除"待付款"外的订单
			const res = await getOrdersByMerchant(partnerId.value, 1, 10)
			uni.hideLoading()

			//过滤掉待付款订单（orderStatus === 0）
			const filteredOrders = (res.data?.records || []).filter(o => o.orderStatus !== 0)

			if (filteredOrders.length === 0) {
				uni.showToast({
					title: '暂无可发送的订单（待付款订单不可发送）',
					icon: 'none'
				})
				return
			}
			orderList.value = filteredOrders
			showOrderModal.value = true
		} catch (error) {
			uni.hideLoading()
			console.error('加载商家订单失败:', error)
			uni.showToast({
				title: '加载失败',
				icon: 'none'
			})
		}
	}

	const selectOrder = async (o) => {
		showOrderModal.value = false

		const sessionCreated = await ensureSession()
		if (!sessionCreated) {
			uni.showToast({
				title: '创建会话失败',
				icon: 'none'
			})
			return
		}

		//获取完整订单详情
		let orderDetail = o
		try {
			const res = await getOrderDetail(o.id)
			if (res.code === 200 && res.data) {
				orderDetail = res.data
			}
		} catch (e) {
			console.error('获取订单详情失败:', e)
		}

		//构建订单卡片数据
		let items = []

		// 方式1：从 orderItems 获取
		if (orderDetail.orderItems && orderDetail.orderItems.length > 0) {
			items = orderDetail.orderItems.map(item => ({
				productName: item.productName || item.name || '商品',
				productImg: getFirstImage(item.productImg || item.imgUrl || item.coverImg || ''),
				price: item.price || item.skuPrice || 0,
				num: item.num || 1
			}))
		}

		// 方式2：如果 orderItems 为空，尝试从其他字段获取
		if (items.length === 0 && orderDetail.items && orderDetail.items.length > 0) {
			items = orderDetail.items.map(item => ({
				productName: item.productName || item.name || '商品',
				productImg: getFirstImage(item.productImg || item.imgUrl || item.coverImg || ''),
				price: item.price || item.skuPrice || 0,
				num: item.num || 1
			}))
		}

		// 方式3：如果还是没有，尝试从单个商品字段获取
		if (items.length === 0 && orderDetail.productName) {
			items = [{
				productName: orderDetail.productName,
				productImg: getFirstImage(item.productImg || item.imgUrl || item.coverImg || ''),
				price: orderDetail.price || orderDetail.payPrice || 0,
				num: orderDetail.num || 1
			}]
		}

		//如果还是没有商品信息，从订单列表中获取
		if (items.length === 0 && o.items && o.items.length > 0) {
			items = o.items.map(item => ({
				productName: item.productName || item.name || '商品',
				productImg: getFirstImage(item.productImg || item.imgUrl || item.coverImg || ''),
				price: item.price || item.skuPrice || 0,
				num: item.num || 1
			}))
		}

		const orderCard = {
			payPrice: orderDetail.payPrice || o.payPrice || 0,
			orderStatus: orderDetail.orderStatus !== undefined ? orderDetail.orderStatus : o.orderStatus,
			items: items
		}

		const info = wx.getStorageSync('userInfo')
		let userInfo = {}
		try {
			userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
		} catch (e) {
			userInfo = {}
		}
		const isMerchant = userInfo.role === 1

		const tempId = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6)
		const tempMsg = {
			id: tempId,
			tempId: tempId,
			senderId: getUserId(),
			receiverId: partnerId.value,
			messageType: 4,
			orderId: orderDetail.id || o.id,
			orderNo: orderDetail.orderNo || o.orderNo || '未知',
			content: '订单 #' + (orderDetail.orderNo || o.orderNo || ''),
			orderCard: orderCard,
			createdAt: new Date().toISOString(),
			isTemp: true,
			sendFailed: false,
			isRecalled: false,
			status: 0,
			senderAvatar: isMerchant ? (userInfo.shopAvatar || userInfo.avatar) : userInfo.avatar,
			senderNickname: isMerchant ? (userInfo.shopName || userInfo.nickname) : userInfo.nickname,
			senderShopAvatar: isMerchant ? userInfo.shopAvatar : null,
			senderShopName: isMerchant ? userInfo.shopName : null
		}
		messages.value.push(tempMsg)
		scrollToBottom()

		const msgData = {
			receiverId: partnerId.value,
			messageType: 4,
			orderId: orderDetail.id || o.id,
			orderNo: orderDetail.orderNo || o.orderNo || '未知',
			content: '订单 #' + (orderDetail.orderNo || o.orderNo || ''),
			orderCard: JSON.stringify(orderCard),
			senderId: getUserId(),
			clientTempId: tempId
		}

		sendMessage(msgData)
			.then((res) => {
				if (res.code === 200 && res.data) {
					loadMessages()
				} else {
					const failedMsg = messages.value.find(m => m.tempId === tempId)
					if (failedMsg) {
						failedMsg.sendFailed = true
						failedMsg.status = 2
						messages.value = [...messages.value]
					}
					uni.showToast({
						title: res.msg || '发送失败',
						icon: 'none'
					})
				}
			})
			.catch(() => {
				const failedMsg = messages.value.find(m => m.tempId === tempId)
				if (failedMsg) {
					failedMsg.sendFailed = true
					failedMsg.status = 2
					messages.value = [...messages.value]
				}
				uni.showToast({
					title: '发送失败',
					icon: 'none'
				})
			})
	}

	//显示商品选择弹窗 - 只显示当前商家的商品
	const showProductPicker = async () => {
	    try {
	        uni.showLoading({ title: '加载中...', mask: true })
	        
	        // 获取当前用户信息
	        const userInfo = wx.getStorageSync('userInfo')
	        const user = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo
	        
	        let merchantId = partnerId.value
	        
	        //如果当前用户是商家，只能选择自己的商品
	        if (user.role === 1) {
	            merchantId = user.id  // 商家自己的ID
	            // 商家只能发送自己的商品给普通用户
	        }
	        // 普通用户：使用 partnerId（对方商家）
	        
	        const res = await getMerchantProductList(merchantId, 1, 10)
	        uni.hideLoading()
	        productList.value = res.data?.records || []
	        
	        if (productList.value.length === 0) {
	            uni.showToast({ 
	                title: user.role === 1 ? '您还没有上架商品' : '该商家暂无商品', 
	                icon: 'none' 
	            })
	            return
	        }
	        showProductModal.value = true
	    } catch (error) {
	        uni.hideLoading()
	        console.error('加载商家商品失败:', error)
	        uni.showToast({ title: '加载失败', icon: 'none' })
	    }
	}


	const selectProduct = async (p) => {
		showProductModal.value = false

		//  确保会话存在 
		const sessionCreated = await ensureSession()
		if (!sessionCreated) {
			uni.showToast({
				title: '创建会话失败',
				icon: 'none'
			})
			return
		}

		//获取用户信息判断是否为商家
		const info = wx.getStorageSync('userInfo')
		let userInfo = {}
		try {
			userInfo = typeof info === 'string' ? JSON.parse(info) : info || {}
		} catch (e) {
			userInfo = {}
		}
		const isMerchant = userInfo.role === 1

		try {
			const res = await getProductDetail(p.id)
			const product = res.data
			const coverImg = getFirstImage(product.coverImg)
			const productCard = {
				id: product.id,
				name: product.name,
				coverImg: coverImg,
				price: product.price,
				sales: product.sales || 0,
				stock: product.stock || 0
			}

			const tempId = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6)
			const tempMsg = {
				id: tempId,
				tempId: tempId,
				senderId: getUserId(),
				receiverId: partnerId.value,
				messageType: 5,
				productId: product.id,
				content: product.name,
				productCard: productCard,
				createdAt: new Date().toISOString(),
				isTemp: true,
				sendFailed: false,
				isRecalled: false,
				status: 0,
				//如果是商家，使用店铺信息
				senderAvatar: isMerchant ? (userInfo.shopAvatar || userInfo.avatar) : userInfo.avatar,
				senderNickname: isMerchant ? (userInfo.shopName || userInfo.nickname) : userInfo.nickname,
				senderShopAvatar: isMerchant ? userInfo.shopAvatar : null,
				senderShopName: isMerchant ? userInfo.shopName : null
			}
			messages.value.push(tempMsg)
			scrollToBottom()

			const msgData = {
				receiverId: partnerId.value,
				messageType: 5,
				productId: product.id,
				content: product.name,
				productCard: productCard,
				senderId: getUserId(),
				clientTempId: tempId
			}

			sendMessage(msgData)
				.then((res) => {
					if (res.code === 200 && res.data) {
						loadMessages()
					} else {
						const failedMsg = messages.value.find(m => m.tempId === tempId)
						if (failedMsg) {
							failedMsg.sendFailed = true
							failedMsg.status = 2
							messages.value = [...messages.value]
						}
						uni.showToast({
							title: res.msg || '发送失败',
							icon: 'none'
						})
					}
				})
				.catch(() => {
					const failedMsg = messages.value.find(m => m.tempId === tempId)
					if (failedMsg) {
						failedMsg.sendFailed = true
						failedMsg.status = 2
						messages.value = [...messages.value]
					}
					uni.showToast({
						title: '发送失败',
						icon: 'none'
					})
				})
		} catch (error) {
			console.error('获取商品详情失败:', error)
			uni.showToast({
				title: '获取商品信息失败',
				icon: 'none'
			})
		}
	}

	//  跳转 
	const previewImage = (url) => uni.previewImage({
		urls: [url]
	})
	const goOrder = (id) => {
	    if (!id) return
	    //商家查看订单时，标记为只读模式
	    const isMerchantUser = isMerchant.value
	    uni.navigateTo({
	        url: `/pages/order/detail?id=${id}&readonly=${isMerchantUser}`
	    })
	}
	const goProduct = (id) => id && uni.navigateTo({
		url: `/pages/product/detail?id=${id}`
	})
	const goBack = () => uni.navigateBack()

	//  输入 
	const onFocus = (e) => {
		keyboardHeight.value = e.detail.height || 0
		setTimeout(() => scrollToBottom(), 300)
	}
	const onBlur = () => {
		keyboardHeight.value = 0
	}

	//  WebSocket 
	const handleWsMsg = (data) => {
		//如果是订单消息，解析 orderCard
		if (data.messageType === 4 && data.orderCard) {
			if (typeof data.orderCard === 'string') {
				try {
					data.orderCard = JSON.parse(data.orderCard)
				} catch (e) {
					console.error('解析 orderCard 失败:', e)
				}
			}
		}

		if (data.senderId === userId.value) {
			let tempMsg = null
			if (data.messageType === 1) {
				tempMsg = messages.value.find(m =>
					m.isTemp && m.messageType === 1 && m.content === data.content
				)
			} else if (data.messageType === 2 || data.messageType === 3) {
				tempMsg = messages.value.find(m =>
					m.isTemp && m.messageType === data.messageType &&
					(m.mediaUrl === data.mediaUrl || m.content === data.content)
				)
			} else if (data.messageType === 4 || data.messageType === 5) {
				tempMsg = messages.value.find(m =>
					m.isTemp && m.messageType === data.messageType && m.content === data.content
				)
			}

			if (tempMsg) {
				tempMsg.id = data.id
				tempMsg.isTemp = false
				tempMsg.sendFailed = false
				tempMsg.status = 1
				if (data.mediaUrl) tempMsg.mediaUrl = data.mediaUrl
				if (data.productCardObj) tempMsg.productCardObj = data.productCardObj
				if (data.orderCard) tempMsg.orderCard = data.orderCard
				messages.value = [...messages.value]
			}
			return
		}

		if (data.sessionId === sessionId.value || data.senderId === partnerId.value) {
			const exists = messages.value.some(m => m.id === data.id)
			if (!exists) {
				if (data.isRecalled) {
					data.content = data.senderId === userId.value ? '你撤回了一条消息' : '对方撤回了一条消息'
					data.mediaUrl = null
					data.mediaDuration = null
					data.orderId = null
					data.orderNo = null
					data.productId = null
					data.orderCard = null
					data.productCard = null
					data.productCardObj = null
					data.messageType = 1
				}
				messages.value.push(data)
				setTimeout(() => scrollToBottom(), 100)
				wsManager.markAsRead(sessionId.value)
			}
		}
	}

	const setNavTitle = () => {
		uni.setNavigationBarTitle({
			title: partnerName.value || '聊天'
		})
	}

	//  生命周期 
	onLoad(async (opt) => {

		partnerId.value = parseInt(opt.partnerId) || 0
		// 优先使用店铺名称，如果没有则使用 partnerName
		let displayName = opt.partnerShopName || opt.partnerName || ''
		partnerName.value = decodeURIComponent(displayName)

		// 优先使用店铺头像
		let avatar = opt.partnerShopAvatar || opt.partnerAvatar || ''
		partnerAvatar.value = decodeURIComponent(avatar)
		setNavTitle()
		refreshUserInfo()

		//  始终通过 createSession 获取正确的 sessionId 
		if (partnerId.value > 0 && getUserId() > 0) {
			try {
				const res = await createSession(getUserId(), partnerId.value)
				if (res.code === 200 && res.data) {
					sessionId.value = res.data.sessionId

					//  加载消息 
					await loadMessages()
					markAsRead(sessionId.value, getUserId())
				} else {
					console.error('获取会话失败:', res.msg)
					uni.showToast({
						title: '获取会话失败',
						icon: 'none'
					})
					return
				}
			} catch (e) {
				console.error('获取会话异常:', e)
				uni.showToast({
					title: '获取会话失败',
					icon: 'none'
				})
				return
			}
		} else {
			console.error('缺少 partnerId 或 userId')
			uni.showToast({
				title: '参数错误',
				icon: 'none'
			})
			return
		}

		// WebSocket 连接
		wsManager.connect(getUserId())
		wsManager.on('message', handleWsMsg)
		isOnline.value = wsManager.isConnected
	})

	onShow(() => {
		refreshUserInfo()

		if (sessionId.value) {
			// 只在非加载状态时刷新
			if (!loading.value) {
				loadMessages()
			}
			markAsRead(sessionId.value, getUserId())
		}
	})

	onUnload(() => {
		wsManager.off('message', handleWsMsg)
		markAsRead(sessionId.value, getUserId())
	})
</script>

<style scoped>
	.chat-page {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: #ededed;
		padding: 0 30rpx;
		overflow: hidden;
	}

	.message-list {
		flex: 1;
		padding: 12rpx 10rpx;
		overflow-y: auto;
		height: 0;
	}

	.loading-tip {
		text-align: center;
		font-size: 22rpx;
		color: #bbb;
		padding: 16rpx 0;
	}

	.msg-item {
		display: flex;
		flex-direction: column;
		margin-bottom: 16rpx;
	}

	.msg-item.own {
		align-items: flex-end;
	}

	.msg-time {
		align-self: center;
		font-size: 20rpx;
		color: #bbb;
		padding: 8rpx 16rpx;
		background: rgba(0, 0, 0, 0.05);
		border-radius: 20rpx;
		margin-bottom: 10rpx;
	}

	.msg-wrapper {
		display: flex;
		align-items: flex-start;
		max-width: 85%;
	}

	.msg-item.own .msg-wrapper {
		flex-direction: row-reverse;
	}

	.msg-item:not(.own) .msg-wrapper {
		flex-direction: row;
	}

	.msg-avatar {
		width: 72rpx;
		height: 72rpx;
		border-radius: 50%;
		flex-shrink: 0;
		background: #ddd;
		overflow: hidden;
		border: 2rpx solid #fff;
	}

	.msg-item.own .msg-avatar {
		margin-left: 12rpx;
	}

	.msg-item:not(.own) .msg-avatar {
		margin-right: 12rpx;
	}

	.msg-bubble {
		padding: 14rpx 20rpx;
		border-radius: 12rpx;
		word-break: break-all;
		max-width: 80%;
	}

	.bubble-text {
		background: #fff;
		font-size: 28rpx;
		line-height: 40rpx;
	}

	.msg-item.own .bubble-text {
		background: #95ec69;
		color: #000;
	}

	.bubble-image {
		padding: 0;
		background: transparent;
		border-radius: 12rpx;
		overflow: hidden;
	}

	.msg-image {
		width: 280rpx;
		height: 280rpx;
		border-radius: 12rpx;
	}

	.bubble-video {
		padding: 0;
		background: transparent;
		border-radius: 12rpx;
		overflow: hidden;
	}

	.msg-video {
		width: 340rpx;
		height: 240rpx;
		border-radius: 12rpx;
	}

	.bubble-card {
		background: #fff;
		padding: 16rpx 20rpx;
		border-radius: 12rpx;
		min-width: 240rpx;
		border: 1rpx solid #e5e5e5;
	}

	.msg-item.own .bubble-card {
		background: #fff;
		color: #333;
	}

	/*  微信风格撤回样式 - 居中无头像  */
	.recall-wrapper {
		width: 100%;
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 6rpx 0;
	}

	.recall-text {
		font-size: 24rpx;
		color: #b0b0b0;
		text-align: center;
		letter-spacing: 0.5rpx;
		padding: 4rpx 20rpx;
		background: rgba(0, 0, 0, 0.03);
		border-radius: 20rpx;
	}

	/*  卡片样式  */
	.card-order {
		padding: 16rpx 20rpx;
		min-width: 280rpx;
		background: #fff;
		border-radius: 12rpx;
	}

	.order-sn {
		font-size: 22rpx;
		color: #999;
		display: block;
		margin-bottom: 10rpx;
		word-break: break-all;
	}

	.order-items {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-bottom: 12rpx;
	}

	.order-item {
		display: flex;
		align-items: center;
		gap: 10rpx;
		background: #f8f8f8;
		padding: 6rpx 12rpx 6rpx 6rpx;
		border-radius: 8rpx;
		flex: 1;
		min-width: 160rpx;
		max-width: 100%;
	}

	.order-item-img {
		width: 56rpx;
		height: 56rpx;
		border-radius: 6rpx;
		background: #f0f0f0;
		flex-shrink: 0;
	}

	.order-item-name {
		font-size: 24rpx;
		color: #333;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.order-item-num {
		font-size: 22rpx;
		color: #999;
		flex-shrink: 0;
	}

	.order-more {
		width: 56rpx;
		height: 56rpx;
		border-radius: 8rpx;
		background: #f0f0f0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 22rpx;
		color: #999;
	}

	.order-placeholder {
		width: 80rpx;
		height: 80rpx;
		border-radius: 8rpx;
		background: #f5f5f5;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 40rpx;
		margin-bottom: 12rpx;
	}

	.order-info {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 12rpx;
	}

	.order-price {
		font-size: 30rpx;
		color: #ff4d4f;
		font-weight: 700;
	}

	.order-status {
		font-size: 22rpx;
		color: #999;
		background: #f5f5f5;
		padding: 2rpx 14rpx;
		border-radius: 20rpx;
	}

	.order-tip {
		display: block;
		text-align: right;
		font-size: 22rpx;
		color: #999;
		margin-top: 10rpx;
		padding-top: 10rpx;
		border-top: 1rpx solid #f0f0f0;
	}

	.card-product {
		display: flex;
		align-items: center;
		gap: 16rpx;
		min-width: 200rpx;
	}

	.card-product-img {
		width: 100rpx;
		height: 100rpx;
		border-radius: 8rpx;
		flex-shrink: 0;
		background: #f5f5f5;
	}

	.card-product-name {
		font-size: 26rpx;
		color: #333;
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		max-width: 140rpx;
	}

	.card-product-price {
		font-size: 28rpx;
		color: #ff4d4f;
		font-weight: 700;
	}

	.input-area {
		background: #f7f7f7;
		padding: 12rpx 20rpx 20rpx;
		flex-shrink: 0;
		border-top: 1rpx solid #e5e5e5;
		transition: bottom .25s;
		position: relative;
		z-index: 10;
	}

	.input-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.tool-group {
		display: flex;
		gap: 6rpx;
		flex-shrink: 0;
	}

	.tool-btn {
		font-size: 32rpx;
		padding: 6rpx 8rpx;
	}

	.input-field {
		flex: 1;
		height: 64rpx;
		background: #fff;
		border-radius: 32rpx;
		padding: 0 20rpx;
		font-size: 28rpx;
		border: 1rpx solid #e5e5e5;
	}

	.send-btn {
		flex-shrink: 0;
		padding: 0 28rpx;
		height: 64rpx;
		background: #07c160;
		border-radius: 32rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		color: #fff;
		font-size: 28rpx;
	}

	.modal {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.4);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		z-index: 999;
	}

	.modal-box {
		width: 100%;
		max-height: 60vh;
		background: #fff;
		border-radius: 24rpx 24rpx 0 0;
		padding: 24rpx 28rpx 16rpx;
	}

	.modal-title {
		font-size: 30rpx;
		font-weight: 600;
		text-align: center;
		display: block;
		margin-bottom: 16rpx;
	}

	.modal-list {
		max-height: 40vh;
	}

	.modal-item {
		display: flex;
		align-items: center;
		padding: 16rpx 0;
		border-bottom: 1rpx solid #f5f5f5;
		gap: 12rpx;
	}

	.modal-order-no {
		flex: 1;
		font-size: 26rpx;
		color: #333;
	}

	.modal-item .modal-price {
		font-size: 28rpx;
		color: #ff4d4f;
		font-weight: 600;
	}

	.modal-item .modal-status {
		font-size: 22rpx;
		color: #999;
	}

	.modal-pimg {
		width: 64rpx;
		height: 64rpx;
		border-radius: 8rpx;
		flex-shrink: 0;
		background: #f5f5f5;
	}

	.modal-pinfo {
		flex: 1;
	}

	.modal-pinfo text {
		display: block;
	}

	.modal-pinfo .modal-price {
		color: #ff4d4f;
		font-weight: 600;
	}

	.modal-empty {
		text-align: center;
		padding: 40rpx 0;
		color: #999;
		font-size: 26rpx;
	}

	.modal-close {
		text-align: center;
		padding: 20rpx 0 8rpx;
		color: #999;
		font-size: 28rpx;
		border-top: 1rpx solid #f5f5f5;
		margin-top: 12rpx;
	}

	.action-overlay {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.4);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		z-index: 1000;
	}

	.action-sheet {
		width: 100%;
		background: #f8f8f8;
		border-radius: 24rpx 24rpx 0 0;
		padding: 12rpx 16rpx 20rpx;
	}

	.action-item {
		padding: 24rpx 0;
		font-size: 34rpx;
		color: #333;
		text-align: center;
		background: #fff;
		border-radius: 12rpx;
		margin-bottom: 8rpx;
	}

	.action-item:active {
		background: #e8e8e8;
	}

	.action-item.cancel {
		color: #333;
		font-weight: 600;
		margin-bottom: 0;
		margin-top: 12rpx;
	}

	.action-item.cancel:active {
		background: #e8e8e8;
	}

	.msg-status {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48rpx;
		height: 48rpx;
		flex-shrink: 0;
		margin: 0 8rpx;
	}

	.loading-circle {
		width: 32rpx;
		height: 32rpx;
		border: 4rpx solid #ddd;
		border-top-color: #07c160;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.send-failed {
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: #ff4d4f;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}

	.failed-icon {
		font-size: 20rpx;
		color: #fff;
	}

	.msg-sending {
		opacity: 0.7;
	}

	.msg-failed {
		opacity: 0.8;
	}

	.order-placeholder {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 20rpx 0;
		min-height: 80rpx;
	}

	.placeholder-icon {
		font-size: 40rpx;
	}

	.placeholder-text {
		font-size: 22rpx;
		color: #bbb;
		margin-top: 8rpx;
	}
</style>