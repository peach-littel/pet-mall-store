// utils/request.js
const BASE_URL = 'http://172.20.159.5:8080/api'
const IMAGE_BASE_URL = 'http://172.20.159.5:8080'

// 递归处理图片URL
const processImageUrls = (obj) => {
	if (!obj) return obj

	// 如果是字符串，检查是否是图片路径
	if (typeof obj === 'string') {
		// 如果是相对路径，拼接完整URL
		if (obj.startsWith('/uploads/')) {
			return IMAGE_BASE_URL + obj
		}
		// 如果包含 localhost，替换为实际IP
		if (obj.includes('localhost:8080')) {
			return obj.replace(/http:\/\/localhost:8080/g, IMAGE_BASE_URL)
		}
		return obj
	}

	// 如果是数组，处理每个元素
	if (Array.isArray(obj)) {
		return obj.map(item => processImageUrls(item))
	}

	// 如果是对象，处理每个属性
	if (typeof obj === 'object') {
		// 需要处理的图片字段列表
		const imageFields = ['imgUrl', 'coverImg', 'avatar', 'skuImg', 'productImg', 'productImage']

		for (let key in obj) {
			if (obj.hasOwnProperty(key)) {
				// 如果是图片字段，直接处理
				if (imageFields.includes(key) && typeof obj[key] === 'string') {
					let value = obj[key]
					if (value && !value.startsWith('http')) {
						obj[key] = IMAGE_BASE_URL + value
					} else if (value && value.includes('localhost')) {
						obj[key] = value.replace(/http:\/\/localhost:8080/g, IMAGE_BASE_URL)
					}
				}
				// 递归处理嵌套对象
				else if (typeof obj[key] === 'object') {
					obj[key] = processImageUrls(obj[key])
				}
			}
		}
	}

	return obj
}

// 请求拦截器
const request = (options) => {
	console.log('[request] 发起请求:', options.url)
	console.log('[request] 请求参数:', options.params || options.data)

	return new Promise((resolve, reject) => {
		const token = uni.getStorageSync('token')

		// 构建完整URL，处理params参数（GET/PUT/DELETE的查询参数）
		let url = BASE_URL + options.url
		let data = null

		// 处理 params（用于URL查询参数）
		if (options.params && Object.keys(options.params).length > 0) {
			const queryString = Object.keys(options.params)
				.filter(key => options.params[key] !== undefined && options.params[key] !== null)
				.map(key => `${encodeURIComponent(key)}=${encodeURIComponent(options.params[key])}`)
				.join('&')
			if (queryString) {
				url += (url.includes('?') ? '&' : '?') + queryString
			}
		}

		// 处理 data（用于请求体）
		if (options.data) {
			data = options.data
		}

		console.log('[request] 完整URL:', url)

		// 添加超时处理，防止无限等待
		const timeout = setTimeout(() => {
			uni.hideLoading()
			reject(new Error('请求超时'))
		}, 30000)

		uni.request({
			url: url,
			method: options.method || 'GET',
			data: data,
			timeout: 15000,
			header: {
				'Authorization': token || '',
				'Content-Type': 'application/json',
				...options.header
			},
			success: (res) => {
				clearTimeout(timeout)
				if (res.statusCode === 200) {
					if (res.data.code === 200) {
						// 处理响应数据中的图片URL
						const processedData = processImageUrls(res.data)
						resolve(processedData)
					} else if (res.data.code === 401) {
						// token过期，清除登录信息，但不立即跳转避免循环
						uni.removeStorageSync('token')
						uni.removeStorageSync('userInfo')
						// 只在非登录页面跳转
						const pages = getCurrentPages()
						const currentPage = pages[pages.length - 1]
						if (currentPage && currentPage.route !== 'pages/login/index') {
							uni.showToast({
								title: '登录已过期，请重新登录',
								icon: 'none'
							})
							setTimeout(() => {
								uni.reLaunch({
									url: '/pages/login/index'
								})
							}, 1500)
						}
						reject(res.data)
					} else {
						uni.showToast({
							title: res.data.msg || '请求失败',
							icon: 'none'
						})
						reject(res.data)
					}
				} else {
					uni.showToast({
						title: '网络错误',
						icon: 'none'
					})
					reject(res)
				}
			},
			fail: (err) => {
				clearTimeout(timeout)
				uni.hideLoading()
				console.error('请求失败:', err)
				reject(err)
			}
		})
	})
}

// 封装常用方法
export const get = (url, data, params) => request({
	url,
	method: 'GET',
	data,
	params
})

export const post = (url, data) => request({
	url,
	method: 'POST',
	data
})

export const put = (url, data, params) => request({
	url,
	method: 'PUT',
	data,
	params
})

export const del = (url, data) => request({
	url,
	method: 'DELETE',
	data
})

export default request