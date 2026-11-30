param([Parameter(Mandatory=$true)][string]$TestDatabaseUrl)
$ErrorActionPreference = 'Stop'
if (-not $TestDatabaseUrl.Split('?')[0].EndsWith('_test')) { throw 'Requires isolated PostgreSQL database ending in _test.' }
$taskRoot = Split-Path $PSScriptRoot -Parent
Push-Location $taskRoot
$taskEnvFile = Join-Path $taskRoot '.run/security-redis-test.env'
$taskOverride = Join-Path $taskRoot '.run/security-redis-test.yaml'
$oldTestDb = $env:TEST_DATABASE_URL
$oldTestRedis = $env:TEST_REDIS_URL
$oldTestPassword = $env:TEST_REDIS_PASSWORD
try {
    New-Item -ItemType Directory -Force -Path '.run' | Out-Null
    $taskPassword = & '.venv/Scripts/python.exe' -c 'import secrets; print(secrets.token_urlsafe(48))'
    if ($LASTEXITCODE -ne 0) { throw 'Cannot generate test credential.' }
    # Only Redis starts; satisfy Compose interpolation without copying real DB/AI secrets.
    $taskEnvironment = "DB_PASSWORD=unused-security-test-password`nDB_APP_PASSWORD=unused-security-test-password`nREDIS_PASSWORD=$taskPassword`nPRIVATE_SUBNET=172.31.0.0/24`nWEB_PRIVATE_IP=172.31.0.10`n"
    [IO.File]::WriteAllText($taskEnvFile, $taskEnvironment, [Text.UTF8Encoding]::new($false))
    [IO.File]::WriteAllText($taskOverride, "services:`n  redis:`n    ports:`n      - '127.0.0.1:16379:6379'`n", [Text.UTF8Encoding]::new($false))
    & docker compose -p khub-security-test --env-file $taskEnvFile -f compose.yaml -f $taskOverride up -d --wait redis
    if ($LASTEXITCODE -ne 0) { throw 'Real test Redis failed to start; do not claim integration passed.' }
    $env:TEST_DATABASE_URL = $TestDatabaseUrl
    $env:TEST_REDIS_URL = 'redis://127.0.0.1:16379/0'
    $env:TEST_REDIS_PASSWORD = $taskPassword
    & '.venv/Scripts/python.exe' -m pytest backend/tests/test_request_security.py -q
    if ($LASTEXITCODE -ne 0) { throw 'Security tests failed.' }
} finally {
    if (Test-Path $taskOverride) {
        & docker compose -p khub-security-test --env-file $taskEnvFile -f compose.yaml -f $taskOverride down --timeout 5
    }
    foreach ($taskFile in @($taskEnvFile, $taskOverride)) {
        if (Test-Path -LiteralPath $taskFile) { Remove-Item -LiteralPath $taskFile -Force }
    }
    $env:TEST_DATABASE_URL = $oldTestDb
    $env:TEST_REDIS_URL = $oldTestRedis
    $env:TEST_REDIS_PASSWORD = $oldTestPassword
    Pop-Location
}
