# Run Android build for Capacitor app, install on emulator, and launch
# Usage: npm run android:run

$ErrorActionPreference = 'Stop'

function Write-Info($msg) { Write-Host "[info] $msg" -ForegroundColor Cyan }
function Write-Warn($msg) { Write-Host "[warn] $msg" -ForegroundColor Yellow }
function Write-Err($msg)  { Write-Host "[err ] $msg" -ForegroundColor Red }

# Ensure we run from repo root
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

Write-Info "Building web assets (vite)"
& npm run --silent build

Write-Info "Syncing Capacitor assets + plugins to Android"
& npx cap sync android

# Build Android debug APK
Write-Info "Building Android debug APK"
Push-Location "$repoRoot/android"

# Prefer JAVA_HOME=JDK 21 if available
try {
  $javaVersion = & java -version 2>&1 | Select-Object -First 1
  Write-Info "Java detected: $javaVersion"
} catch {
  Write-Warn "Java not on PATH; if build fails, install JDK 21 or set Gradle JDK to 21 in Android Studio"
}

# Enable toolchain auto-download (in case env vars not set)
$gradleProps = Join-Path (Get-Location) 'gradle.properties'
if (Test-Path $gradleProps) {
  $content = Get-Content $gradleProps -Raw
  if ($content -notmatch 'org\.gradle\.java\.installations\.auto-download') {
    Add-Content -Path $gradleProps -Value "`norg.gradle.java.installations.auto-download=true"
    Write-Info "Enabled Gradle toolchain auto-download"
  }
}

& ./gradlew --no-daemon assembleDebug
Pop-Location

# Locate SDK
$sdkCandidates = @(
  $env:ANDROID_HOME,
  $env:ANDROID_SDK_ROOT,
  "C:\\Users\\$env:USERNAME\\AppData\\Local\\Android\\Sdk",
  "C:\\Android\\Sdk"
) | Where-Object { $_ -and (Test-Path $_) }

$androidSdk = $null
foreach ($p in $sdkCandidates) {
  if (Test-Path (Join-Path $p 'platform-tools/adb.exe')) { $androidSdk = $p; break }
}

if (-not $androidSdk) {
  Write-Err "Android SDK not found. Install via Android Studio, then re-run."
  exit 1
}

$env:ANDROID_HOME = $androidSdk
$env:PATH = (Join-Path $androidSdk 'platform-tools') + ';' + (Join-Path $androidSdk 'emulator') + ';' + $env:PATH

# Check for a running device/emulator
Write-Info "Checking connected devices"
$devices = & adb devices | Select-String 'device$' | ForEach-Object { $_.ToString().Split("`t")[0] }
if (-not $devices -or $devices.Count -eq 0) {
  Write-Warn "No device/emulator found. Attempting to start first available AVD..."
  $avds = & emulator -list-avds 2>$null
  if ($LASTEXITCODE -ne 0 -or -not $avds) {
    Write-Warn "Could not list AVDs. Please start an emulator from Android Studio, then re-run."
    exit 1
  }
  $firstAvd = ($avds | Select-Object -First 1).Trim()
  Write-Info "Starting AVD: $firstAvd"
  Start-Process -FilePath (Join-Path $androidSdk 'emulator/emulator.exe') -ArgumentList "-avd", "$firstAvd" | Out-Null
  Write-Info "Waiting for emulator to boot..."
  & adb wait-for-device
  # Wait for boot completion
  for ($i=0; $i -lt 60; $i++) {
    $booted = & adb shell getprop sys.boot_completed 2>$null
    if ($booted -match '1') { break }
    Start-Sleep -Seconds 2
  }
}

# Install APK
$apkPath = Join-Path $repoRoot 'android/app/build/outputs/apk/debug/app-debug.apk'
if (-not (Test-Path $apkPath)) {
  Write-Err "APK not found at $apkPath. Build may have failed."
  exit 1
}

Write-Info "Installing APK: $apkPath"
& adb install -r "$apkPath"
if ($LASTEXITCODE -ne 0) { Write-Err "adb install failed"; exit 1 }

# Launch app
$appId = 'com.wandermate.app'
Write-Info "Launching $appId"
& adb shell monkey -p $appId -c android.intent.category.LAUNCHER 1 | Out-Null
Write-Info "App launched on emulator."
