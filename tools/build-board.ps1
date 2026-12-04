# 通过 lceda-pro CLI 建板：open -> invoke --code-file -> close
$ErrorActionPreference = 'Continue'
$exe = "D:/Program Files/嘉立创/lceda-pro/lceda-pro.exe"
$js  = "C:/Users/王浩/Documents/deepseek-harness/default-workspace/jlc-aihw/scripts/build-555-schematic.js"
$outDir = "C:/Users/王浩/Documents/deepseek-harness/default-workspace/jlc-aihw/artifacts"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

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

Write-Output "=== open ==="
$openRaw = Call @('open','--headless','true')
Write-Output $openRaw
$sid = $null
try { $sid = ($openRaw | ConvertFrom-Json).value.sessionId } catch { }
if (-not $sid) { Write-Output "FAIL: 无 sessionId"; exit 1 }
Write-Output "sessionId=$sid"

Write-Output "=== invoke ==="
$invRaw = Call -a @('invoke','--session',$sid,'--code-file',$js,'--timeout','600000') -timeoutMs 900000
$invRaw | Out-File (Join-Path $outDir "build-555-result.json") -Encoding utf8
Write-Output $invRaw

Write-Output "=== close ==="
$closeRaw = Call @('session','close','--session',$sid,'--destroy')
Write-Output $closeRaw
