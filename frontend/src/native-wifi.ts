import { Capacitor, registerPlugin } from "@capacitor/core";

export type NativeWifi = {
  ssid: string;
  bssid: string;
  platform: "android" | "ios";
};
const Wifi = registerPlugin<{ current(): Promise<NativeWifi> }>("KHubWifi");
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
