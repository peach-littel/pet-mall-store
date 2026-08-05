# scripts/sync-utils.ps1
# 用途：同步工具文件到所有分包

Write-Host "🔄 开始同步工具文件..." -ForegroundColor Cyan

# 1. 复制到共享目录
if (Test-Path "utils/image.js") {
    Copy-Item "utils/image.js" "shared/utils/image.js" -Force
    Write-Host "✅ 同步 image.js" -ForegroundColor Green
}

if (Test-Path "utils/region.js") {
    Copy-Item "utils/region.js" "shared/utils/region.js" -Force
    Write-Host "✅ 同步 region.js" -ForegroundColor Green
}

# 2. 分发到所有分包
$packages = @(
    "product", "order", "merchant", "comment", 
    "address", "login", "settings", "search",
    "about", "browse", "collect", "agreement"
)

foreach ($pkg in $packages) {
    $destPath = "pages/$pkg/utils"
    
    if (Test-Path "shared/utils/image.js") {
        Copy-Item "shared/utils/image.js" "$destPath/image.js" -Force
    }
    if (Test-Path "shared/utils/region.js") {
        Copy-Item "shared/utils/region.js" "$destPath/region.js" -Force
    }
    if (Test-Path "shared/utils/index.js") {
        Copy-Item "shared/utils/index.js" "$destPath/index.js" -Force
    }
}

Write-Host "🎉 同步完成！" -ForegroundColor Cyan
