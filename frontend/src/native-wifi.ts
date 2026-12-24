import { Capacitor, registerPlugin } from "@capacitor/core";

export type NativeWifi = {
  ssid: string;
  bssid: string;
  platform: "android" | "ios";
};
const Wifi = registerPlugin<{
  current(): Promise<NativeWifi>;
  shortcut(): Promise<{ text: string }>;
}>("KHubWifi");
export async function readCompanyWifi(): Promise<NativeWifi> {
  if (!Capacitor.isNativePlatform())
    throw new Error(
      "Chấm công WiFi cần ứng dụng KHub trên điện thoại. Website chỉ dùng cấu hình WiFi.",
    );
  const result = await Wifi.current();
  if (
    !result.ssid ||
    !/^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/i.test(result.bssid) ||
    ["02:00:00:00:00:00", "00:00:00:00:00:00"].includes(result.bssid)
  ) {
    throw new Error(
      "Không đọc được WiFi. Kết nối WiFi công ty và cấp quyền vị trí chính xác cho ứng dụng.",
    );
  }
  return { ...result, bssid: result.bssid.toUpperCase() };
}

// Editable client signal. Send only as ios_shortcut with fresh GPS and passkey.
export function parseShortcutPreview(text: string) {
  const [ssid, mac, ...more] = text
    .replace(/\r\n/g, "\n")
    .replace(/\n$/, "")
    .split("\n");
  const bssid = (mac || "")
    .trim()
    .replaceAll("-", ":")
    .toUpperCase()
    .split(":")
    .map((part) => (part.length === 1 ? "0" + part : part))
    .join(":");
  if (
    more.length ||
    !ssid.trim() ||
    new TextEncoder().encode(ssid).length > 32 ||
    Array.from(ssid).some((c) => c.charCodeAt(0) < 32) ||
    !/^(?:[A-F0-9]{2}:){5}[A-F0-9]{2}$/.test(bssid) ||
    ["00:00:00:00:00:00", "02:00:00:00:00:00", "FF:FF:FF:FF:FF:FF"].includes(
      bssid,
    )
  )
    throw new Error(
      "Phím tắt cần trả tên Wi-Fi ở dòng đầu và BSSID ở dòng thứ hai. Kiểm tra kết nối và quyền vị trí.",
    );
  return { ssid, bssid };
}
export async function readShortcutPreview() {
  try {
    const result = await Wifi.shortcut();
    return parseShortcutPreview(result.text);
  } catch (error) {
    if ((error as { code?: string })?.code === "UNIMPLEMENTED")
      throw new Error("Cài đè bản KHub iPhone hỗ trợ Phím tắt rồi thử lại.");
    throw error;
  }
}
