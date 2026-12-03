param([switch]$CheckDevices)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$checks = @()
function Add-Check($Name, $Ready, $Detail) {
    $script:checks += [pscustomobject]@{ Check = $Name; Ready = [bool]$Ready; Detail = $Detail }
}

# Read-only preflight: never sync, install, start servers, or print device IDs/secrets.
$sdkRoot = $env:ANDROID_HOME
if (!$sdkRoot) { $sdkRoot = $env:ANDROID_SDK_ROOT }
if (!$sdkRoot) { $sdkRoot = Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
$adb = Join-Path $sdkRoot 'platform-tools/adb.exe'
Add-Check 'Android SDK / adb' (Test-Path -LiteralPath $adb) 'Required for Android device inspection/install.'
$java = Get-Command java -ErrorAction SilentlyContinue
Add-Check 'Java on PATH' ($null -ne $java) 'Android build also needs a compatible JDK; this checks presence only.'
Add-Check 'Frontend dependencies' (Test-Path -LiteralPath (Join-Path $projectRoot 'frontend/node_modules/@capacitor/core/package.json')) 'Run npm ci in frontend if absent.'
Add-Check 'Existing debug APK' (Test-Path -LiteralPath (Join-Path $projectRoot 'frontend/android/app/build/outputs/apk/debug/app-debug.apk')) 'Presence does not certify freshness, signing, or real-device attendance.'

$configPath = Join-Path $projectRoot 'frontend/android/app/src/main/assets/capacitor.config.json'
$httpsReady = $false
$configNote = 'No synced Android config. Choose your HTTPS origin before cap sync.'
if (Test-Path -LiteralPath $configPath) {
    $config = Get-Content -Raw -LiteralPath $configPath | ConvertFrom-Json
    $serverUrl = [string]$config.server.url
    $parsed = $null
    if ([Uri]::TryCreate($serverUrl, [UriKind]::Absolute, [ref]$parsed)) {
        $httpsReady = $parsed.Scheme -eq 'https' -and !$parsed.IsLoopback -and !$config.server.cleartext -and !$parsed.UserInfo
    }
    $configNote = if ($httpsReady) { 'HTTPS configured; reachability, APP_ORIGIN and domain association still require verification.' } else { 'Shell/emulator config only. Not ready for real-phone HTTPS attendance.' }
}
Add-Check 'Synced real-phone HTTPS config' $httpsReady $configNote

if ($CheckDevices -and (Test-Path -LiteralPath $adb)) {
    # adb may start its local daemon; opt in explicitly with -CheckDevices.
    $rows = @(& $adb devices 2>&1)
    if ($LASTEXITCODE -ne 0) { throw 'adb devices failed. Check SDK/USB permissions; no device identifiers were printed.' }
    $physical = @($rows | Where-Object { "$_" -match '^\S+\s+device\s*$' -and "$_" -notmatch '^emulator-' }).Count
    $emulated = @($rows | Where-Object { "$_" -match '^emulator-\S+\s+device\s*$' }).Count
    $unauthorized = @($rows | Where-Object { "$_" -match '\s+unauthorized\s*$' }).Count
    Add-Check 'Authorized physical Android' ($physical -gt 0) "Physical: $physical; emulators: $emulated; awaiting authorization: $unauthorized. Emulator WiFi is not real-site evidence."
} else {
    Add-Check 'Physical Android' $false 'Not inspected. Connect phone with USB debugging, then rerun with -CheckDevices.'
}
Add-Check 'Site policy / phone UAT' $false 'Manual gate: SSID+BSSID, GPS/radius, published shift, passkey, in/out and independent approval.'
Add-Check 'iOS build / phone UAT' $false 'Requires Mac/Xcode, Apple signing, WiFi entitlement, associated domain and physical iPhone.'
$checks | Format-Table -AutoSize -Wrap
Write-Output 'Preflight only. Ready=False lists missing or unverified gates; it does not prove a product defect.'
