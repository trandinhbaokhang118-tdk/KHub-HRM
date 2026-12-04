# Keep native PostgreSQL .env separate from Docker credentials and database.
$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (!(Test-Path -LiteralPath (Join-Path $taskRoot '.env.docker'))) {
    throw 'Missing .env.docker. Follow docs/operations/DOCKER-LOCAL.md.'
}
Push-Location -LiteralPath $taskRoot
try {
    & docker compose --env-file .env.docker -f compose.yaml -f compose.local.yaml @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
