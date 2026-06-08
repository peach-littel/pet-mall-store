// utils/cloud.js

// 上传图片到云存储
export const uploadToCloud = async (filePath, folder = 'images') => {
  try {
    uni.showLoading({ title: '上传中...', mask: true })
    
    const timestamp = Date.now()
    const random = Math.random().toString(36).substr(2, 8)
    const ext = filePath.split('.').pop()
    const cloudPath = `${folder}/${timestamp}_${random}.${ext}`
    
    const res = await wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: filePath
    })
    
    uni.hideLoading()
    console.log('上传成功:', res.fileID)
    return res.fileID
    
  } catch (error) {
    uni.hideLoading()
    console.error('上传失败:', error)
    return null
  }
}

// 获取临时链接
export const getTempUrl = async (fileID) => {
  try {
    const res = await wx.cloud.getTempFileURL({
      fileList: [fileID]
    })
    return res.fileList[0].tempFileURL
  } catch (error) {
    return fileID
  }
}