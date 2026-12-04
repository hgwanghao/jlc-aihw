# =====================================================================
#  嘉立创EDA CLI 全链路冒烟测试
#  用途：验证 lceda-pro 能否真正驱动编辑器（后续所有工作的地基）
#  用法：双击 smoke-test.cmd
#  前提：嘉立创EDA 专业版已启动（编辑器窗口开着）
#
#  注意：该 CLI 的 stdout 在 PowerShell 中无法用管道捕获，
#        必须用 ProcessStartInfo 重定向，否则拿到的永远是空字符串。
# =====================================================================

$ErrorActionPreference = 'Continue'
$exe = "D:\Program Files\嘉立创\lceda-pro\lceda-pro.exe"
$logPath = Join-Path $PSScriptRoot "smoke-test.log"
$lines = New-Object System.Collections.ArrayList

function Log([string]$text) {
    [void]$lines.Add($text)
    Write-Host $text
}

# 唯一可靠的调用方式：重定向 stdout / stderr
function Call-CLI([string[]]$cliArgs) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $quoted = @()
    foreach ($a in $cliArgs) {
        if ($a -match '[\s"]') { $quoted += ('"' + $a.Replace('"', '\"') + '"') } else { $quoted += $a }
    }
    $psi.Arguments = ($quoted -join ' ')
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    $psi.WorkingDirectory = $PSScriptRoot
    try {
        $p = [System.Diagnostics.Process]::Start($psi)
        $stdout = $p.StandardOutput.ReadToEnd()
        $stderr = $p.StandardError.ReadToEnd()
        if (-not $p.WaitForExit(180000)) { $p.Kill() }
        return $stdout
    } catch {
        return ""
    }
}

Log "==== 嘉立创EDA CLI 冒烟测试 ===="
Log ("时间: " + (Get-Date -Format "yyyy-MM-dd HH:mm:ss"))

# 1. 可执行文件
if (-not (Test-Path $exe)) {
    Log "[FAIL] 找不到 CLI: $exe"
    Log "       请确认安装的是『嘉立创EDA 专业版』桌面客户端（版本 >= 4.1.70）"
    $lines | Out-File $logPath -Encoding utf8
    Read-Host "按回车退出"
    exit 1
}

# 2. 版本
$help = Call-CLI @("--help")
$firstLine = ($help -split "`n" | Where-Object { $_.Trim() -ne "" } | Select-Object -First 1)
Log ""
Log "[1/4] 版本"
if ([string]::IsNullOrWhiteSpace($firstLine)) {
    Log "      [WARN] 未取到版本信息（stdout 为空）"
} else {
    Log ("      " + $firstLine.Trim())
}

# 3. 端点
Log ""
Log "[2/4] 端点探测"
$doctorRaw = Call-CLI @("doctor")
$doctor = $null
try { $doctor = $doctorRaw | ConvertFrom-Json } catch { }
if (-not $doctor) {
    Log "      [FAIL] doctor 未返回可解析的 JSON，原始输出："
    Log ("      " + $doctorRaw)
    $lines | Out-File $logPath -Encoding utf8
    Read-Host "按回车退出"
    exit 1
}
Log ("      ok=" + $doctor.ok + "  connected=" + $doctor.value.connected + "  bridge=" + $doctor.value.bridgeVersion + "  endpoint=" + $doctor.value.endpoint)

if (-not $doctor.value.connected) {
    Log ""
    Log "[STOP] 编辑器没有启动，无法继续。"
    Log "       请先双击打开『嘉立创EDA 专业版』，等界面完全加载后重新运行。"
    Log "       （浏览器网页版不行，必须是桌面客户端）"
    $lines | Out-File $logPath -Encoding utf8
    Read-Host "按回车退出"
    exit 2
}

# 4. 建会话
Log ""
Log "[3/4] 建立会话"
$openRaw = Call-CLI @("open", "--headless", "true")
$sid = $null
try { $sid = ($openRaw | ConvertFrom-Json).value.sessionId } catch { }
if (-not $sid) {
    Log "      [FAIL] open 未返回 sessionId，原始输出："
    Log ("      " + $openRaw)
    $lines | Out-File $logPath -Encoding utf8
    Read-Host "按回车退出"
    exit 1
}
Log ("      sessionId=" + $sid)

# 5. 编辑器内执行 JS
Log ""
Log "[4/4] 执行编辑器内代码"
$code = 'const p = await eda.sys_FileSystem.getProjectsPaths(); return { version: eda.sys_Environment.getEditorCurrentVersion(), isClient: eda.sys_Environment.isClient(), halfOffline: eda.sys_Environment.isHalfOfflineMode(), projects: p };'
$invokeRaw = Call-CLI @("invoke", "--session", $sid, "--ext-uuid", "eda", "--code", $code, "--timeout", "120000")
try {
    $inv = $invokeRaw | ConvertFrom-Json
    Log ("      ok=" + $inv.ok)
    if ($inv.ok) {
        Log ("      编辑器版本: " + $inv.value.version)
        Log ("      桌面客户端: " + $inv.value.isClient)
        Log ("      半离线模式: " + $inv.value.halfOffline)
        Log "      工程目录:"
        foreach ($p in $inv.value.projects) { Log ("        - " + $p) }
    } else {
        Log ("      错误: " + ($inv.error | ConvertTo-Json -Compress))
    }
} catch {
    Log "      [FAIL] invoke 未返回可解析 JSON，原始输出："
    Log ("      " + $invokeRaw)
}

# 6. 收尾
Log ""
Log "关闭会话..."
$null = Call-CLI @("session", "close", "--session", $sid, "--destroy")
Log "完成。日志已写入: $logPath"

$lines | Out-File $logPath -Encoding utf8
Read-Host "按回车退出"
