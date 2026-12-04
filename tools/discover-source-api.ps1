# 一次性采集：运行状态 + Source API 类型定义
$ErrorActionPreference = "Continue"
$exe = "D:/Program Files/嘉立创/lceda-pro/lceda-pro.exe"
$out = "C:\Users\王浩\Documents\deepseek-harness\default-workspace\jlc-aihw\docs\cli-dump"
New-Item -ItemType Directory -Force -Path $out | Out-Null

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

Write-Output "=== doctor ==="
$d = Call @("doctor")
Write-Output $d
$d | Out-File (Join-Path $out "_doctor.json") -Encoding utf8

Write-Output "=== mode query ==="
$m = Call @("mode","query")
Write-Output $m
$m | Out-File (Join-Path $out "_mode.json") -Encoding utf8

Write-Output "=== doc api --search Source ==="
$s = Call @("doc","api","--search","Source")
$s | Out-File (Join-Path $out "_source-index.json") -Encoding utf8
try {
    $j = $s | ConvertFrom-Json
    ($j.value | ForEach-Object { $_.name + "  ::  " + $_.comment }) | Out-String
} catch { Write-Output "解析失败，原始内容见 _source-index.json" }

$targets = @(
    "SCH_SourceDocument","SCH_SourcePrimitiveComponent","SCH_SourcePrimitiveWire",
    "SCH_SourcePrimitiveAttribute","SCH_SourcePin",
    "ISCH_SourcePrimitiveComponentAddOptions","ISCH_SourcePrimitiveWireAddOptions",
    "ISCH_SourcePrimitiveAttributeAddNetLabelOptions",
    "ESYS_NetlistType","EDMT_ProjectFileFormat"
)
$ok = 0; $fail = @()
foreach ($t in $targets) {
    $r = Call @("doc","api","--class-name",$t)
    if ($r -and $r -notmatch '"ok":false') {
        $r | Out-File (Join-Path $out ("type-" + $t + ".json")) -Encoding utf8
        $ok++
    } else { $fail += $t }
}
Write-Output ("类型采集: " + $ok + " / " + $targets.Count)
if ($fail) { Write-Output ("失败: " + ($fail -join ", ")) }
