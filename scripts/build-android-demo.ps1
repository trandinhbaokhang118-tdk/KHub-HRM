$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location (Join-Path $projectRoot 'frontend')
$previousDemoFlag = $env:KHUB_EMULATOR_DEMO
try {
    $env:KHUB_EMULATOR_DEMO = '1'
    & npx cap sync android
    if ($LASTEXITCODE -ne 0) { throw 'Capacitor sync failed.' }
    Push-Location android
    try {
        & .\gradlew.bat --no-daemon --max-workers=1 assembleDebug
        if ($LASTEXITCODE -ne 0) { throw 'Android build failed.' }
    } finally { Pop-Location }
    $outputFolder = Join-Path $projectRoot 'artifacts'
    New-Item -ItemType Directory -Force -Path $outputFolder | Out-Null
    $outputFile = Join-Path $outputFolder 'KHub-Android-Emulator-Demo.apk'
    Copy-Item -LiteralPath 'android/app/build/outputs/apk/debug/app-debug.apk' -Destination $outputFile
    Write-Output "Built: $outputFile"
    Write-Output 'Run the local API + node scripts/serve-mobile-demo.mjs, then scripts/run-android-demo.ps1.'
} finally {
    $env:KHUB_EMULATOR_DEMO = $previousDemoFlag
    Pop-Location
}
