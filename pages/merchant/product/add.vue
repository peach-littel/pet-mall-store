<template>
	<view class="product-form">
		<view class="form-group">
			<text class="label">商品名称 <text class="required">*</text></text>
			<input v-model="form.name" placeholder="请输入商品名称" class="input" />
		</view>

		<view class="form-group">
			<text class="label">商品分类 <text class="required">*</text></text>
			<picker :range="categories" range-key="name" @change="onCategoryChange">
				<view class="picker-value">{{ form.categoryName || '请选择分类' }}</view>
			</picker>
		</view>

		<view class="form-group">
			<text class="label">商品图片 <text class="required">*</text></text>
			<view class="upload-list">
				<view class="upload-item" v-for="(img, idx) in form.imageList" :key="idx">
					<image :src="img" mode="aspectFill" />
					<view class="delete-btn" @click="removeImage(idx)">×</view>
				</view>
				<view class="upload-btn" @click="chooseImage" v-if="form.imageList.length < 6">
					<text>+</text>
					<text class="upload-tip">上传图片</text>
				</view>
			</view>
		</view>

		<view class="form-row">
			<view class="form-group half">
				<text class="label">售价 <text class="required">*</text></text>
				<input v-model="form.price" type="digit" placeholder="0.00" class="input" />
			</view>
			<view class="form-group half">
				<text class="label">库存 <text class="required">*</text></text>
				<input v-model="form.stock" type="number" placeholder="0" class="input" />
			</view>
		</view>

		<!--商品详情（支持图文混排-->
		<view class="form-group">
			<text class="label">商品详情</text>
			
			<!-- 富文本工具栏 -->
			<view class="editor-toolbar">
				<view class="toolbar-btn" @click="insertText">
					<text class="toolbar-icon">📝</text>
					<text class="toolbar-label">文字</text>
				</view>
				<view class="toolbar-btn" @click="chooseDetailImage">
					<text class="toolbar-icon">🖼️</text>
					<text class="toolbar-label">上传图片</text>
				</view>
				<view class="toolbar-btn" @click="clearContent">
					<text class="toolbar-icon">🗑️</text>
					<text class="toolbar-label">清空</text>
				</view>
				<!-- <view class="toolbar-btn" v-if="detailImageList.length > 0">
					<text class="toolbar-icon">📷</text>
					<text class="toolbar-label">{{ detailImageList.length }}张</text>
				</view> -->
			</view>

			<!-- 详情内容编辑区 -->
			<view class="detail-editor">
				<!-- 文本输入 -->
				<textarea 
					v-model="form.content" 
					placeholder="请输入商品详情文字..." 
					class="detail-textarea" 
				/>
				
				<!-- 详情图片列表 -->
				<view class="detail-images" v-if="detailImageList.length > 0">
					<view class="detail-image-item" v-for="(img, idx) in detailImageList" :key="idx">
						<image :src="img" mode="aspectFill" class="detail-img" />
						<view class="detail-img-delete" @click="removeDetailImage(idx)">×</view>
					</view>
				</view>
			</view>

			<!-- 预览区域 -->
			<!-- <view class="preview-section" v-if="form.content || detailImageList.length > 0">
				<text class="preview-label">📖 预览</text>
				<view class="preview-content">
					<text class="preview-text" v-if="form.content">{{ form.content }}</text>
					<view class="preview-images" v-if="detailImageList.length > 0">
						<image v-for="(img, idx) in detailImageList" :key="idx" :src="img" mode="widthFix" class="preview-img" />
					</view>
				</view>
			</view> -->
		</view>

		<!-- SKU规格 -->
		<view class="form-group">
			<text class="label">SKU规格</text>
			<view class="sku-list">
				<view class="sku-item" v-for="(sku, idx) in form.skuList" :key="idx">
					<input v-model="sku.skuName" placeholder="规格名" class="sku-input" />
					<input v-model="sku.skuPrice" type="digit" placeholder="价格" class="sku-input price" />
					<input v-model="sku.skuStock" type="number" placeholder="库存" class="sku-input stock" />
					<text class="sku-delete" @click="removeSku(idx)">×</text>
				</view>
			</view>
			<text class="add-sku" @click="addSku">+ 添加规格</text>
		</view>
		<!-- 推荐到热门 -->
		<view class="form-group">
		    <view class="switch-row">
		        <text class="label">推荐到热门</text>
		        <switch :checked="form.isRecommend" @change="e => form.isRecommend = e.detail.value" />
		        <text class="switch-desc">开启后商品将显示在首页热门推荐</text>
		    </view>
		</view>
		
		<!-- 特价商品 -->
		<view class="form-group">
		    <view class="switch-row">
		        <text class="label">特价商品</text>
		        <switch :checked="form.isSale" @change="e => form.isSale = e.detail.value" />
		        <text class="switch-desc">开启后商品将显示在特价活动专区</text>
		    </view>
		</view>
		
		<!-- 特价类型选择（仅在特价商品时显示） -->
		<view class="form-group" v-if="form.isSale">
		    <text class="label">特价类型</text>
		    <picker :range="saleTypes" range-key="label" @change="e => form.saleType = saleTypes[e.detail.value].value">
		        <view class="picker-value">{{ getSaleTypeLabel(form.saleType) }}</view>
		    </picker>
		</view>
		
		<!-- 特价原价（仅在特价商品时显示） -->
		<view class="form-group" v-if="form.isSale">
		    <text class="label">原价</text>
		    <input v-model="form.originPrice" type="digit" placeholder="请输入原价" class="input" />
		</view>
		
		<!-- 临期日期选择（仅在特价类型为临期特卖时显示） -->
		<view class="form-group" v-if="form.isSale && form.saleType === 'nearExpiry'">
		    <text class="label">过期日期 <text class="required">*</text></text>
		    <picker mode="date" @change="e => form.expireDate = e.detail.value">
		        <view class="picker-value">{{ form.expireDate || '请选择过期日期' }}</view>
		    </picker>
		</view>

		<!-- 底部占位 -->
		<view class="bottom-placeholder"></view>

		<!-- 底部按钮 -->
		<view class="submit-wrapper">
			<view class="submit-btn" @click="submitForm">
				<text class="btn-text">{{ submitting ? '提交中...' : '发布商品' }}</text>
				<view class="btn-loading" v-if="submitting"></view>
			</view>
		</view>
	</view>
