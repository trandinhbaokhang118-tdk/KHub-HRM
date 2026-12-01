import type { CapacitorConfig } from "@capacitor/cli";

// Supply the same HTTPS origin as APP_ORIGIN, reachable from the phone.
const origin = process.env.KHUB_MOBILE_ORIGIN;
const emulatorDemo = process.env.KHUB_EMULATOR_DEMO === "1";
if (
  origin &&
  (new URL(origin).protocol !== "https:" ||
    new URL(origin).pathname !== "/" ||
    new URL(origin).username ||
    new URL(origin).password ||
    new URL(origin).search ||
    new URL(origin).hash)
) {
  throw new Error("KHUB_MOBILE_ORIGIN must be an HTTPS origin without a path.");
}
const config: CapacitorConfig = {
  appId: "vn.khub.employee",
  appName: "Khub HRM",
  webDir: "mobile-shell",
  plugins: { PushNotifications: { presentationOptions: [] } },
  ...(emulatorDemo
    ? { server: { url: "http://localhost:5173/login", cleartext: true } }
    : origin
      ? { server: { url: `${origin}/login`, cleartext: false } }
      : {}),
};
export default config;
