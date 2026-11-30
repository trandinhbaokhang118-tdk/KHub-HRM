param([switch]$Migrate, [switch]$Reload)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $projectRoot
if (!(Test-Path -LiteralPath '.env')) { throw 'Create .env from .env.example and configure secrets first.' }
foreach ($line in Get-Content -LiteralPath '.env') {
    if ($line -match '^([A-Z_]+)=(.*)$') { [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process') }
}
if ($Migrate) {
    if (-not $env:MIGRATION_DATABASE_URL) { throw 'MIGRATION_DATABASE_URL with DDL permissions is required for migration.' }
    $taskRuntimeDatabaseUrl = $env:DATABASE_URL
    try {
        $env:DATABASE_URL = $env:MIGRATION_DATABASE_URL
        & '.venv\Scripts\python.exe' -m backend.app.migrate
        if ($LASTEXITCODE -ne 0) { throw 'Migration failed.' }
    } finally {
        $env:DATABASE_URL = $taskRuntimeDatabaseUrl
    }
}
# Foreground process makes Ctrl+C and server failures visible to the operator.
Remove-Item Env:MIGRATION_DATABASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
if ($Reload) {
    & '.venv\Scripts\python.exe' -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir backend/app
} else {
    & '.venv\Scripts\python.exe' -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
}