</template>

<script setup>
	import {
		ref,
		onMounted
	} from 'vue'
	import request from '@/utils/request'

	const categories = ref([])
	const submitting = ref(false)
	const detailImageList = ref([])

	const form = ref({
		name: '',
		categoryId: null,
		categoryName: '',
		imageList: [],
		price: '',
		stock: '',
		content: '',
		skuList: [],
		isRecommend: false,    // 是否推荐到热门
		isSale: false,         // 是否特价商品
		saleType: 'nearExpiry', // 特价类型: nearExpiry(临期), blemish(微瑕), bulk(散装)
		originPrice: '',        // 原价
		expireDate: '' 
	})
	
	const saleTypes = [
	    { label: '⏰ 临期特卖', value: 'nearExpiry' },
	    { label: '✨ 微瑕清仓', value: 'blemish' },
	    { label: '📦 应急散装', value: 'bulk' }
	]
	
	const getSaleTypeLabel = (value) => {
	    if (!value) return '请选择特价类型'
	    const found = saleTypes.find(t => t.value === value)
	    return found ? found.label : '请选择特价类型'
	}

	const onCategoryChange = (e) => {
		const index = e.detail.value
		const cat = categories.value[index]
		if (cat) {
			form.value.categoryId = cat.id
			form.value.categoryName = cat.name
		}
	}

	const loadCategories = async () => {
		try {
			const res = await request({
				url: '/category/list'
			})
			categories.value = res.data || []
		} catch (error) {
			console.error('加载分类失败', error)
		}
	}

	//主图上传 
	const chooseImage = () => {
		uni.chooseImage({
			count: 6 - form.value.imageList.length,
			sizeType: ['compressed'],
			sourceType: ['album', 'camera'],
			success: async (res) => {
				uni.showLoading({ title: '上传中...' })
				for (const path of res.tempFilePaths) {
					try {
						const uploadRes = await uploadImage(path)
						form.value.imageList.push(uploadRes)
					} catch (e) {
						console.error('上传失败', e)
					}
				}
				uni.hideLoading()
			}
		})
	}

	//详情图片上传 
	const chooseDetailImage = () => {
		uni.chooseImage({
			count: 9 - detailImageList.value.length,
			sizeType: ['compressed'],
			sourceType: ['album', 'camera'],
			success: async (res) => {
				uni.showLoading({ title: '上传中...' })
				for (const path of res.tempFilePaths) {
					try {
						const uploadRes = await uploadImage(path)
						detailImageList.value.push(uploadRes)
					} catch (e) {
						console.error('上传失败', e)
					}
				}
				uni.hideLoading()
			}
		})
	}

	const removeDetailImage = (idx) => {
		detailImageList.value.splice(idx, 1)
	}

	//插入文字
	const insertText = () => {
		uni.showModal({
			title: '插入文字',
			editable: true,
			placeholderText: '请输入文字内容',
			success: (res) => {
				if (res.confirm && res.content) {
					form.value.content += (form.value.content ? '\n' : '') + res.content
				}
			}
		})
	}

	//清空内容
	const clearContent = () => {
		uni.showModal({
			title: '提示',
			content: '确定要清空所有详情内容吗？',
			success: (res) => {
				if (res.confirm) {
					form.value.content = ''
					detailImageList.value = []
				}
			}
		})
	}

	//上传图片
	const uploadImage = (filePath) => {
		return new Promise((resolve, reject) => {
			const token = uni.getStorageSync('token')
			uni.uploadFile({
				url: 'http://localhost:8080/api/upload/image',
				filePath,
				name: 'file',
				header: {
					'Authorization': token || ''
				},
				success: (res) => {
					try {
						const data = JSON.parse(res.data)
						if (data.code === 200) {
							let url = data.data
							if (typeof url === 'object') url = url.url || url.compressed || ''
							resolve(url)
						} else {
							reject(data.msg)
						}
					} catch (e) {
						reject(e)
					}
				},
				fail: reject
			})
		})
	}

	const removeImage = (idx) => {
		form.value.imageList.splice(idx, 1)
	}

	//SKU操作
	const addSku = () => {
		form.value.skuList.push({
			skuName: '',
			skuPrice: '',
			skuStock: ''
		})
	}

	const removeSku = (idx) => {
		form.value.skuList.splice(idx, 1)
	}

	//构建富文本HTML
	const buildRichContent = () => {
		let html = ''
		
		// 添加文本内容（支持换行）
		if (form.value.content) {
			const textLines = form.value.content.split('\n')
			textLines.forEach(line => {
				if (line.trim()) {
					html += `<p>${line}</p>`
				}
			})
		}
		
		// 添加图片
		detailImageList.value.forEach(img => {
			html += `<p><img src="${img}" style="max-width:100%;" /></p>`
		})
		
		return html
	}

	//提交表单
	const submitForm = async () => {
		if (!form.value.name.trim()) {
			uni.showToast({ title: '请输入商品名称', icon: 'none' })
			return
		}
		if (!form.value.categoryId) {
			uni.showToast({ title: '请选择商品分类', icon: 'none' })
			return
		}
		if (form.value.imageList.length === 0) {
			uni.showToast({ title: '请上传商品图片', icon: 'none' })
			return
		}
		if (!form.value.price || parseFloat(form.value.price) <= 0) {
			uni.showToast({ title: '请输入正确的售价', icon: 'none' })
			return
		}
		if (!form.value.stock || parseInt(form.value.stock) < 0) {
			uni.showToast({ title: '请输入正确的库存', icon: 'none' })
			return
		}

		submitting.value = true
		uni.showLoading({ title: '提交中...', mask: true })

		try {
			// 构建富文本内容
			const richContent = buildRichContent()
			
			const data = {
				name: form.value.name,
				categoryId: form.value.categoryId,
				coverImg: JSON.stringify(form.value.imageList),
				price: parseFloat(form.value.price),
				stock: parseInt(form.value.stock),
				content: richContent || form.value.content || '',
				skuList: form.value.skuList.map(s => ({
					skuName: s.skuName || '默认',
					skuPrice: parseFloat(s.skuPrice) || parseFloat(form.value.price),
					skuStock: parseInt(s.skuStock) || parseInt(form.value.stock)
				})),
				isRecommend: form.value.isRecommend ? 1 : 0,
				isBlemish: form.value.isSale && form.value.saleType === 'blemish' ? 1 : 0,
				isBulk: form.value.isSale && form.value.saleType === 'bulk' ? 1 : 0,
				expireDate: form.value.isSale && form.value.saleType === 'nearExpiry' ? form.value.expireDate : null,
				originPrice: form.value.isSale ? parseFloat(form.value.originPrice) : null
			}

			await request({
				url: '/merchant/product',
				method: 'POST',
				data
			})
			uni.hideLoading()
			uni.showToast({ title: '发布成功', icon: 'success' })
			setTimeout(() => uni.navigateBack(), 1500)
		} catch (error) {
			uni.hideLoading()
			uni.showToast({ title: error.msg || '发布失败', icon: 'none' })
		} finally {
			submitting.value = false
		}
	}

	onMounted(() => {
		loadCategories()
	})
