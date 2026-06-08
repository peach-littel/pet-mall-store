// utils/account.js

// 存储账号的key
const ACCOUNTS_KEY = 'login_accounts'
const CURRENT_ACCOUNT_KEY = 'current_account'

// 账号类型
export const ACCOUNT_TYPE = {
  PHONE: 'phone',
  WECHAT: 'wechat'
}

// 保存登录账号
export const saveAccount = (accountInfo) => {
  try {
    // 获取已有的账号列表
    let accounts = uni.getStorageSync(ACCOUNTS_KEY) || []
    
    // 检查是否已存在相同账号
    const existingIndex = accounts.findIndex(item => 
      item.type === accountInfo.type && 
      ((item.type === ACCOUNT_TYPE.PHONE && item.phone === accountInfo.phone) ||
       (item.type === ACCOUNT_TYPE.WECHAT && item.openid === accountInfo.openid))
    )
    
    if (existingIndex !== -1) {
      // 更新已有账号的信息
      accounts[existingIndex] = {
        ...accounts[existingIndex],
        ...accountInfo,
        lastLoginTime: new Date().toISOString()
      }
    } else {
      // 添加新账号
      accounts.push({
        ...accountInfo,
        lastLoginTime: new Date().toISOString()
      })
    }
    
    // 按最后登录时间排序
    accounts.sort((a, b) => new Date(b.lastLoginTime) - new Date(a.lastLoginTime))
    
    // 最多保留5个账号
    if (accounts.length > 5) {
      accounts = accounts.slice(0, 5)
    }
    
    uni.setStorageSync(ACCOUNTS_KEY, accounts)
    
    // 保存当前登录账号
    uni.setStorageSync(CURRENT_ACCOUNT_KEY, accountInfo)
    
    console.log('账号保存成功:', accountInfo)
  } catch (error) {
    console.error('保存账号失败', error)
  }
}

// 获取所有历史账号
export const getAccounts = () => {
  try {
    return uni.getStorageSync(ACCOUNTS_KEY) || []
  } catch (error) {
    console.error('获取账号列表失败', error)
    return []
  }
}

// 删除账号
export const deleteAccount = (accountId) => {
  try {
    let accounts = uni.getStorageSync(ACCOUNTS_KEY) || []
    accounts = accounts.filter(item => 
      !(item.type === accountId.type && 
        ((item.type === ACCOUNT_TYPE.PHONE && item.phone === accountId.phone) ||
         (item.type === ACCOUNT_TYPE.WECHAT && item.openid === accountId.openid)))
    )
    uni.setStorageSync(ACCOUNTS_KEY, accounts)
    console.log('账号删除成功')
    return true
  } catch (error) {
    console.error('删除账号失败', error)
    return false
  }
}

// 清除所有账号（退出所有登录）
export const clearAllAccounts = () => {
  try {
    uni.removeStorageSync(ACCOUNTS_KEY)
    uni.removeStorageSync(CURRENT_ACCOUNT_KEY)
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