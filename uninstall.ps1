$ErrorActionPreference = 'Stop'

$startMarker = '# >>> cosmic-winter-clock >>>'
$endMarker = '# <<< cosmic-winter-clock <<<'

if (Test-Path $PROFILE) {
    $existing = Get-Content -Raw $PROFILE
    $pattern = "(?s)$([regex]::Escape($startMarker)).*?$([regex]::Escape($endMarker))\r?\n?"
    $cleaned = [regex]::Replace($existing, $pattern, '').TrimEnd()
    Set-Content -Path $PROFILE -Value ($cleaned + "`r`n") -Encoding UTF8
    Write-Host "Removed Cosmic Winter functions from $PROFILE."
}

$shimDir = Join-Path $env:APPDATA 'npm'
foreach ($name in @('timer.cmd', 'timer-t.cmd', 'timer-c.cmd')) {
    $target = Join-Path $shimDir $name
    if (Test-Path $target) {
        Remove-Item $target -Force
        Write-Host "Removed $target."
    }
}

Write-Host "Cosmic Winter Clock uninstalled." -ForegroundColor Yellow
