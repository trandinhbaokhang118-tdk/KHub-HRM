@echo off
where pwsh.exe >nul 2>nul
if errorlevel 1 (
    powershell.exe -NoProfile -File "%~dp0dev.ps1"
) else (
    pwsh.exe -NoProfile -File "%~dp0dev.ps1"
)
if errorlevel 1 (
    echo.
    echo Startup failed. See the error above.
    pause
    exit /b 1
)
