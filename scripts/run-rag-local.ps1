param([int]$Port = 8001)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
if ($Port -lt 1024 -or $Port -gt 65535) { throw 'Port must be between 1024 and 65535.' }
$taskListener = $null
while ($Port -le 8100) {
 try {
  $taskListener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
  $taskListener.Start()
  $taskListener.Stop()
  break
 } catch {
  if ($taskListener) { $taskListener.Stop() }
  $Port++
 }
}
if ($Port -gt 8100) { throw 'No available port in the local RAG range.' }
$taskVitePath = Join-Path (Get-Location) 'frontend/vite.config.ts'
$taskViteText = [IO.File]::ReadAllText($taskVitePath)
$taskUpdatedVite = [regex]::Replace($taskViteText, 'proxy: \{ "/api": "http://127\.0\.0\.1:[0-9]+" \}', ('proxy: { "/api": "http://127.0.0.1:' + $Port + '" }'))
if ($taskUpdatedVite -eq $taskViteText -and $taskViteText -notmatch ('127\.0\.0\.1:' + $Port)) { throw 'Cannot locate the Vite API proxy setting.' }
if ($taskUpdatedVite -ne $taskViteText) { [IO.File]::WriteAllText($taskVitePath, $taskUpdatedVite, [Text.UTF8Encoding]::new($false)) }
Write-Host ('RAG API: http://127.0.0.1:' + $Port + ' | Website: http://localhost:5173')
foreach ($taskFile in @('.env','.env.docker')) {
 foreach ($taskLine in Get-Content -LiteralPath $taskFile) {
  if ($taskLine -match '^([A-Z_]+)=(.*)$') {
   $taskName=$Matches[1]; $taskValue=$Matches[2].Trim().Trim([char]39).Trim([char]34)
   if ($taskFile -eq '.env' -or $taskName -in @('AI_PROVIDER_MODE','GEMINI_API_KEY','GEMINI_MODEL','GROQ_API_KEY','GROQ_MODEL')) {
    [Environment]::SetEnvironmentVariable($taskName,$taskValue,'Process')
   }
  }
 }
}
$env:RAG_GENERATION_MODE='providers'
Remove-Item Env:MIGRATION_DATABASE_URL -ErrorAction SilentlyContinue
& '.venv\Scripts\python.exe' -m uvicorn backend.app.main:app --host 127.0.0.1 --port $Port
