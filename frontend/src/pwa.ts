interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let pending: InstallPrompt | null = null;
const notify = () => window.dispatchEvent(new Event("khub-install-status"));
export function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export function canInstall() { return !!pending && !isInstalled(); }
export async function installApp() {
  if (!pending) return "unavailable";
  const event = pending;
  pending = null;
  notify();
  await event.prompt();
  return (await event.userChoice).outcome;
}
export function initializeMobileApp(production: boolean) {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    pending = event as InstallPrompt;
    notify();
  });
  window.addEventListener("appinstalled", () => { pending = null; notify(); });
  if (production && "serviceWorker" in navigator && window.isSecureContext) {
    // Updates activate on the next launch; never reload an in-progress form.
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }
}
