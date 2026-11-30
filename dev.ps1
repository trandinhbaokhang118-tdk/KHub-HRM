$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
& (Join-Path $PSScriptRoot 'scripts\start-db.ps1')
if (!$?) { throw 'Database startup failed.' }
$terminalShell = (Get-Process -Id $PID).Path
$services = @(
    @{ Name = 'Backend'; Port = 8000; Directory = $PSScriptRoot; Script = 'scripts\run-local.ps1'; Arguments = '-Reload' },
    @{ Name = 'Frontend'; Port = 5173; Directory = (Join-Path $PSScriptRoot 'frontend'); Script = ''; Arguments = '' },
    @{ Name = 'Worker'; Port = 0; Directory = $PSScriptRoot; Script = 'scripts\run-worker-local.ps1'; Arguments = '' }
)
foreach ($service in $services) {
    if ($service.Port -and (Get-NetTCPConnection -State Listen -LocalPort $service.Port -ErrorAction SilentlyContinue)) {
        Write-Host "$($service.Name): port $($service.Port) already in use; keeping existing process."
        continue
    }
    if ($service.Name -eq 'Worker') {
        $worker = Get-CimInstance Win32_Process -Filter "Name = 'python.exe'" | Where-Object {
            $_.CommandLine -match 'backend\.app\.worker' -and $_.ExecutablePath -eq (Join-Path $PSScriptRoot '.venv\Scripts\python.exe')
        }
        if ($worker) { Write-Host 'Worker is already running.'; continue }
    }
    if ($service.Script) {
        $scriptPath = Join-Path $PSScriptRoot $service.Script
        $launchArguments = "-NoProfile -NoExit -File `"$scriptPath`" $($service.Arguments)"
    } else {
        $launchArguments = '-NoProfile -NoExit -Command "npm.cmd run dev"'
    }
    # Visible terminals are intentional for manual development.
    Start-Process -FilePath $terminalShell -WorkingDirectory $service.Directory -ArgumentList $launchArguments -WindowStyle Normal | Out-Null
}
Write-Host 'Open http://localhost:5173 after Frontend and Backend are ready.'
Write-Host 'Stop services with Ctrl+C in their terminals.'
