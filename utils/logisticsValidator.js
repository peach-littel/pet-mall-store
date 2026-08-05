// utils/logisticsValidator.js

/**
 * 常用物流公司列表
 */
export const COMMON_LOGISTICS_COMPANIES = [
    '顺丰速运', '京东快递', '中通快递', '圆通速递',
    '申通快递', '韵达快递', '极兔快递', '邮政EMS',
    '德邦快递', '百世快递', '天天快递', '菜鸟速递',
    '跨越速运', '联邦快递', 'DHL', 'UPS', 'TNT'
]

/**
 * 校验物流公司名称
 */
export const validateLogisticsCompany = (company) => {
    if (!company || !company.trim()) {
        return { valid: false, msg: '请选择或输入物流公司' }
    }
    const trimmed = company.trim()
    if (trimmed.length < 2) {
        return { valid: false, msg: '物流公司名称至少2个字符' }
    }
    if (trimmed.length > 30) {
        return { valid: false, msg: '物流公司名称不能超过30个字符' }
    }
    if (/[<>{}|\\^~\[\]`;，。、！？（）]/.test(trimmed)) {
        return { valid: false, msg: '物流公司名称包含非法字符' }
    }
    return { valid: true, msg: '' }
}

/**
 * 校验物流单号
 */
export const validateLogisticsNo = (no) => {
    if (!no || !no.trim()) {
        return { valid: false, msg: '请输入物流单号' }
    }
    const trimmed = no.trim()
    if (trimmed.length < 6) {
        return { valid: false, msg: '物流单号至少6位' }
    }
    if (trimmed.length > 30) {
        return { valid: false, msg: '物流单号不能超过30位' }
    }
    if (!/^[A-Za-z0-9]+$/.test(trimmed)) {
        return { valid: false, msg: '物流单号只能包含字母和数字' }
    }
    return { valid: true, msg: '' }
}

/**
 * 完整表单校验
 */
export const validateLogistics = (company, no) => {
    const companyResult = validateLogisticsCompany(company)
    if (!companyResult.valid) return companyResult
    const noResult = validateLogisticsNo(no)
    if (!noResult.valid) return noResult
    return { valid: true, msg: '' }
}