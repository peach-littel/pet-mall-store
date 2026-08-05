<template>
	<view class="user">
		<!-- 提醒横幅-->
		<view class="reminder-banner" v-if="pendingConfirmCount > 0" @click="goToOrderList(2)">
			<text class="reminder-icon">⚠️</text>
			<text class="reminder-text">您有 {{ pendingConfirmCount }} 个订单已发货超过4天，请及时确认收货</text>
			<text class="reminder-action">去处理 ›</text>
		</view>
		<!-- 用户信息区域 -->
		<view class="user-header">
			<view class="user-info" @click="showLoginSelect" v-if="!hasToken">
				<image src="/static/default-avatar.png" class="avatar" />
				<view class="info-text">
					<text class="nickname">点击登录/注册</text>
					<text class="tips">登录后享受更多优惠</text>
				</view>
			</view>
			<view class="user-info" v-else>
				<image :src="avatarUrl" class="avatar" @click="handleAvatarClick" />
				<view class="info-text">
					<text class="nickname">{{ nicknameText }}</text>
					<text class="tips">{{ phoneText }}</text>
				</view>
			</view>
			<!-- 通知按钮 -->
			<view class="header-actions">
				<view class="notification-btn" @click="goToNotification">
					<text class="notification-icon">🔔</text>
					<view class="badge" v-if="unreadCount > 0">{{ unreadCount > 99 ? '99+' : unreadCount }}</view>
				</view>
				<view class="settings" @click="goToSettings">
					<text class="settings-icon">⚙️</text>
				</view>
			</view>
		</view>
		<!-- 商家入口 - 根据申请状态显示不同内容 -->
		<view class="merchant-entry" v-if="hasToken" @click="handleMerchantClick">
			<view class="merchant-left">
				<text class="merchant-icon">{{ merchantIcon }}</text>
				<view class="merchant-info">
					<text class="merchant-title" :style="{ color: merchantTitleColor }">
						{{ merchantTitle }}
					</text>
					<text class="merchant-desc" :style="{ color: merchantDescColor }">
						{{ merchantDesc }}
					</text>
				</view>
			</view>
			<text class="merchant-arrow" :style="{ color: merchantArrowColor }">›</text>
		</view>

		<!-- 订单统计 - 普通用户显示 -->
		<view class="order-status" v-if="!isMerchant">
			<view class="status-item" @click="goToOrderList(0)">
				<text class="status-num">{{ waitPayCount }}</text>
				<text class="status-name">待付款</text>
			</view>
			<view class="status-item" @click="goToOrderList(1)">
				<text class="status-num">{{ waitSendCount }}</text>
				<text class="status-name">待发货</text>
			</view>
			<view class="status-item" @click="goToOrderList(2)">
				<text class="status-num">{{ waitReceiveCount }}</text>
				<text class="status-name">待收货</text>
			</view>
			<view class="status-item" @click="goToOrderList(3)">
				<text class="status-num">{{ completedCount }}</text>
				<text class="status-name">已完成</text>
			</view>
		</view>
		
		<!-- 商家订单统计 - 显示待发货/待处理 -->
		<view class="order-status" v-else>
			<view class="status-item" @click="goToMerchantOrderList(1)">
				<text class="status-num">{{ merchantWaitSendCount }}</text>
				<text class="status-name">待发货</text>
			</view>
			<view class="status-item" @click="goToMerchantOrderList(2)">
				<text class="status-num">{{ merchantShippingCount }}</text>
				<text class="status-name">配送中</text>
			</view>
			<view class="status-item" @click="goToMerchantOrderList(3)">
				<text class="status-num">{{ merchantCompletedCount }}</text>
				<text class="status-name">已完成</text>
			</view>
		</view>

		<view class="menu-list">
			<!-- 普通用户显示收货地址管理 -->
			<view class="menu-item" v-if="!isMerchant" @click="goToAddress">
				<view class="menu-left">
					<text class="menu-icon">📍</text>
					<text>收货地址管理</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			
			<!-- 普通用户显示我的收藏 -->
			<view class="menu-item" v-if="!isMerchant" @click="goToCollect">
				<view class="menu-left">
					<text class="menu-icon">❤️</text>
					<text>我的收藏</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			
			<!-- 我的订单 - 普通用户跳转用户订单，商家跳转商家订单 -->
			<view class="menu-item" @click="isMerchant ? goToMerchantOrderList(null) : goToOrderList(null)">
				<view class="menu-left">
					<text class="menu-icon">📦</text>
					<text>{{ isMerchant ? '商家订单' : '我的订单' }}</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			
			<!-- 我的评价 - 普通用户跳转用户评价，商家跳转商家评价 -->
			<view class="menu-item" @click="isMerchant ? goToMerchantComment() : goToComment()">
				<view class="menu-left">
					<text class="menu-icon">⭐</text>
					<text>{{ isMerchant ? '店铺评价' : '我的评价' }}</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			
			<!-- 浏览记录 - 仅普通用户显示 -->
			<view class="menu-item" v-if="!isMerchant" @click="goToBrowse">
				<view class="menu-left">
					<text class="menu-icon">👀</text>
					<text>浏览记录</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
		</view>

		<view class="menu-list">
			<view class="menu-item" @click="isMerchant ? contactAdmin() : contactService()">
				<view class="menu-left">
					<text class="menu-icon">💬</text>
					<text>{{ isMerchant ? '联系后台管理员' : '联系客服' }}</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
			<view class="menu-item" @click="goToAbout">
				<view class="menu-left">
					<text class="menu-icon">ℹ️</text>
					<text>关于我们</text>
				</view>
				<image src="/static/enter.png" class="arrow-icon" />
			</view>
		</view>

		<button class="logout-btn" v-if="hasToken" @click="handleLogout">退出登录</button>
	</view>
	
	<!-- 自定义联系管理员弹窗 -->
	<view class="admin-modal-mask" v-if="showAdminModal" @click="showAdminModal = false">
		<view class="admin-modal" @click.stop>
			<view class="admin-modal-header">
				<text class="admin-modal-title">📞 联系后台管理员</text>
				<view class="admin-modal-close" @click="showAdminModal = false">✕</view>
			</view>
			<view class="admin-modal-body">
				<view class="admin-info-item">
					<text class="admin-info-icon">📧</text>
					<text class="admin-info-label">管理员邮箱：</text>
					<text class="admin-info-value">admin@petmall.com</text>
				</view>
				<view class="admin-info-item">
					<text class="admin-info-icon">📱</text>
					<text class="admin-info-label">管理员电话：</text>
					<text class="admin-info-value">400-888-9999</text>
				</view>
				<view class="admin-info-item">
					<text class="admin-info-icon">🕐</text>
					<text class="admin-info-label">服务时间：</text>
					<text class="admin-info-value">9:00 - 18:00</text>
				</view>
			</view>
			<view class="admin-modal-footer">
				<view class="admin-modal-btn cancel" @click="showAdminModal = false">取消</view>
				<view class="admin-modal-btn confirm" @click="callAdmin">📞 拨打</view>
			</view>
		</view>
	</view>
	
	<!-- 自定义联系客服弹窗 -->
	<view class="admin-modal-mask" v-if="showServiceModal" @click="showServiceModal = false">
		<view class="admin-modal" @click.stop>
			<view class="admin-modal-header">
				<text class="admin-modal-title">💬 联系客服</text>
				<view class="admin-modal-close" @click="showServiceModal = false">✕</view>
			</view>
			<view class="admin-modal-body">
				<view class="admin-info-item">
					<text class="admin-info-icon">📞</text>
					<text class="admin-info-label">客服热线：</text>
					<text class="admin-info-value">400-888-8888</text>
				</view>
				<view class="admin-info-item">
					<text class="admin-info-icon">🕐</text>
					<text class="admin-info-label">服务时间：</text>
					<text class="admin-info-value">9:00 - 21:00</text>
				</view>
				<view class="admin-info-item">
					<text class="admin-info-icon">💬</text>
					<text class="admin-info-label">在线客服：</text>
					<text class="admin-info-value" style="color:#FF6B35;">点击下方按钮咨询</text>
				</view>
			</view>
			<view class="admin-modal-footer">
				<view class="admin-modal-btn cancel" @click="showServiceModal = false">取消</view>
				<view class="admin-modal-btn confirm" @click="callService">📞 拨打</view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		computed,
		onMounted
	} from 'vue'
	import {
		onShow,
		onLoad,
		onUnload
	} from '@dcloudio/uni-app'
	import request from '@/utils/request'
	import {
		saveAccount,
		ACCOUNT_TYPE
	} from '@/utils/account'
	import { getUnreadCount } from '../../api/notification'

	// 使用 ref 直接存储显示数据
	const hasToken = ref(false)
	const nicknameText = ref('用户')
	const phoneText = ref('绑定手机号后享受更多服务')
	const avatarUrl = ref('/static/default-avatar.png')
	const waitPayCount = ref(0)
	const waitSendCount = ref(0)
	const waitReceiveCount = ref(0)
	const completedCount = ref(0)
	const userRole = ref(0)
	// 商家订单统计
	const merchantWaitSendCount = ref(0)
	const merchantShippingCount = ref(0)
	const merchantCompletedCount = ref(0)
	//待确认收货提醒数量
	const pendingConfirmCount = ref(0)
	
	//商家状态
	const merchantStatus = ref(null) // null-未申请, 0-审核中, 1-已通过, 2-已拒绝
	
	// 添加违规通知状态
	const unreadCount = ref(0)
	
	// 自定义弹窗控制
	const showAdminModal = ref(false)      // 管理员弹窗
	const showServiceModal = ref(false)    // 客服弹窗
	
	// 加载未读通知数量
	const loadUnreadCount = async () => {
	    const token = uni.getStorageSync('token')
	    if (!token) {
	        unreadCount.value = 0
	        return
	    }
	    try {
	        const res = await getUnreadCount()
	        unreadCount.value = res.data || 0
	    } catch (error) {
	        console.error('获取未读通知数失败', error)
	    }
	}
	
	// 跳转到通知列表
	const goToNotification = () => {
	    if (!hasToken.value) {
	        showLoginSelect()
	        return
	    }
	    uni.navigateTo({
	        url: '/pages/notification/list'
	    })
	}
	
	// 打开联系管理员弹窗  	商家-联系后台管理员
	const contactAdmin = () => {
		showAdminModal.value = true
	}
	
	// 拨打管理员电话
	const callAdmin = () => {
		showAdminModal.value = false
		uni.makePhoneCall({
			phoneNumber: '4008889999',
			success: () => {
				// 拨打电话成功
			},
			fail: (err) => {
				// 用户取消或失败，静默处理
				if (err.errMsg && err.errMsg.includes('cancel')) {
					console.log('用户取消拨打')
				} else {
					console.log('拨打电话失败:', err)
				}
			}
		})
	}
	
	//拨打客服电话
	const callService = () => {
		showServiceModal.value = false
		uni.makePhoneCall({
			phoneNumber: '4008888888',
			fail: (err) => {
				console.log('拨打电话取消或失败:', err)
			}
		})
	}

	//  商家状态计算属性 
	const merchantIcon = computed(() => {
		const status = merchantStatus.value
		if (status === null) return '🏪'
		if (status === 0) return '⏳'
		if (status === 1) return '🏪'
		if (status === 2) return '❌'
		return '🏪'
	})
	
	// 判断当前用户是否为商家
	const isMerchant = computed(() => {
		return userRole.value == 1
	})

	const merchantTitle = computed(() => {
		const status = merchantStatus.value
		if (status === null) return '申请成为商家'
		if (status === 0) return '您的申请还在审核中...'
		if (status === 1) return '商家中心'
		if (status === 2) return '申请被拒绝'
		return '申请成为商家'
	})

	const merchantTitleColor = computed(() => {
		const status = merchantStatus.value
		if (status === null) return '#FF6B35'
		if (status === 0) return '#D48806'
		if (status === 1) return '#52C41A'
		if (status === 2) return '#FF4D4F'
		return '#FF6B35'
	})

	const merchantDesc = computed(() => {
		const status = merchantStatus.value
		if (status === null) return '开启您的店铺，赚取收益'
		if (status === 0) return '请耐心等待管理员审核'
		if (status === 1) return '管理您的店铺和商品'
		if (status === 2) return '管理员拒绝您的申请，请检查申请是否合规！'
		return '开启您的店铺，赚取收益'
	})

	const merchantDescColor = computed(() => {
		const status = merchantStatus.value
		if (status === null) return '#999'
		if (status === 0) return '#D48806'
		if (status === 1) return '#52C41A'
		if (status === 2) return '#FF4D4F'
		return '#999'
	})

	const merchantArrowColor = computed(() => {
		const status = merchantStatus.value
		if (status === null) return '#FF6B35'
		if (status === 0) return '#D48806'
		if (status === 1) return '#52C41A'
		if (status === 2) return '#FF4D4F'
		return '#FF6B35'
	})

	//  加载商家申请状态 
	const loadMerchantStatus = async () => {
		// 如果不是商家，不调用接口
		if (!isMerchant.value) {
			merchantStatus.value = null
			return
		}
		
		const token = uni.getStorageSync('token')
		if (!token) {
			merchantStatus.value = null
			return
		}
	
		try {
			const res = await request({
				url: '/merchant/apply/status'
			})
			if (res && res.code === 200 && res.data) {
				const status = res.data.auditStatus
				if (status !== null && status !== undefined && status >= 0) {
					merchantStatus.value = status
				} else {
					merchantStatus.value = null
				}
			} else {
				merchantStatus.value = null
			}
		} catch (error) {
			// 静默处理
			console.log('📌 商家状态获取跳过（非商家）')
			merchantStatus.value = null
		}
	}
	//处理商家入口点击
	const handleMerchantClick = () => {
		const status = merchantStatus.value
		
		// 审核中 - 跳转到申请页面查看状态
		if (status === 0) {
			uni.navigateTo({
				url: '/pages/merchant/apply'
			})
			return
		}
		
		// 已通过 - 进入商家中心
		if (status === 1) {
			uni.navigateTo({
				url: '/pages/merchant/index'
			})
			return
		}
		
		// 已拒绝或未申请 - 跳转到申请页面
		uni.navigateTo({
			url: '/pages/merchant/apply'
		})
	}

	// 更新所有显示数据
	const updateDisplayData = () => {
		const token = uni.getStorageSync('token')
		hasToken.value = !!token
	
		if (token) {
			const stored = uni.getStorageSync('userInfo')
			if (stored) {
				try {
					const info = typeof stored === 'string' ? JSON.parse(stored) : stored
					nicknameText.value = info.nickname || '用户'
					phoneText.value = info.phone || '绑定手机号后享受更多服务'
					userRole.value = info.role || 0  
	
					let avatar = info.avatar
	
					const isInvalid = !avatar ||
						typeof avatar !== 'string' ||
						avatar === '' ||
						avatar === 'null' ||
						avatar === 'undefined' ||
						avatar.includes('[object Object]')
	
					if (isInvalid) {
						avatar = '/static/icon/default-avatar.png'
					} else if (avatar.startsWith('/uploads/')) {
						avatar = 'http://localhost:8080' + avatar
					} else if (!avatar.startsWith('http')) {
						avatar = '/static/icon/default-avatar.png'
					}
					avatarUrl.value = avatar
				} catch (e) {
					console.error('解析用户信息失败:', e)
					avatarUrl.value = '/static/icon/default-avatar.png'
					userRole.value = 0
				}
			}
		} else {
			nicknameText.value = '用户'
			phoneText.value = '绑定手机号后享受更多服务'
			avatarUrl.value = '/static/icon/default-avatar.png'
			userRole.value = 0
		}
	}

	// 加载待确认收货提醒
	const loadPendingConfirmCount = async () => {
		const token = uni.getStorageSync('token')
		if (!token) {
			pendingConfirmCount.value = 0
			return
		}
		try {
			const res = await request({
				url: '/order/pendingConfirmCount'
			})
			pendingConfirmCount.value = res.data || 0
		} catch (error) {
			console.error('获取待确认收货提醒失败', error)
		}
	}

	const showLoginSelect = () => {
		if (hasToken.value) return

		// 直接跳转到登录页，显示历史账号和登录按钮
		uni.navigateTo({
			url: '/pages/login/index',
			fail: (err) => {
				uni.navigateTo({
					url: '/pages/login/index'
				})
			}
		})
	}

	const loadUserInfo = async () => {
		const token = uni.getStorageSync('token')
		if (!token) {
			updateDisplayData()
			return
		}
		try {
			const res = await request({
				url: '/user/info'
			})
			// 保存到 storage
			uni.setStorageSync('userInfo', JSON.stringify(res.data))
			// 更新显示
			updateDisplayData()
		} catch (error) {
			if (error.code === 401) {
				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')
				updateDisplayData()
			}
		}
	}

	const loadOrderCount = async () => {
		const token = uni.getStorageSync('token')
		if (!token) {
			waitPayCount.value = 0
			waitSendCount.value = 0
			waitReceiveCount.value = 0
			completedCount.value = 0
			return
		}
		try {
			const res = await request({
				url: '/order/count'
			})
			waitPayCount.value = res.data.waitPay || 0
			waitSendCount.value = res.data.waitSend || 0
			waitReceiveCount.value = res.data.waitReceive || 0
			completedCount.value = res.data.completed || 0
		} catch (error) {
			console.error('获取订单统计失败', error)
		}
	}
	
	// 加载商家订单统计
	const loadMerchantOrderCount = async () => {
		// 如果不是商家，直接返回，不调用接口
		if (!isMerchant.value) {
			// console.log('📌 普通用户，跳过加载商家订单统计')
			merchantWaitSendCount.value = 0
			merchantShippingCount.value = 0
			merchantCompletedCount.value = 0
			return
		}
		
		const token = uni.getStorageSync('token')
		if (!token) {
			merchantWaitSendCount.value = 0
			merchantShippingCount.value = 0
			merchantCompletedCount.value = 0
			return
		}
		try {
			const res = await request({
				url: '/merchant/order/statistics'
			})
			merchantWaitSendCount.value = res.data.waitSend || 0
			merchantShippingCount.value = res.data.waitReceive || 0
			merchantCompletedCount.value = res.data.completed || 0
		} catch (error) {
			// 静默处理，不输出错误日志
			// console.log('📌 商家订单统计获取跳过（非商家）')
		}
	}

	const refreshData = async () => {
		await loadUserInfo()  // 确保用户信息已更新
		await loadOrderCount()
		await loadMerchantOrderCount()
		await loadPendingConfirmCount()
		await loadMerchantStatus()
		await loadUnreadCount()
	}

	const goToSettings = () => {
		uni.navigateTo({
			url: '/pages/settings/index'
		})
	}
	//用户- 跳转用户订单列表
	const goToOrderList = (status) => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		let url = '/pages/order/list'
		if (status !== null && status !== undefined) {
			url += `?status=${status}`
		}
		uni.navigateTo({
			url
		})
	}
	
	// 商家 - 跳转商家订单列表
	const goToMerchantOrderList = (status) => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		let url = '/pages/merchant/order/list'
		if (status !== null && status !== undefined) {
			url += `?status=${status}`
		}
		uni.navigateTo({ url })
	}


	const goToAddress = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({
			url: '/pages/address/list'
		})
	}

	const goToCollect = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({
			url: '/pages/collect/index'
		})
	}
	//用户 - 跳转用户评价列表（用户发出的评价）
	const goToComment = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({
			url: '/pages/comment/list'
		})
	}
	
	// 商家 - 跳转商品评价列表（商家收到的评价）
	const goToMerchantComment = () => {
	    if (!hasToken.value) {
	        showLoginSelect()
	        return
	    }
	    
	    //检查用户是否为商家
	    const userInfo = uni.getStorageSync('userInfo')
	    let user = null
	    try {
	        user = userInfo ? (typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo) : null
	    } catch (e) {
	        user = null
	    }
	    
	    if (!user || user.role !== 1) {
	        uni.showToast({ 
	            title: '您还不是商家，请先申请', 
	            icon: 'none' 
	        })
	        return
	    }
	    
	    uni.navigateTo({
	        url: '/pages/merchant/comment/list'
	    })
	}

	const goToBrowse = () => {
		if (!hasToken.value) {
			showLoginSelect()
			return
		}
		uni.navigateTo({
			url: '/pages/browse/index'
		})
	}

	// 用户-联系商家/客服
	// 🔥 用户-联系客服（打开自定义弹窗）
	const contactService = () => {
	    showServiceModal.value = true
	}

	const goToAbout = () => {
		uni.navigateTo({
			url: '/pages/about/index'
		})
	}

	const handleLogout = () => {
		uni.showModal({
			title: '提示',
			content: '确定要退出登录吗？',
			success: (res) => {
				if (res.confirm) {
					// 注意：先保存当前用户信息到历史账号，再清除
					const token = uni.getStorageSync('token')
					const userInfo = uni.getStorageSync('userInfo')

					if (token && userInfo) {
						try {
							// 保存当前账号到历史记录
							let user = typeof userInfo === 'string' ? JSON.parse(userInfo) : userInfo
							// 添加空值检查
							if (user) {
								saveAccount({
									type: user.phone ? ACCOUNT_TYPE.PHONE : ACCOUNT_TYPE.WECHAT,
									phone: user.phone || '',
									openid: user.openid || '',
									nickname: user.nickname || '',
									avatar: user.avatar || '',
									userId: user.id || user.userId,
									lastLoginTime: new Date().toISOString()
								})
							}
						} catch (e) {
							console.error('保存账号失败', e)
						}
					}

					// 清除登录信息
					uni.removeStorageSync('token')
					uni.removeStorageSync('userInfo')
					updateDisplayData()
					waitPayCount.value = 0
					waitSendCount.value = 0
					waitReceiveCount.value = 0
					completedCount.value = 0
					merchantStatus.value = null

					// 发送账号刷新事件
					uni.$emit('refreshAccounts')

					uni.showToast({
						title: '已退出',
						icon: 'success'
					})
					setTimeout(() => {
						uni.reLaunch({
							url: '/pages/index/index'
						})
					}, 1000)
				}
			}
		})
	}

	const handleLoginSuccess = () => {
		setTimeout(() => {
			refreshData()
		}, 300)
	}

	// 点击头像弹出操作菜单
	const handleAvatarClick = () => {
		if (!hasToken.value) return
		if (!avatarUrl.value || avatarUrl.value === '/static/default-avatar.png') {
			uni.showToast({
				title: '暂无头像',
				icon: 'none'
			})
			return
		}

		uni.showActionSheet({
			itemList: ['预览图片', '保存图片'],
			success: (res) => {
				if (res.tapIndex === 0) {
					// 预览图片
					uni.previewImage({
						urls: [avatarUrl.value],
						current: 0,
						indicator: 'number'
					})
				} else if (res.tapIndex === 1) {
					// 保存图片
					saveAvatarToAlbum()
				}
			}
		})
	}

	// 保存头像到相册
	const saveAvatarToAlbum = () => {
		uni.showLoading({
			title: '保存中...',
			mask: true
		})

		uni.downloadFile({
			url: avatarUrl.value,
			success: (res) => {
				uni.hideLoading()
				if (res.statusCode === 200) {
					uni.saveImageToPhotosAlbum({
						filePath: res.tempFilePath,
						success: () => {
							uni.showModal({
								title: '保存成功',
								content: '头像已保存到相册',
								showCancel: false,
								confirmText: '知道了'
							})
						},
						fail: (err) => {
							if (err.errMsg.includes('auth deny') || err.errMsg.includes(
									'authorize')) {
								uni.showModal({
									title: '提示',
									content: '需要相册权限才能保存图片，请在设置中开启',
									confirmText: '去设置',
									success: (modalRes) => {
										if (modalRes.confirm) {
											uni.openSetting()
										}
									}
								})
							} else {
								uni.showModal({
									title: '保存失败',
									content: '保存图片到相册失败，请重试',
									showCancel: false,
									confirmText: '知道了'
								})
							}
						}
					})
				} else {
					uni.showModal({
						title: '提示',
						content: '获取图片失败，请检查网络',
						showCancel: false,
						confirmText: '知道了'
					})
				}
			},
			fail: () => {
				uni.hideLoading()
				uni.showModal({
					title: '提示',
					content: '网络错误，请重试',
					showCancel: false,
					confirmText: '知道了'
				})
			}
		})
	}

	onLoad(() => {
		uni.$on('loginSuccess', handleLoginSuccess)
		uni.$on('userInfoUpdated', () => {
			refreshData()
		})
		uni.$on('refreshUser', () => { 
			refreshData()
		})
		uni.$on('updateUnreadCount', (count) => {
			unreadCount.value = count
		})
		refreshData()
	})

	onShow(() => {
		// 直接刷新数据
		refreshData()
	})

	onUnload(() => {
		uni.$off('loginSuccess')
		uni.$off('userInfoUpdated')
		uni.$off('refreshUser') 
	})
