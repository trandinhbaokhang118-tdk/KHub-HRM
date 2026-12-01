$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $projectRoot
try {
    & docker version --format '{{.Server.Version}}'
    if ($LASTEXITCODE -ne 0) { throw 'Open Docker Desktop and wait for Engine running, then rerun. No data will be reset.' }
    $testUrl = $null
    foreach ($line in Get-Content -LiteralPath '.env') {
        if ($line.StartsWith('TEST_DATABASE_URL=')) { $testUrl = $line.Substring('TEST_DATABASE_URL='.Length) }
    }
    if (!$testUrl) { throw 'Configure isolated TEST_DATABASE_URL in .env first.' }
    & .\scripts\test-security-redis.ps1 -TestDatabaseUrl $testUrl
    if ($LASTEXITCODE -ne 0) { throw 'Redis checks failed. See test output.' }
} finally { Pop-Location }
