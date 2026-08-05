<template>
    <view class="send-mask" v-if="visible" @click="handleMaskClick">
        <view class="send-popup" @click.stop">
            <!-- 头部 -->
            <view class="popup-header">
                <text class="popup-title">📦 订单发货</text>
                <text class="popup-close" @click="handleClose">✕</text>
            </view>

            <!-- 表单 -->
            <view class="send-form">
                <!-- 物流公司 -->
                <view class="send-field">
                    <text class="field-label">
                        物流公司 <text class="required">*</text>
                    </text>
                    <view class="company-select-wrapper" @click="toggleCompanyTags">
                        <input
                            v-model="form.logisticsCompany"
                            placeholder="请选择或输入物流公司"
                            class="field-input"
                            disabled
                        />
                        <text class="arrow-down">{{ showCompanyTags ? '▲' : '▼' }}</text>
                    </view>
                    <view class="company-tags" v-if="showCompanyTags">
                        <text
                            v-for="company in commonCompanies"
                            :key="company"
                            class="company-tag"
                            :class="{ active: form.logisticsCompany === company }"
                            @click="selectCompany(company)"
                        >
                            {{ company }}
                        </text>
                    </view>
                </view>

                <!-- 物流单号 -->
                <view class="send-field">
                    <text class="field-label">
                        物流单号 <text class="required">*</text>
                    </text>
                    <input
                        v-model="form.logisticsNo"
                        placeholder="请输入物流单号（6-30位字母/数字）"
                        class="field-input"
                        :class="{ 'input-error': logisticsNoError }"
                        maxlength="30"
                        @input="onNoInput"
                        @blur="validateNoField"
                    />
                    <text v-if="logisticsNoError" class="field-error">
                        {{ logisticsNoError }}
                    </text>
                    <text v-else-if="logisticsNoValid && form.logisticsNo" class="field-success">
                        ✓ 格式正确
                    </text>
                </view>

                <!-- 订单信息预览 -->
                <view class="order-preview" v-if="orderInfo">
                    <text class="preview-label">订单号：</text>
                    <text class="preview-value">{{ orderInfo.orderNo }}</text>
                </view>

                <!-- 提示 -->
                <view class="send-tip">
                    <text class="tip-text">💡 发货后物流信息将无法修改，请仔细核对</text>
                </view>
            </view>

            <!-- 底部按钮 -->
            <view class="popup-actions">
                <view class="cancel-btn" @click="handleClose">取消</view>
                <view class="confirm-btn" :class="{ disabled: submitting }" @click="confirmSend">
                    {{ submitting ? '发货中...' : '确认发货' }}
                </view>
            </view>
        </view>
    </view>
</template>

<script setup>
import { ref, watch } from 'vue'
import {
    validateLogistics,
    validateLogisticsNo,
    COMMON_LOGISTICS_COMPANIES
} from '@/utils/logisticsValidator'
import request from '@/utils/request'

const props = defineProps({
    visible: Boolean,
    orderInfo: Object,
    orderId: Number
})

const emit = defineEmits(['update:visible', 'success'])

const form = ref({ logisticsCompany: '', logisticsNo: '' })
const submitting = ref(false)
const logisticsNoError = ref('')
const logisticsNoValid = ref(false)
const showCompanyTags = ref(true)
const commonCompanies = COMMON_LOGISTICS_COMPANIES

const resetForm = () => {
    form.value = { logisticsCompany: '', logisticsNo: '' }
    logisticsNoError.value = ''
    logisticsNoValid.value = false
    showCompanyTags.value = true
    submitting.value = false
}

watch(() => props.visible, (val) => { if (val) resetForm() })

const selectCompany = (company) => {
    form.value.logisticsCompany = company
    showCompanyTags.value = false
    if (form.value.logisticsNo) validateNoField()
}

const toggleCompanyTags = () => {
    showCompanyTags.value = !showCompanyTags.value
}

const onNoInput = () => {
    const value = form.value.logisticsNo || ''
    const filtered = value.replace(/[^A-Za-z0-9]/g, '')
    if (filtered !== value) {
        form.value.logisticsNo = filtered
    }
    validateNoField()
}

const validateNoField = () => {
    const result = validateLogisticsNo(form.value.logisticsNo)
    logisticsNoError.value = result.valid ? '' : result.msg
    logisticsNoValid.value = result.valid
    return result.valid
}

const validateForm = () => {
    const result = validateLogistics(form.value.logisticsCompany, form.value.logisticsNo)
    if (!result.valid) {
        uni.showToast({ title: result.msg, icon: 'none' })
        return false
    }
    return true
}

// ===== 关闭弹窗 =====
const handleClose = () => {
    if (submitting.value) {
        uni.showToast({ title: '发货中，请稍候...', icon: 'none' })
        return
    }
    emit('update:visible', false)
}

// ===== 点击遮罩关闭 =====
const handleMaskClick = () => {
    if (!submitting.value) {
        emit('update:visible', false)
    }
}

