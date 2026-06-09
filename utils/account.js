// 存储账号的key
const ACCOUNTS_KEY = 'login_accounts'
const CURRENT_ACCOUNT_KEY = 'current_account'
const DEVICE_ID_KEY = 'device_id'

// 账号类型
export const ACCOUNT_TYPE = {
	PHONE: 'phone',
	WECHAT: 'wechat'
}

// 获取设备唯一标识
export const getDeviceId = () => {
	try {
		let deviceId = uni.getStorageSync(DEVICE_ID_KEY)
		if (!deviceId) {
			// 使用新的API获取设备信息
			let brand = '',
				model = '',
				deviceIdValue = ''

			// 微信小程序环境
			// #ifdef MP-WEIXIN
			try {
				const deviceInfo = wx.getDeviceInfo()
				brand = deviceInfo.brand || ''
				model = deviceInfo.model || ''
				deviceIdValue = deviceInfo.deviceId || ''
			} catch (e) {
				console.log('getDeviceInfo failed', e)
			}
			// #endif

			// 如果没有获取到，使用备用方案
			if (!brand && !model) {
				const systemInfo = uni.getSystemInfoSync()
				brand = systemInfo.brand || ''
				model = systemInfo.model || ''
				deviceIdValue = systemInfo.deviceId || ''
			}

			deviceId = `${brand}_${model}_${deviceIdValue}`

			// 如果生成的ID为空或无效，使用时间戳+随机数
			if (!deviceId || deviceId === '__' || deviceId === '____') {
				deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
			}
			uni.setStorageSync(DEVICE_ID_KEY, deviceId)
			console.log('生成新设备ID:', deviceId)
		}
		return deviceId
	} catch (error) {
		console.error('获取设备ID失败', error)
		return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
	}
}

// 保存登录账号（自动记录设备ID）
export const saveAccount = (accountInfo) => {
  try {
    let accounts = uni.getStorageSync(ACCOUNTS_KEY) || []
    const currentDeviceId = getDeviceId()
    
    // 确保 accountInfo 包含 userId
    console.log('保存账号信息:', accountInfo)
    
    const existingIndex = accounts.findIndex(item => 
      item.type === accountInfo.type && 
      ((item.type === ACCOUNT_TYPE.PHONE && item.phone === accountInfo.phone) ||
       (item.type === ACCOUNT_TYPE.WECHAT && item.openid === accountInfo.openid))
    )
    
    const newAccount = {
      ...accountInfo,
      deviceId: currentDeviceId,
      lastLoginTime: new Date().toISOString()
    }
    
    // 确保 userId 存在
    if (!newAccount.userId && accountInfo.userId) {
      newAccount.userId = accountInfo.userId
    }
    
    if (existingIndex !== -1) {
      accounts[existingIndex] = newAccount
    } else {
      accounts.push(newAccount)
    }
    
    accounts.sort((a, b) => new Date(b.lastLoginTime) - new Date(a.lastLoginTime))
    
    if (accounts.length > 10) {
      accounts = accounts.slice(0, 10)
    }
    
    uni.setStorageSync(ACCOUNTS_KEY, accounts)
    uni.setStorageSync(CURRENT_ACCOUNT_KEY, accountInfo)
    
    console.log('账号保存成功:', newAccount)
  } catch (error) {
    console.error('保存账号失败', error)
  }
}

// 获取当前设备的历史账号（只显示同一设备的账号）
export const getAccounts = () => {
	try {
		const allAccounts = uni.getStorageSync(ACCOUNTS_KEY) || []
		const currentDeviceId = getDeviceId()

		// 只返回当前设备的账号
		const deviceAccounts = allAccounts.filter(account => account.deviceId === currentDeviceId)

		// 按最后登录时间排序
		deviceAccounts.sort((a, b) => new Date(b.lastLoginTime) - new Date(a.lastLoginTime))

		console.log('当前设备ID:', currentDeviceId)
		console.log('当前设备账号:', deviceAccounts.length, '个')

		return deviceAccounts
	} catch (error) {
		console.error('获取账号列表失败', error)
		return []
	}
}

// 获取所有历史账号（不限制设备，用于调试）
export const getAllAccounts = () => {
	try {
		return uni.getStorageSync(ACCOUNTS_KEY) || []
	} catch (error) {
		console.error('获取所有账号失败', error)
		return []
	}
}

// 删除账号（只能删除当前设备的账号）
export const deleteAccount = (accountId) => {
	try {
		let accounts = uni.getStorageSync(ACCOUNTS_KEY) || []
		const currentDeviceId = getDeviceId()

		// 只删除当前设备的账号
		accounts = accounts.filter(item => {
			const isMatching = item.type === accountId.type &&
				((item.type === ACCOUNT_TYPE.PHONE && item.phone === accountId.phone) ||
					(item.type === ACCOUNT_TYPE.WECHAT && item.openid === accountId.openid))
			// 如果是当前设备的账号才删除，否则保留
			return !(isMatching && item.deviceId === currentDeviceId)
		})

		uni.setStorageSync(ACCOUNTS_KEY, accounts)
		console.log('账号删除成功')
		return true
	} catch (error) {
		console.error('删除账号失败', error)
		return false
	}
}

// 清除当前设备的所有账号
export const clearCurrentDeviceAccounts = () => {
	try {
		let accounts = uni.getStorageSync(ACCOUNTS_KEY) || []
		const currentDeviceId = getDeviceId()

		// 只清除当前设备的账号
		accounts = accounts.filter(item => item.deviceId !== currentDeviceId)

		uni.setStorageSync(ACCOUNTS_KEY, accounts)
		console.log('当前设备所有账号已清除')
		return true
	} catch (error) {
		console.error('清除账号失败', error)
		return false
	}
}

// 清除所有账号（所有设备）
export const clearAllAccounts = () => {
	try {
		uni.removeStorageSync(ACCOUNTS_KEY)
		uni.removeStorageSync(CURRENT_ACCOUNT_KEY)
		// 注意：不删除 DEVICE_ID_KEY，保留设备ID
		console.log('所有账号已清除')
	} catch (error) {
		console.error('清除账号失败', error)
	}
}

// 获取当前登录账号
export const getCurrentAccount = () => {
	try {
		return uni.getStorageSync(CURRENT_ACCOUNT_KEY) || null
	} catch (error) {
		return null
	}
}

// 重置设备ID（用于调试）
export const resetDeviceId = () => {
	try {
		uni.removeStorageSync(DEVICE_ID_KEY)
		console.log('设备ID已重置')
		return getDeviceId()
	} catch (error) {
		console.error('重置设备ID失败', error)
		return null
	}
}