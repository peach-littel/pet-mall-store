// utils/image.js

const BASE_URL = 'http://localhost:8080'

export const getImageUrl = (img, defaultImg = '/static/icon/logo.png') => {
	if (!img) return defaultImg

	// 如果是数组，取第一个
	if (Array.isArray(img)) {
		if (img.length === 0) return defaultImg
		return getImageUrl(img[0], defaultImg)
	}

	if (typeof img !== 'string') {
		return defaultImg
	}

	//1. 处理 JSON 数组字符串（如 '["/uploads/1.jpg","/uploads/2.jpg"]'）
	if (img.startsWith('[') || img.includes('\\"')) {
		try {
			let cleanStr = img
			if (cleanStr.includes('\\"')) {
				cleanStr = cleanStr.replace(/\\"/g, '"')
			}
			const parsed = JSON.parse(cleanStr)
			if (Array.isArray(parsed) && parsed.length > 0) {
				return getImageUrl(parsed[0], defaultImg)
			}
		} catch (e) {
			// 不是有效的JSON，继续
		}
	}

	//2. 处理逗号分隔的字符串（如 "/uploads/1.jpg,/uploads/2.jpg"）
	if (img.includes(',') && !img.startsWith('http')) {
		const firstImg = img.split(',')[0].trim()
		if (firstImg) {
			return getImageUrl(firstImg, defaultImg)
		}
	}

	// 3. 处理包含 "http" 的完整URL
	if (img.startsWith('http://') || img.startsWith('https://')) {
		// 替换本机IP为localhost
		if (img.includes('127.0.0.1') || img.includes('172.20.159.5') || img.includes('10.220.73.5')) {
			return img.replace(/http:\/\/127\.0\.0\.1|http:\/\/172\.20\.159\.5|http:\/\/10\.220\.73\.5/g,
				'http://localhost')
		}
		return img
	}

	// 4. 处理相对路径
	if (img.startsWith('/uploads/')) {
		return BASE_URL + img
	}

	if (img.startsWith('uploads/')) {
		return BASE_URL + '/' + img
	}

	// 5. 处理其他相对路径
	if (img.startsWith('/')) {
		return BASE_URL + img
	}

	// 6. 如果都不匹配，尝试拼接
	if (img && !img.startsWith('http') && !img.startsWith('/')) {
		return BASE_URL + '/uploads/' + img
	}

	return defaultImg
}

/**
 * 获取图片列表（用于多图展示）
 * @param {string|array} images - 图片数据
 * @returns {array} 图片URL数组
 */
export const getImageList = (images) => {
	if (!images) return []

	// 如果已经是数组
	if (Array.isArray(images)) {
		return images.map(img => getImageUrl(img))
	}

	if (typeof images === 'string') {
		// 1. 尝试解析 JSON 数组
		try {
			let cleanStr = images
			if (cleanStr.includes('\\"')) {
				cleanStr = cleanStr.replace(/\\"/g, '"')
			}
			const parsed = JSON.parse(cleanStr)
			if (Array.isArray(parsed)) {
				return parsed.map(img => getImageUrl(img))
			}
		} catch (e) {
			// 不是JSON，尝试逗号分隔
		}

		// 2. 逗号分隔
		if (images.includes(',')) {
			return images.split(',').map(img => getImageUrl(img.trim()))
		}

		// 3. 单张图片
		const singleImg = getImageUrl(images)
		return singleImg ? [singleImg] : []
	}

	return []
}

/**
 * 检查是否是有效的图片URL
 */
export const isValidImage = (url) => {
	if (!url) return false
	if (typeof url !== 'string') return false
	return url.startsWith('http://') ||
		url.startsWith('https://') ||
		url.startsWith('/uploads/') ||
		url.startsWith('uploads/')
}