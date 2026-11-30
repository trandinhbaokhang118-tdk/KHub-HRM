$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$pgBin = Join-Path $projectRoot '.run\pgsql\bin'
$pgData = Join-Path $projectRoot '.run\pgdata'
$pgLog = Join-Path $projectRoot '.run\postgres.log'

# Check this cluster before starting; never initialize or replace existing data.
& (Join-Path $pgBin 'pg_ctl.exe') -D $pgData status
if ($LASTEXITCODE -eq 0) {
    Write-Host 'PostgreSQL is already running. Checking port 55432...'
} elseif ($LASTEXITCODE -eq 3) {
    & (Join-Path $pgBin 'pg_ctl.exe') -D $pgData -l $pgLog -o '-p 55432 -h 127.0.0.1' -w start
    if ($LASTEXITCODE -ne 0) { throw "PostgreSQL startup failed. See $pgLog" }
} else {
    throw 'Cannot determine PostgreSQL cluster status. No changes made.'
}
& (Join-Path $pgBin 'pg_isready.exe') -h 127.0.0.1 -p 55432
if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL is not accepting connections on port 55432. Check the cluster log.' }