// ===== 确认发货 =====
const confirmSend = async () => {
    if (submitting.value) return
    if (!validateForm()) return

    // 二次确认
    const modalRes = await new Promise((resolve) => {
        uni.showModal({
            title: '发货确认',
            content: `确认使用「${form.value.logisticsCompany}」发货\n单号：${form.value.logisticsNo}`,
            confirmText: '确认发货',
            cancelText: '检查信息',
            success: resolve
        })
    })

    if (!modalRes.confirm) return

    try {
        submitting.value = true
        uni.showLoading({ title: '发货中...', mask: true })

        await request({
            url: '/merchant/order/send',
            method: 'POST',
            data: {
                orderId: props.orderId || props.orderInfo?.id,
                logisticsCompany: form.value.logisticsCompany.trim(),
                logisticsNo: form.value.logisticsNo.trim()
            }
        })

        uni.hideLoading()
        uni.showToast({ title: '发货成功 ✅', icon: 'success' })

        // 先关闭弹窗
        emit('update:visible', false)

        // 延迟触发成功回调，确保弹窗关闭动画完成
        setTimeout(() => {
            emit('success')
        }, 300)

    } catch (error) {
        uni.hideLoading()
        uni.showToast({
            title: error.msg || error.message || '发货失败',
            icon: 'none'
        })
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped>
.send-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.send-popup {
    background: #ffffff;
    border-radius: 24rpx;
    padding: 32rpx 36rpx 36rpx;
    width: 88%;
    max-width: 640rpx;
    max-height: 80vh;
    overflow-y: auto;
}

.popup-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 28rpx;
}

.popup-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
}

.popup-close {
    font-size: 36rpx;
    color: #999;
    padding: 8rpx 16rpx;
}

.popup-close:active {
    opacity: 0.5;
}

.send-field {
    margin-bottom: 24rpx;
}

.field-label {
    font-size: 26rpx;
    color: #333;
    display: block;
    margin-bottom: 10rpx;
    font-weight: 500;
}

.required {
    color: #FF4D4F;
    font-weight: bold;
}

.field-input {
    width: 100%;
    height: 88rpx;
    padding: 0 20rpx;
    background: #f5f6fa;
    border-radius: 12rpx;
    font-size: 28rpx;
    box-sizing: border-box;
    border: 2rpx solid transparent;
    transition: border-color 0.2s;
    line-height: 88rpx;
}

.field-input:focus {
    border-color: #FF6B35;
    background: #ffffff;
}

.field-input:disabled {
    color: #333;
    cursor: pointer;
}

.field-input.input-error {
    border-color: #FF4D4F;
}

.field-input::placeholder {
    color: #b0b0b0;
    font-size: 26rpx;
}

.company-select-wrapper {
    position: relative;
    display: flex;
    align-items: center;
}

.company-select-wrapper .field-input {
    padding-right: 60rpx;
}

.arrow-down {
    position: absolute;
    right: 20rpx;
    font-size: 24rpx;
    color: #999;
    pointer-events: none;
}

.company-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-top: 12rpx;
    padding: 8rpx 4rpx;
    max-height: 240rpx;
    overflow-y: auto;
}

.company-tag {
    padding: 8rpx 20rpx;
    background: #f5f6fa;
    border-radius: 20rpx;
    font-size: 24rpx;
    color: #666;
    border: 2rpx solid transparent;
    transition: all 0.2s;
}

.company-tag:active {
    transform: scale(0.94);
}

.company-tag.active {
    background: #FFF0E8;
    color: #FF6B35;
    border-color: #FF6B35;
}

.field-error {
    color: #FF4D4F;
    font-size: 22rpx;
    margin-top: 6rpx;
    display: block;
}

.field-success {
    color: #52C41A;
    font-size: 22rpx;
    margin-top: 6rpx;
    display: block;
}

.order-preview {
    background: #f8f9fa;
    padding: 12rpx 16rpx;
    border-radius: 8rpx;
    margin-bottom: 16rpx;
}

.preview-label {
    font-size: 24rpx;
    color: #999;
}

.preview-value {
    font-size: 24rpx;
    color: #333;
}

.send-tip {
    margin-top: 16rpx;
    padding: 12rpx 16rpx;
    background: #FFF8E6;
    border-radius: 8rpx;
    border-left: 4rpx solid #FAAD14;
}

.tip-text {
    font-size: 22rpx;
    color: #8C7A3A;
    line-height: 1.6;
}

.popup-actions {
    display: flex;
    gap: 16rpx;
    margin-top: 24rpx;
}

/* ✅ 修复：直接对按钮设置样式，不使用标签选择器 */
.cancel-btn {
    flex: 1;
    text-align: center;
    padding: 22rpx 0;
    border-radius: 40rpx;
    font-size: 28rpx;
    font-weight: 500;
    background: #f5f6fa;
    color: #666;
    border: 2rpx solid #e8e8e8;
}

.cancel-btn:active {
    background: #e8e8e8;
}

.confirm-btn {
    flex: 1;
    text-align: center;
    padding: 22rpx 0;
    border-radius: 40rpx;
    font-size: 28rpx;
    font-weight: 500;
    background: linear-gradient(135deg, #FF6B35, #FF8C42);
    color: #ffffff;
    box-shadow: 0 4rpx 16rpx rgba(255, 107, 53, 0.3);
}

.confirm-btn:active {
    opacity: 0.85;
    transform: scale(0.96);
}

.confirm-btn.disabled {
    opacity: 0.6;
    pointer-events: none;
}
</style>