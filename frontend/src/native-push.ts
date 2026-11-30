import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { api } from "./api";

export const nativePushAvailable = () => Capacitor.isNativePlatform();
const storageKey = (userId: string) => `khub-push-device:${userId}`;
export function hasNativePush(userId: string) {
  return !!localStorage.getItem(storageKey(userId));
}
let registering: Promise<void> | null = null;
export async function registerNativePush(
  userId: string,
  requestPermission: boolean,
) {
  if (!nativePushAvailable())
    throw new Error(
      "Push ngoài ứng dụng cần bản Android hoặc iOS KHub đã cấu hình.",
    );
  if (registering) return registering;
  registering = (async () => {
    const platform = Capacitor.getPlatform() as "android" | "ios";
    const status = await api<{ android: boolean; ios: boolean }>(
      "/notifications/devices/status",
    );
    if (!status[platform])
      throw new Error(
        "Dịch vụ push chưa được cấu hình cho thiết bị này. Thông báo trong app vẫn hoạt động.",
      );
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive !== "granted" && requestPermission)
      permission = await PushNotifications.requestPermissions();
    if (permission.receive !== "granted")
      throw new Error(
        "Chưa có quyền thông báo. Bạn có thể cấp quyền trong Cài đặt điện thoại.",
      );
    if (platform === "android")
      await PushNotifications.createChannel({
        id: "khub_updates",
        name: "Cập nhật và nhắc ca KHub",
        importance: 5,
        visibility: 0,
        sound: "default",
      });
    await new Promise<void>((resolve, reject) => {
      let done = false;
      const handles: { remove: () => Promise<void> }[] = [];
      const finish = (error?: unknown) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        for (const handle of handles) void handle.remove();
        if (error) reject(error);
        else resolve();
      };
      const timer = setTimeout(
        () =>
          finish(
            new Error(
              "Đăng ký push quá thời gian. Kiểm tra cấu hình ứng dụng và kết nối.",
            ),
          ),
        20_000,
      );
      void (async () => {
        handles.push(
          await PushNotifications.addListener("registration", (token) => {
            void api<{ id: string }>("/notifications/devices", "POST", {
              platform,
              token: token.value,
            })
              .then((device) => {
                localStorage.setItem(storageKey(userId), device.id);
                finish();
              })
              .catch(finish);
          }),
        );
        handles.push(
          await PushNotifications.addListener("registrationError", () =>
            finish(
              new Error(
                "Không đăng ký được push trên thiết bị. Kiểm tra Firebase/APNs của ứng dụng.",
              ),
            ),
          ),
        );
        await PushNotifications.register();
      })().catch(finish);
    });
  })().finally(() => {
    registering = null;
  });
  return registering;
}

export async function disableNativePush(userId: string) {
  const id = localStorage.getItem(storageKey(userId));
  if (id)
    await api(`/notifications/devices/${encodeURIComponent(id)}`, "DELETE");
  localStorage.removeItem(storageKey(userId));
  await PushNotifications.unregister();
}
