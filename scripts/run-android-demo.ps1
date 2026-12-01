param([string]$Device = 'emulator-5554', [int]$WebPort = 5175)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$androidSdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
$adbPath = Join-Path $androidSdk 'platform-tools/adb.exe'
$apkPath = Join-Path $projectRoot 'artifacts/KHub-Android-Emulator-Demo.apk'
if (!(Test-Path -LiteralPath $apkPath)) { throw 'Run scripts/build-android-demo.ps1 first.' }
try {
    $webCheck = Invoke-WebRequest -Uri "http://127.0.0.1:$WebPort/login" -TimeoutSec 10 -UseBasicParsing
    $apiCheck = Invoke-WebRequest -Uri "http://127.0.0.1:$WebPort/api/health" -TimeoutSec 10 -UseBasicParsing
    if ($webCheck.StatusCode -ne 200 -or $apiCheck.StatusCode -ne 200) { throw 'Demo health check failed.' }
} catch { throw "Start API on8000 and node scripts/serve-mobile-demo.mjs on$WebPort before running this script." }

$bootState = & $adbPath -s $Device shell getprop sys.boot_completed
if ($LASTEXITCODE -ne 0 -or "$bootState".Trim() -ne '1') { throw 'Android is still starting. Wait until its home screen appears, then run this script again.' }
& $adbPath -s $Device reverse tcp:5173 "tcp:$WebPort"
if ($LASTEXITCODE -ne 0) { throw 'Start the Android emulator first and verify its device ID with adb devices.' }
& $adbPath -s $Device install -r $apkPath
if ($LASTEXITCODE -ne 0) { throw 'APK installation failed.' }
& $adbPath -s $Device shell am start -n vn.khub.employee/.MainActivity
if ($LASTEXITCODE -ne 0) { throw 'Could not open KHub.' }
Write-Output "KHub opened. Keep API8000 and production demo server $WebPort running. Emulator WiFi is simulated."
