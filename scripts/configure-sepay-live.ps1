# Run this script yourself in PowerShell. No secret belongs in a command argument.
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$sshKey = Join-Path $taskRoot '.run/deploy/khub_vps'
if (-not (Test-Path -LiteralPath $sshKey)) { throw 'KHub deployment SSH key is missing.' }

$merchantInput = Read-Host 'Paste the NEW SePay LIVE merchant secret (hidden)' -AsSecureString
$merchantCredential = [PSCredential]::new('sepay', $merchantInput)
$ipnBytes = New-Object byte[] 48
$generator = [Security.Cryptography.RandomNumberGenerator]::Create()
$generator.GetBytes($ipnBytes)
$generator.Dispose()
$ipnValue = [Convert]::ToBase64String($ipnBytes)
$secretFolder = Join-Path $env:USERPROFILE '.khub-secrets'
New-Item -ItemType Directory -Force -Path $secretFolder | Out-Null
try {
    $payload = @{
        merchant_id = 'SP-LIVE-TD7A37B6'
        merchant_secret = $merchantCredential.GetNetworkCredential().Password
        ipn_secret = $ipnValue
    }
    # Keep a Windows-user-encrypted recovery copy before transmitting; never overwrite it.
    $backupName = 'sepay-live-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fffffff') + '.txt'
    $payload | ConvertTo-Json -Compress |
        ConvertTo-SecureString -AsPlainText -Force |
        ConvertFrom-SecureString |
        Set-Content -LiteralPath (Join-Path $secretFolder $backupName)
    $payload | ConvertTo-Json -Compress |
        & ssh -i $sshKey -o BatchMode=yes -o ConnectTimeout=15 root@180.93.61.231 'python3 /opt/khub/scripts/configure-sepay-live-server.py'
    if ($LASTEXITCODE -ne 0) { throw 'Server configuration did not complete. Do not update SePay IPN yet.' }
    Set-Clipboard -Value $ipnValue
    Write-Host 'Saved on server. A NEW IPN secret is now in your clipboard.'
    Write-Host 'SePay LIVE > Configuration > IPN:'
    Write-Host 'URL: https://khub.io.vn/api/v1/payments/sepay/ipn'
    Write-Host 'Auth: Secret Key. Paste clipboard into the IPN Secret Key field.'
    Write-Host 'Content: application/json. Enable IPN, then save.'
    Write-Host 'Do NOT paste the clipboard into chat. Payments are still disabled.'
    Write-Host 'After saving IPN, tell Codex: IPN LIVE saved.'
} finally {
    if ($merchantInput) { $merchantInput.Dispose() }
    Remove-Variable payload,merchantCredential,merchantInput,ipnValue,ipnBytes -ErrorAction SilentlyContinue
}
