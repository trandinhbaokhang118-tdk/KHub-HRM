param([Parameter(Mandatory)][ValidateSet('Database', 'Backend', 'Frontend', 'Worker')][string]$Service)
$ErrorActionPreference = 'Stop'
$taskProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $taskProjectRoot
$Host.UI.RawUI.WindowTitle = "KHub - $Service"
Write-Host "KHub - $Service | $taskProjectRoot" -ForegroundColor Cyan
switch ($Service) {
    'Backend' { & (Join-Path $PSScriptRoot 'run-local.ps1') -Reload }
    'Frontend' {
        Set-Location -LiteralPath (Join-Path $taskProjectRoot 'frontend')
        & npm.cmd run dev -- --host 0.0.0.0
    }
    'Worker' { & (Join-Path $PSScriptRoot 'run-worker-local.ps1') }
    'Database' {
        Write-Host 'PostgreSQL :55432. Following logs; Ctrl+C stops viewing, not the database.'
        Get-Content -LiteralPath (Join-Path $taskProjectRoot '.run\postgres.log') -Tail 15 -Wait
    }
}
