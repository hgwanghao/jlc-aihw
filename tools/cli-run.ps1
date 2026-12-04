# 用 ProcessStartInfo 调用 lceda-pro 并可靠捕获 stdout（该程序在 PowerShell 中无法用管道捕获）
param(
    [Parameter(Mandatory = $true)][string]$Args0,
    [int]$TimeoutMs = 120000,
    [switch]$Raw
)

$exe = "D:/Program Files/嘉立创/lceda-pro/lceda-pro.exe"

function Invoke-Cli([string[]]$cliArgs, [int]$timeout) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exe
    $q = @()
    foreach ($a in $cliArgs) {
        if ($a -match '[\s"]') { $q += ('"' + $a.Replace('"', '\"') + '"') } else { $q += $a }
    }
    $psi.Arguments = ($q -join ' ')
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    $p = [System.Diagnostics.Process]::Start($psi)
    $out = $p.StandardOutput.ReadToEnd()
    $null = $p.StandardError.ReadToEnd()
    if (-not $p.WaitForExit($timeout)) { try { $p.Kill() } catch {} }
    return $out
}

# 支持: cli-run.ps1 "doctor"  /  cli-run.ps1 "doc api --class-name X"
$parts = $Args0 -split ' '
$out = Invoke-Cli $parts $TimeoutMs
if ($Raw) { Write-Output $out } else { Write-Output $out.Trim() }
