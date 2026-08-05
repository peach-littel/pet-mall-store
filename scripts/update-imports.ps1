# scripts/update-imports.ps1
# 用途：更新所有分包页面的引用路径

Write-Host "🔄 开始更新引用路径..." -ForegroundColor Cyan

$packages = @(
    "product", "order", "merchant", "comment", 
    "address", "login", "settings", "search",
    "about", "browse", "collect", "agreement"
)

$totalFiles = 0
$updatedFiles = 0

foreach ($pkg in $packages) {
    $pkgPath = "pages/$pkg"
    
    if (!(Test-Path $pkgPath)) {
        Write-Host "⚠️  分包路径不存在: $pkgPath" -ForegroundColor Yellow
        continue
    }
    
    # 查找所有 JS 文件（排除 utils 目录下的文件）
    $jsFiles = Get-ChildItem -Path $pkgPath -Recurse -Include *.js | Where-Object { $_.DirectoryName -notmatch "utils" }
    
    foreach ($file in $jsFiles) {
        $totalFiles++
        $content = Get-Content $file.FullName -Raw
        
        if ([string]::IsNullOrEmpty($content)) { continue }
        
        $original = $content
        
        # 替换 require 路径 - 支持多种写法
        $content = $content -replace 'require\("\.\./\.\./\.\./utils/image\.js"\)', 'require("./utils/image.js")'
        $content = $content -replace 'require\("\.\./\.\./utils/image\.js"\)', 'require("./utils/image.js")'
        $content = $content -replace 'require\("\.\./\.\./\.\./utils/region\.js"\)', 'require("./utils/region.js")'
        $content = $content -replace 'require\("\.\./\.\./utils/region\.js"\)', 'require("./utils/region.js")'
        $content = $content -replace "require\('\.\./\.\./\.\./utils/image\.js'\)", 'require("./utils/image.js")'
        $content = $content -replace "require\('\.\./\.\./utils/image\.js'\)", 'require("./utils/image.js")'
        $content = $content -replace "require\('\.\./\.\./\.\./utils/region\.js'\)", 'require("./utils/region.js")'
        $content = $content -replace "require\('\.\./\.\./utils/region\.js'\)", 'require("./utils/region.js")'
        
        # 替换 import 路径
        $content = $content -replace 'from "\.\./\.\./\.\./utils/image"', 'from "./utils/image"'
        $content = $content -replace 'from "\.\./\.\./utils/image"', 'from "./utils/image"'
        $content = $content -replace 'from "\.\./\.\./\.\./utils/region"', 'from "./utils/region"'
        $content = $content -replace 'from "\.\./\.\./utils/region"', 'from "./utils/region"'
        $content = $content -replace "from '\.\./\.\./\.\./utils/image'", 'from "./utils/image"'
        $content = $content -replace "from '\.\./\.\./utils/image'", 'from "./utils/image"'
        $content = $content -replace "from '\.\./\.\./\.\./utils/region'", 'from "./utils/region"'
        $content = $content -replace "from '\.\./\.\./utils/region'", 'from "./utils/region"'
        
        # 如果内容有变化，保存
        if ($content -ne $original) {
            $content | Set-Content $file.FullName -NoNewline
            $updatedFiles++
            Write-Host "  ✅ 更新: $($file.Name)" -ForegroundColor Green
        }
    }
}

Write-Host ""
Write-Host "📊 统计结果:" -ForegroundColor Cyan
Write-Host "  总文件数: $totalFiles" -ForegroundColor White
Write-Host "  已更新: $updatedFiles" -ForegroundColor Green
Write-Host "  未变化: $($totalFiles - $updatedFiles)" -ForegroundColor Gray
Write-Host "🎉 引用路径更新完成！" -ForegroundColor Cyan
