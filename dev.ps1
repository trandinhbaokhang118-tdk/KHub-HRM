$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
# Use the installed Windows console shell, not an embedded agent runtime shell.
$terminalShell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$taskPython = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
$taskProcesses = @(Get-CimInstance Win32_Process)
$taskRoots = @($taskProcesses | Where-Object {
    ($_.ExecutablePath -eq $taskPython -and
        ($_.CommandLine -match '-m\s+uvicorn\s+backend\.app\.main:app' -or
         $_.CommandLine -match '-m\s+backend\.app\.worker')) -or
    ($_.Name -eq 'node.exe' -and $_.CommandLine -like "*$PSScriptRoot\frontend\*" -and
        $_.CommandLine -match 'vite[\\/]bin[\\/]vite\.js')
})
# Include reloader/venv children; never infer ownership from a port alone.
$taskOwned = @($taskRoots.ProcessId)
do {
    $taskChildren = @($taskProcesses | Where-Object {
        $_.ParentProcessId -in $taskOwned -and $_.ProcessId -notin $taskOwned
    })
    $taskOwned += @($taskChildren.ProcessId)
} while ($taskChildren.Count)
foreach ($taskPort in @(8000, 5173)) {
    foreach ($taskListener in @(Get-NetTCPConnection -State Listen -LocalPort $taskPort -ErrorAction SilentlyContinue)) {
        if ($taskListener.OwningProcess -notin $taskOwned) {
            throw "Port $taskPort belongs to unrelated PID $($taskListener.OwningProcess). No services stopped."
        }
    }
}
& (Join-Path $PSScriptRoot 'scripts\start-db.ps1')
if (!$?) { throw 'Database startup failed.' }
foreach ($taskRoot in $taskRoots) {
    # Recheck process identity immediately before stopping its application tree.
    $taskLive = Get-CimInstance Win32_Process -Filter "ProcessId = $($taskRoot.ProcessId)"
    if ($taskLive -and $taskLive.CreationDate -eq $taskRoot.CreationDate) {
        Write-Host "Restarting workspace service PID $($taskRoot.ProcessId)..."
        & "$env:SystemRoot\System32\taskkill.exe" /PID $taskRoot.ProcessId /T /F
        if ($LASTEXITCODE -ne 0) { throw 'Could not stop existing service. Run dev again after checking its process.' }
    }
}
$taskDeadline = (Get-Date).AddSeconds(10)
while (@(Get-NetTCPConnection -State Listen -LocalPort 8000,5173 -ErrorAction SilentlyContinue).Count) {
    if ((Get-Date) -gt $taskDeadline) { throw 'Ports still busy after stopping workspace services.' }
    Start-Sleep -Milliseconds 250
}
foreach ($taskService in @('Database', 'Backend', 'Frontend', 'Worker')) {
    $taskRunner = Join-Path $PSScriptRoot 'scripts\dev-service.ps1'
    $taskArgs = "-NoProfile -NoExit -ExecutionPolicy Bypass -File `"$taskRunner`" -Service $taskService"
    # Explicit user request: one visible terminal window per service.
    Start-Process -FilePath $terminalShell -WorkingDirectory $PSScriptRoot -ArgumentList $taskArgs -WindowStyle Normal | Out-Null
}
Write-Host 'Opened KHub terminals: Database, Backend (8000), Frontend (5173), Worker.'
Write-Host 'Open http://localhost:5173 when ready. Ctrl+C stops the service in its terminal.'
Write-Host 'Database terminal follows logs; closing it does not stop PostgreSQL.'
