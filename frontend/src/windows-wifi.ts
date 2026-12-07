export type WifiFieldsValue = { ssid: string; bssid: string };

export const WINDOWS_WIFI_COMMAND = [
  String.raw`$wifi = netsh wlan show interfaces | Where-Object { $_ -match '^\s*(SSID|(?:AP )?BSSID)\s*:' }`,
  'if ($wifi.Count -eq 2) { ($wifi -join [Environment]::NewLine) | Set-Clipboard; Write-Host "WiFi copied. Return to KHub." } else { Write-Host "Cannot read one active WiFi. Check WiFi connection and Windows location permission." }',
].join("; ");

export function parseWindowsWifi(text: string): WifiFieldsValue {
  const names = [...text.matchAll(/^[ \t]*SSID[ \t]*:[ \t]*([^\r\n]+)$/gim)];
  const addresses = [
    ...text.matchAll(/^[ \t]*(?:AP )?BSSID[ \t]*:[ \t]*([^\r\n]+)$/gim),
  ];
  const ssid = names[0]?.[1].trim();
  const bssid = addresses[0]?.[1].trim().replaceAll("-", ":").toUpperCase();
  if (
    names.length !== 1 ||
    addresses.length !== 1 ||
    !ssid ||
    new TextEncoder().encode(ssid).length > 32 ||
    !bssid ||
    !/^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(bssid) ||
    ["00:00:00:00:00:00", "02:00:00:00:00:00", "FF:FF:FF:FF:FF:FF"].includes(
      bssid,
    )
  ) {
    throw new Error(
      "Không đọc được một mạng WiFi hợp lệ. Kiểm tra kết nối và chạy lại lệnh trên Windows.",
    );
  }
  return { ssid, bssid };
}