</script>

<style scoped>
	.user {
		min-height: 100vh;
		background-color: #f5f5f5;
		padding-bottom: 30rpx;
	}

	.user-header {
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
		padding: 40rpx 30rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.user-info {
		display: flex;
		align-items: center;
		gap: 24rpx;
		flex: 1;
	}

	.avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		border: 4rpx solid rgba(255, 255, 255, 0.5);
	}

	.info-text {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.nickname {
		font-size: 36rpx;
		font-weight: bold;
		color: white;
	}

	.tips {
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.8);
	}

	.settings {
		padding: 16rpx;
	}

	.settings-icon {
		font-size: 44rpx;
		color: white;
	}

	.order-status {
		background-color: white;
		display: flex;
		margin: -30rpx 30rpx 20rpx;
		border-radius: 20rpx;
		padding: 30rpx 0;
		box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
	}

	.status-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16rpx;
	}

	.status-num {
		font-size: 36rpx;
		font-weight: bold;
		color: #FF6B35;
	}

	.status-name {
		font-size: 26rpx;
		color: #666;
	}

	.menu-list {
		background-color: white;
		margin: 20rpx 30rpx;
		border-radius: 20rpx;
		overflow: hidden;
	}

	.menu-item {
		padding: 30rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		border-bottom: 1rpx solid #f0f0f0;
		font-size: 28rpx;
	}

	.menu-item:last-child {
		border-bottom: none;
	}

	.menu-left {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.menu-icon {
		font-size: 36rpx;
	}

	.arrow-icon {
		width: 32rpx;
		height: 32rpx;
	}

	.logout-btn {
		margin: 40rpx 60rpx;
		background-color: white;
		color: #FF4D4F;
		border: 1rpx solid #FF4D4F;
		border-radius: 60rpx;
		font-size: 28rpx;
		padding: 24rpx 0;
	}

	/* 提醒横幅样式 */
	.reminder-banner {
		background-color: #FEF0E0;
		margin: 16rpx 30rpx;
		padding: 20rpx 24rpx;
		border-radius: 12rpx;
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.reminder-icon {
		font-size: 32rpx;
	}

	.reminder-text {
		flex: 1;
		font-size: 24rpx;
		color: #D48806;
	}

	.reminder-action {
		font-size: 26rpx;
		color: #FAAD14;
		font-weight: 500;
	}

	/* 商家相关样式 */
	.merchant-entry {
		background: linear-gradient(135deg, #FFF3E8, #FFE8D6);
		margin: 20rpx 30rpx;
		padding: 24rpx 30rpx;
		border-radius: 16rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		border: 1rpx solid rgba(255, 107, 53, 0.2);
	}

	.merchant-left {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.merchant-icon {
		font-size: 48rpx;
	}

	.merchant-title {
		font-size: 28rpx;
		font-weight: 600;
		display: block;
	}

	.merchant-desc {
		font-size: 22rpx;
		display: block;
		margin-top: 4rpx;
	}

	.merchant-arrow {
		font-size: 40rpx;
	}
	
	/* 自定义联系管理员弹窗 */
	.admin-modal-mask {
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
	
	.admin-modal {
		width: 640rpx;
		background: #ffffff;
		border-radius: 32rpx;
		overflow: hidden;
		animation: modalFadeIn 0.3s ease;
	}
	
	@keyframes modalFadeIn {
		from {
			transform: scale(0.9);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}
	
	.admin-modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 32rpx 32rpx 20rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}
	
	.admin-modal-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #333;
	}
	
	.admin-modal-close {
		font-size: 36rpx;
		color: #999;
		padding: 8rpx;
	}
	
	.admin-modal-body {
		padding: 32rpx;
	}
	
	.admin-info-item {
		display: flex;
		align-items: center;
		padding: 16rpx 0;
		border-bottom: 1rpx solid #f5f5f5;
		flex-wrap: nowrap;  /* 强制不换行 */
	}
	
	.admin-info-item:last-child {
		border-bottom: none;
	}
	
	.admin-info-icon {
		font-size: 32rpx;
		width: 48rpx;
		flex-shrink: 0;  /* 不压缩 */
	}
	
	.admin-info-label {
		font-size: 28rpx;
		color: #666;
		width: 180rpx;
		flex-shrink: 0;  /* 不压缩 */
		white-space: nowrap;  /* 文字不换行 */
	}
	
	.admin-info-value {
		font-size: 28rpx;
		color: #333;
		font-weight: 500;
		flex: 1;  /* 占据剩余空间 */
		white-space: nowrap;  /* 文字不换行 */
	}
	
	.admin-modal-footer {
		display: flex;
		border-top: 1rpx solid #f0f0f0;
	}
	
	.admin-modal-btn {
		flex: 1;
		text-align: center;
		padding: 28rpx 0;
		font-size: 30rpx;
	}
	
	.admin-modal-btn.cancel {
		color: #666;
		background: #f5f5f5;
	}
	
	.admin-modal-btn.confirm {
		color: #ffffff;
		background: linear-gradient(135deg, #FF6B35, #FF8C42);
	}
	
	.admin-modal-btn:active {
		opacity: 0.8;
	}
	
	/* 通知按钮样式 */
	.header-actions {
	    display: flex;
	    align-items: center;
	    gap: 16rpx;
	}
	
	.notification-btn {
	    position: relative;
	    padding: 8rpx;
	}
	
	.notification-icon {
	    font-size: 40rpx;
	    color: white;
	}
	
	.badge {
	    position: absolute;
	    top: -4rpx;
	    right: -8rpx;
	    min-width: 32rpx;
	    height: 32rpx;
	    background: #FF4D4F;
	    color: #fff;
	    font-size: 18rpx;
	    font-weight: 700;
	    border-radius: 50%;
	    display: flex;
	    align-items: center;
	    justify-content: center;
	    padding: 0 6rpx;
	    border: 2rpx solid #FF6B35;
	}
</style>