</script>

<style scoped>
	.product-form {
		min-height: 100vh;
		background: #f5f5f5;
		padding: 20rpx;
		padding-bottom: 0;
		box-sizing: border-box;
	}

	.form-group {
		background: white;
		border-radius: 16rpx;
		padding: 24rpx;
		margin-bottom: 20rpx;
	}

	.form-row {
		display: flex;
		gap: 20rpx;
	}

	.form-group.half {
		flex: 1;
	}

	.label {
		font-size: 28rpx;
		font-weight: 500;
		color: #333;
		display: block;
		margin-bottom: 16rpx;
	}

	.required {
		color: #FF4D4F;
	}

	.input {
		width: 100%;
		padding: 16rpx 0;
		font-size: 28rpx;
		border-bottom: 2rpx solid #f0f0f0;
	}

	.picker-value {
		padding: 16rpx 0;
		font-size: 28rpx;
		color: #333;
		border-bottom: 2rpx solid #f0f0f0;
	}

	/*图片上传*/
	.upload-list {
		display: flex;
		flex-wrap: wrap;
		gap: 16rpx;
	}

	.upload-item {
		position: relative;
		width: 160rpx;
		height: 160rpx;
		border-radius: 12rpx;
		overflow: hidden;
		flex-shrink: 0;
		border: 2rpx solid #f0f0f0;
	}

	.upload-item image {
		width: 100%;
		height: 100%;
	}

	.upload-item .delete-btn {
		position: absolute;
		top: 1rpx;
		right: 1rpx;
		width: 44rpx;
		height: 44rpx;
		background: rgba(255, 77, 79, 0.9);
		color: white;
		border-radius: 50%;
		text-align: center;
		line-height: 40rpx;
		font-size: 28rpx;
		font-weight: 300;
		z-index: 10;
		box-shadow: 0 2rpx 8rpx rgba(255, 77, 79, 0.4);
	}

	.upload-btn {
		width: 160rpx;
		height: 160rpx;
		border: 2rpx dashed #ddd;
		border-radius: 12rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		font-size: 48rpx;
		color: #999;
		flex-shrink: 0;
	}

	.upload-tip {
		font-size: 22rpx;
		margin-top: 8rpx;
	}

	/*富文本编辑器*/
	.editor-toolbar {
		display: flex;
		gap: 12rpx;
		margin-bottom: 16rpx;
		flex-wrap: wrap;
	}

	.toolbar-btn {
		display: flex;
		align-items: center;
		gap: 6rpx;
		padding: 10rpx 20rpx;
		background: #f5f6fa;
		border-radius: 30rpx;
		font-size: 24rpx;
		color: #666;
		border: 2rpx solid transparent;
		transition: all 0.2s;
	}

	.toolbar-btn:active {
		background: #e8e9ed;
		transform: scale(0.95);
	}

	.toolbar-icon {
		font-size: 28rpx;
	}

	.toolbar-label {
		font-size: 22rpx;
	}

	.detail-editor {
		border: 2rpx solid #f0f0f0;
		border-radius: 12rpx;
		padding: 16rpx;
		background: #fafafa;
	}

	.detail-textarea {
		width: 100%;
		min-height: 150rpx;
		font-size: 28rpx;
		line-height: 1.8;
		background: transparent;
	}

	.detail-images {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-top: 12rpx;
		padding-top: 12rpx;
		border-top: 2rpx solid #f0f0f0;
	}

	.detail-image-item {
		position: relative;
		width: 140rpx;
		height: 140rpx;
		border-radius: 8rpx;
		overflow: hidden;
		border: 2rpx solid #e8e8e8;
	}

	.detail-img {
		width: 100%;
		height: 100%;
	}

	.detail-img-delete {
		position: absolute;
		top: 0rpx;
		right: 0rpx;
		width: 40rpx;
		height: 40rpx;
		background: rgba(255, 77, 79, 0.85);
		color: white;
		border-radius: 50%;
		text-align: center;
		line-height: 36rpx;
		font-size: 24rpx;
		font-weight: 300;
	}

	/*预览区域*/
	.preview-section {
		margin-top: 16rpx;
		padding-top: 16rpx;
		border-top: 2rpx solid #f0f0f0;
	}

	.preview-label {
		font-size: 24rpx;
		color: #999;
		display: block;
		margin-bottom: 12rpx;
	}

	.preview-content {
		background: #fafafa;
		border-radius: 12rpx;
		padding: 16rpx;
		max-height: 400rpx;
		overflow-y: auto;
	}

	.preview-text {
		font-size: 28rpx;
		color: #333;
		line-height: 1.8;
		white-space: pre-wrap;
	}

	.preview-images {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
		margin-top: 12rpx;
	}

	.preview-img {
		width: 100%;
		border-radius: 8rpx;
		background: #f5f5f5;
	}

	/*SKU样式*/
	.sku-list {
		margin-bottom: 12rpx;
	}

	.sku-item {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-bottom: 12rpx;
	}

	.sku-input {
		flex: 1;
		padding: 12rpx 16rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
		font-size: 26rpx;
		min-width: 0;
	}

	.sku-input.price {
		flex: 0.6;
	}

	.sku-input.stock {
		flex: 0.5;
	}

	.sku-delete {
		color: #FF4D4F;
		font-size: 32rpx;
		padding: 0 8rpx;
		flex-shrink: 0;
	}

	.add-sku {
		color: #FF6B35;
		font-size: 26rpx;
		padding: 8rpx 0;
		display: inline-block;
	}

	/*底部占位*/
	.bottom-placeholder {
		height: 200rpx;
		width: 100%;
	}

	/*底部按钮*/
	.submit-wrapper {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		padding: 20rpx 30rpx;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
		background: rgba(255, 255, 255, 0.92);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		z-index: 100;
		border-top: 2rpx solid rgba(0, 0, 0, 0.04);
		box-shadow: 0 -8rpx 32rpx rgba(0, 0, 0, 0.06);
	}

	.submit-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		height: 96rpx;
		background: linear-gradient(135deg, #FF6B35 0%, #FF8C42 100%);
		border-radius: 60rpx;
		font-size: 32rpx;
		font-weight: 600;
		color: #fff;
		box-shadow: 0 8rpx 32rpx rgba(255, 107, 53, 0.35);
		transition: all 0.3s ease;
		position: relative;
		overflow: hidden;
	}

	.submit-btn:active {
		transform: scale(0.97);
		box-shadow: 0 4rpx 16rpx rgba(255, 107, 53, 0.25);
	}

	.btn-text {
		font-size: 32rpx;
		font-weight: 600;
		letter-spacing: 2rpx;
	}

	.btn-icon {
		font-size: 36rpx;
		transition: transform 0.3s ease;
		display: inline-block;
	}

	.submit-btn:active .btn-icon {
		transform: translateX(6rpx);
	}

	.btn-loading {
		width: 36rpx;
		height: 36rpx;
		border: 4rpx solid rgba(255, 255, 255, 0.3);
		border-top-color: #fff;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.submit-btn::before {
		content: '';
		position: absolute;
		top: -50%;
		left: -50%;
		width: 200%;
		height: 200%;
		background: radial-gradient(ellipse at 30% 20%, rgba(255, 255, 255, 0.2) 0%, transparent 60%);
		pointer-events: none;
	}
	
	.switch-row {
	    display: flex;
	    flex-direction: column;
	    gap: 12rpx;
	}
	
	.switch-row .label {
	    font-size: 28rpx;
	    font-weight: 500;
	    color: #333;
	    display: flex;
	    align-items: center;
	    justify-content: space-between;
	}
	
	.switch-row .switch-desc {
	    font-size: 22rpx;
	    color: #999;
	}
</style>