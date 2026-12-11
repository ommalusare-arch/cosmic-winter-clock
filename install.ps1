$ErrorActionPreference = 'Stop'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js (v18+) is required. Install it from https://nodejs.org/ and re-run this installer."
    exit 1
}

$root = $PSScriptRoot
$termScript = Join-Path $root 'cosmic_terminal_clock.mjs'
$chromeScript = Join-Path $root 'cosmic_winter_launcher.mjs'

if (-not (Test-Path $termScript) -or -not (Test-Path $chromeScript)) {
    Write-Error "Missing launcher scripts in $root."
    exit 1
}

# 1. Configure Windows PowerShell profile ($PROFILE)
$profileDir = Split-Path -Parent $PROFILE
if (-not (Test-Path $profileDir)) {
    New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
}

$startMarker = '# >>> cosmic-winter-clock >>>'
$endMarker = '# <<< cosmic-winter-clock <<<'

$block = @"
$startMarker
function timer-t {
    & node "$termScript" @args
}

function timer-c {
    & node "$chromeScript" @args
}

function timer {
    timer-t @args
}

if (Get-Module PSReadLine) {
    Set-PSReadLineKeyHandler -Key Enter -ScriptBlock {
        `$line = `$null
        `$cursor = `$null
        [Microsoft.PowerShell.PSConsoleReadLine]::GetBufferState([ref]`$line, [ref]`$cursor)
        `$trimmed = `$line.Trim()
        if (`$trimmed -eq '@timer' -or `$trimmed -eq '@timer-t' -or `$trimmed -eq '@timer-c') {
            [Microsoft.PowerShell.PSConsoleReadLine]::Replace(0, `$line.Length, `$trimmed.Substring(1))
        }
        [Microsoft.PowerShell.PSConsoleReadLine]::AcceptLine()
    }
}
$endMarker
"@

$existing = if (Test-Path $PROFILE) { Get-Content -Raw $PROFILE } else { '' }
$pattern = "(?s)$([regex]::Escape($startMarker)).*?$([regex]::Escape($endMarker))\r?\n?"
$cleaned = [regex]::Replace($existing, $pattern, '').TrimEnd()
$updated = if ($cleaned) { "$cleaned`r`n`r`n$block`r`n" } else { "$block`r`n" }
Set-Content -Path $PROFILE -Value $updated -Encoding UTF8

# 2. Create CMD shims in %APPDATA%\npm
$shimDir = Join-Path $env:APPDATA 'npm'
if (-not (Test-Path $shimDir)) {
    New-Item -ItemType Directory -Force -Path $shimDir | Out-Null
}

Set-Content -Path (Join-Path $shimDir 'timer-t.cmd') -Value "@echo off`r`nnode `"$termScript`" %*`r`n" -Encoding ASCII
Set-Content -Path (Join-Path $shimDir 'timer-c.cmd') -Value "@echo off`r`nnode `"$chromeScript`" %*`r`n" -Encoding ASCII
Set-Content -Path (Join-Path $shimDir 'timer.cmd') -Value "@echo off`r`nnode `"$termScript`" %*`r`n" -Encoding ASCII

# Ensure %APPDATA%\npm is on User PATH
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
$parts = if ($userPath) { $userPath -split ';' } else { @() }
if ($parts -notcontains $shimDir) {
    $newPath = (($parts | Where-Object { $_ }) + $shimDir) -join ';'
    [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
    Write-Host "Added $shimDir to User PATH."
}

Write-Host ""
Write-Host "Cosmic Winter Clock installed successfully!" -ForegroundColor Green
Write-Host "Open a new Windows Terminal tab (or run '. `$PROFILE') and type:"
Write-Host "  @timer-t   (Terminal fullscreen clock)"
Write-Host "  @timer-c   (Chrome offline fullscreen clock)"
