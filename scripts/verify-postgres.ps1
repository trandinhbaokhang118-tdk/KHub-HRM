param([switch]$ValidateOnly)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$python = Join-Path $projectRoot '.venv\Scripts\python.exe'
if (!(Test-Path -LiteralPath $python)) { throw 'Project Python environment is missing.' }

# Match conftest.py: use only TEST_DATABASE_URL, never the runtime DATABASE_URL.
$previousTestUrl = $env:TEST_DATABASE_URL
if (-not $env:TEST_DATABASE_URL -and (Test-Path -LiteralPath (Join-Path $projectRoot '.env'))) {
    foreach ($taskLine in Get-Content -LiteralPath (Join-Path $projectRoot '.env')) {
        if ($taskLine -match '^TEST_DATABASE_URL=(.*)$') { $env:TEST_DATABASE_URL = $Matches[1] }
    }
}
if (-not $env:TEST_DATABASE_URL) { throw 'Set TEST_DATABASE_URL to a dedicated khub_test database first.' }
$databaseCheck = @'
import os, sys
from sqlalchemy.engine import make_url
try:
    url = make_url(os.environ["TEST_DATABASE_URL"])
    if url.drivername != "postgresql+psycopg" or not (url.database or "").endswith("_test") or url.query:
        raise ValueError()
except Exception:
    print("Refusing tests: TEST_DATABASE_URL must use postgresql+psycopg and a dedicated *_test database, without query parameters.")
    sys.exit(3)
if "--connect" not in sys.argv:
    print("Test database configuration accepted (no connection attempted).")
    sys.exit(0)
from sqlalchemy import create_engine, text
engine = create_engine(url, connect_args={"connect_timeout": 5})
try:
    with engine.connect() as connection:
        actual = connection.scalar(text("SELECT current_database()"))
        if actual != url.database or not actual.endswith("_test"):
            print("Refusing tests: connected database is not the dedicated test target.")
            sys.exit(3)
    print("Dedicated PostgreSQL test database is reachable.")
except Exception as error:
    # No exception repr/URL: credentials must not be written to output or reports.
    print("PostgreSQL test connection unavailable: " + type(error).__name__)
    sys.exit(2)
finally:
    engine.dispose()
'@
$result = [ordered]@{
    started_at = (Get-Date).ToUniversalTime().ToString('o')
    status = 'not_run'
    health = 'not_checked'
    database = 'not_checked'
    pytest_exit_code = $null
    junit_file = $null
}
$reportDirectory = $null
Push-Location -LiteralPath $projectRoot
try {
    $databaseCheck | & $python -
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    if ($ValidateOnly) { exit 0 }

    $runName = 'postgres-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff') + '-' + $PID
    $reportDirectory = Join-Path $projectRoot (Join-Path 'test-results' $runName)
    New-Item -ItemType Directory -Path $reportDirectory -Force | Out-Null
    try {
        $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 10
        if ($health.status -ne 'ok') { throw 'Unexpected health result.' }
        $result.health = 'ok'
    } catch {
        $result.health = 'unavailable'
        $result.status = 'blocked_health'
        Write-Host 'Backend health unavailable from this terminal; no database tests started.'
        exit 2
    }

    $databaseCheck | & $python - --connect
    if ($LASTEXITCODE -ne 0) {
        $result.database = 'unavailable'
        $result.status = 'blocked_test_database'
        exit $LASTEXITCODE
    }
    $result.database = 'reachable_dedicated_test_database'
    $result.junit_file = Join-Path $reportDirectory 'pytest.xml'
    Write-Host 'Running PostgreSQL tests. Fixtures clear only the dedicated *_test database.'
    & $python -m pytest backend/tests -q --junitxml $result.junit_file
    $result.pytest_exit_code = $LASTEXITCODE
    if ($LASTEXITCODE -eq 0) { $result.status = 'pytest_passed_check_junit_for_skips' }
    else { $result.status = 'pytest_failed' }
    exit $result.pytest_exit_code
} finally {
    if ($reportDirectory) {
        $result.finished_at = (Get-Date).ToUniversalTime().ToString('o')
        $report = Join-Path $reportDirectory 'result.json'
        $result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $report -Encoding UTF8
        Write-Host "Verification result: $report"
    }
    Pop-Location
    if ($null -eq $previousTestUrl) { Remove-Item Env:TEST_DATABASE_URL -ErrorAction SilentlyContinue }
    else { $env:TEST_DATABASE_URL = $previousTestUrl }
}
