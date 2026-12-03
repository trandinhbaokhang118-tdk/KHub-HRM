# Copies the already configured IPN secret. Does not change any server settings.
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$sshKey = Join-Path $taskRoot '.run/deploy/khub_vps'
if (-not (Test-Path -LiteralPath $sshKey)) { throw 'KHub deployment SSH key is missing.' }
try {
    $ipnValue = & ssh -i $sshKey -o BatchMode=yes -o ConnectTimeout=15 root@180.93.61.231 'python3 /opt/khub/scripts/read-sepay-ipn.py'
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the saved IPN secret. Clipboard was not changed.' }
    $ipnValue = ($ipnValue -join "`n").Trim()
    if ($ipnValue -notmatch '^[A-Za-z0-9+/=]{48,128}$') { throw 'Invalid IPN secret. Clipboard was not changed.' }
    Set-Clipboard -Value $ipnValue
    Write-Host 'IPN secret copied. No key entry is needed. Server settings were not changed.'
    Write-Host 'Go directly to SePay LIVE > IPN > Secret Key: Ctrl+A, Ctrl+V.'
    Write-Host 'Hide the field with the eye icon, then click Update.'
    Write-Host 'Do not copy other text or paste the clipboard into chat.'
} finally {
    Remove-Variable ipnValue -ErrorAction SilentlyContinue
}
