# =====================================================================
#  修复 github.com 域名污染（通过 hosts 固定到可达边缘 IP）
#  由 fix-github-hosts.cmd 以管理员权限调用，不要直接双击本文件
#  撤销：fix-github-hosts.cmd undo
# =====================================================================

param([switch]$Undo)

$ErrorActionPreference = 'Stop'
$hosts = Join-Path $env:SystemRoot "System32\drivers\etc\hosts"
$marker = "# jlc-aihw: github edge ip (added by competition workspace)"
$ip = "140.82.112.3"

Write-Host "==== GitHub hosts 修复 ====" -ForegroundColor Cyan
Write-Host "hosts: $hosts"
Write-Host ""

if (-not (Test-Path $hosts)) { Write-Host "[FAIL] 找不到 hosts 文件" -ForegroundColor Red; Read-Host "回车退出"; exit 1 }

# 备份（只留一份原始备份）
$backup = "$hosts.bak-jlc"
if (-not (Test-Path $backup)) {
    Copy-Item $hosts $backup
    Write-Host "[1/5] 已备份原始 hosts -> $backup"
} else {
    Write-Host "[1/5] 备份已存在，保留不动: $backup"
}

# 读取（用系统默认编码，避免破坏原有中文注释）
$orig = [System.IO.File]::ReadAllLines($hosts)
$clean = $orig | Where-Object { $_ -notmatch $marker -and $_ -notmatch '^\s*[0-9\.]+\s+(www\.)?github\.com\s*$' }

if ($Undo) {
    [System.IO.File]::WriteAllLines($hosts, $clean, [System.Text.Encoding]::Default)
    Write-Host "[2/5] 已移除本项目添加的 github.com 记录"
} else {
    $newLines = @()
    $newLines += $clean
    $newLines += ""
    $newLines += $marker
    $newLines += "$ip github.com"
    $newLines += "$ip www.github.com"
    [System.IO.File]::WriteAllLines($hosts, $newLines, [System.Text.Encoding]::Default)
    Write-Host "[2/5] 已写入记录：$ip -> github.com / www.github.com"
}

# 刷新 DNS
Write-Host "[3/5] 刷新 DNS 缓存..."
& ipconfig /flushdns | Out-Null

# 验证解析
Write-Host "[4/5] 验证解析..."
Start-Sleep -Milliseconds 500
$resolved = @()
try { $resolved = (Resolve-DnsName github.com -Type A -ErrorAction Stop | Where-Object { $_.IPAddress } | ForEach-Object { $_.IPAddress }) } catch { }
if ($resolved) { Write-Host ("      github.com -> " + ($resolved -join ", ")) } else { Write-Host "      [WARN] 解析结果为空" }

# 验证连通
Write-Host "[5/5] 验证 HTTPS 连通..."
$code = & curl.exe -sS -o NUL -w "%{http_code}" --max-time 20 https://github.com 2>&1
if ($code -match '200|301|302') {
    Write-Host ("      访问成功，HTTP " + $code.Trim()) -ForegroundColor Green
    Write-Host ""
    Write-Host "现在可以打开 https://github.com 注册账号了。" -ForegroundColor Green
} else {
    Write-Host ("      [WARN] 返回: " + $code) -ForegroundColor Yellow
    Write-Host "      可能是 GitHub 边缘 IP 变了，或该 IP 当前被限。可尝试换成 140.82.113.3 / 140.82.114.3。"
}

Write-Host ""
Read-Host "按回车退出"
