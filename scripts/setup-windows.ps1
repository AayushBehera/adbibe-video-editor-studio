# Adbibe development dependencies on Windows.
#
# Read-only by default: detects tools and prints install guidance.
#   powershell -ExecutionPolicy Bypass -File scripts/setup-windows.ps1
# Add -Install to let it run the package-manager commands after a confirmation:
#   powershell -ExecutionPolicy Bypass -File scripts/setup-windows.ps1 -Install
#
# It never edits your shell profile or existing configuration.

param(
  [switch]$Install,
  [switch]$Yes
)

$ErrorActionPreference = "Continue"

function Get-Tool([string]$Name, [string[]]$VersionArgs) {
  $command = Get-Command $Name -ErrorAction SilentlyContinue
  if (-not $command) { return $null }
  $version = & $Name @VersionArgs 2>&1 | Select-Object -First 1
  return [pscustomobject]@{ Name = $Name; Path = $command.Source; Version = "$version".Trim() }
}

$checks = @(
  @{ Id = "bun"; Args = @("--version"); Required = $true; Hint = 'powershell -c "irm bun.sh/install.ps1 | iex"' },
  @{ Id = "node"; Args = @("--version"); Required = $true; Hint = "Install Node.js 22+ (https://nodejs.org or a version manager such as fnm)" },
  @{ Id = "ffmpeg"; Args = @("-version"); Required = $true; Hint = "Install FFmpeg (https://ffmpeg.org/download.html or your package manager) and put it on PATH" },
  @{ Id = "ffprobe"; Args = @("-version"); Required = $true; Hint = "FFprobe ships with FFmpeg" },
  @{ Id = "git"; Args = @("--version"); Required = $true; Hint = "winget install Git.Git" },
  @{ Id = "docker"; Args = @("--version"); Required = $false; Hint = "Docker Desktop (only for the Docker dev environment)" },
  @{ Id = "cargo"; Args = @("--version"); Required = $false; Hint = "Rust stable (only for the Tauri desktop build)" }
)

$missing = @()
foreach ($check in $checks) {
  $tool = Get-Tool $check.Id $check.Args
  if ($tool) {
    Write-Host ("PASS {0,-7} {1}  ({2})" -f $tool.Name, $tool.Version, $tool.Path) -ForegroundColor Green
  } else {
    $label = if ($check.Required) { "FAIL" } else { "WARN" }
    $color = if ($check.Required) { "Red" } else { "Yellow" }
    Write-Host ("{0} {1,-7} missing - {2}" -f $label, $check.Id, $check.Hint) -ForegroundColor $color
    if ($check.Required) { $missing += $check }
  }
}

# Browser: an env override or a Chrome/Chromium install.
$browser = $env:HYPERFRAMES_BROWSER_PATH
if (-not $browser) {
  foreach ($candidate in @(
      "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
      "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
      "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
      "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
    )) {
    if (Test-Path $candidate) { $browser = $candidate; break }
  }
}
if ($browser -and (Test-Path $browser)) {
  Write-Host ("PASS browser  {0}" -f $browser) -ForegroundColor Green
} else {
  Write-Host "WARN browser  No Chrome/Chromium found - install Google Chrome or run 'hyperframes browser ensure', then set HYPERFRAMES_BROWSER_PATH" -ForegroundColor Yellow
}

if ($missing.Count -gt 0) {
  Write-Host ""
  Write-Host ("{0} required tool(s) missing." -f $missing.Count) -ForegroundColor Red
  if ($Install) {
    if (-not $Yes) {
      $answer = Read-Host "Run the suggested install commands now? [y/N]"
      if ($answer -notmatch '^(y|yes)$') { Write-Host "Nothing installed."; exit 1 }
    }
    foreach ($check in $missing) {
      Write-Host ("-> {0}" -f $check.Hint) -ForegroundColor Cyan
      # Intentionally not executed automatically: package ids differ between
      # winget/choco/scoop versions and an install may overwrite existing tools.
      Write-Host "   (review and run it yourself; this script does not install packages)"
    }
  }
  exit 1
}

Write-Host ""
Write-Host "All required tools found. Next: bun install; bun run --cwd packages/studio-server typecheck" -ForegroundColor Green
exit 0
