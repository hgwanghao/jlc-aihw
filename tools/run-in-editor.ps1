# 通过 lceda-pro CLI 执行一段编辑器内代码：open -> invoke --code-file -> close
param(
    [Parameter(Mandatory = $true)][string]$Js,
    [string]$OutFile = "",
    [string]$Project = "",
    [int]$InvokeTimeoutMs = 900000
)
$ErrorActionPreference = 'Continue'
$exe = "D:/Program Files/嘉立创/lceda-pro/lceda-pro.exe"

function Call([string[]]$a, [int]$timeoutMs = 120000) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $q = @()
    foreach ($x in $a) { if ($x -match '[\s"]') { $q += ('"' + $x.Replace('"','\"') + '"') } else { $q += $x } }
    $psi.Arguments = ($q -join ' ')
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    $p = [System.Diagnostics.Process]::Start($psi)
    $o = $p.StandardOutput.ReadToEnd()
    $null = $p.StandardError.ReadToEnd()
    if (-not $p.WaitForExit($timeoutMs)) { try { $p.Kill() } catch {} }
    return $o
}

if ($Project) {
    $openRaw = Call -a @('open','--path',$Project,'--headless','true')
} else {
    $openRaw = Call -a @('open','--headless','true')
}
$sid = $null
try { $sid = ($openRaw | ConvertFrom-Json).value.sessionId } catch { }
if (-not $sid) { Write-Output "FAIL open: $openRaw"; exit 1 }
Write-Output "sessionId=$sid"

$invRaw = Call -a @('invoke','--session',$sid,'--code-file',$Js,'--timeout','800000') -timeoutMs $InvokeTimeoutMs
if ($OutFile) { $invRaw | Out-File $OutFile -Encoding utf8 }
Write-Output $invRaw

$null = Call -a @('session','close','--session',$sid,'--destroy')
Write-Output "session closed"
