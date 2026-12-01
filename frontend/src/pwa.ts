import { useSyncExternalStore } from "react";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let pending: InstallPrompt | null = null;
const notify = () => window.dispatchEvent(new Event("khub-install-status"));
export function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
export function canInstall() {
  return !!pending && !isInstalled();
}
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
  window.addEventListener("appinstalled", () => {
    pending = null;
    notify();
  });
  if (production && "serviceWorker" in navigator && window.isSecureContext) {
    // Updates activate on the next launch; never reload an in-progress form.
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then(observeUpdates)
      .catch(() => {});
  }
}

let waiting: ServiceWorker | null = null;
let updateRegistration: ServiceWorkerRegistration | undefined;
const updateListeners = new Set<() => void>();

function readUpdate() {
  return waiting;
}

function subscribeUpdate(listener: () => void) {
  updateListeners.add(listener);
  return () => {
    updateListeners.delete(listener);
  };
}

export function useAppUpdate() {
  return useSyncExternalStore(subscribeUpdate, readUpdate, () => null);
}

function observeUpdates(registration: ServiceWorkerRegistration) {
  updateRegistration = registration;
  const refresh = () => {
    waiting = navigator.serviceWorker.controller ? registration.waiting : null;
    updateListeners.forEach((listener) => listener());
  };
  const watch = () =>
    registration.installing?.addEventListener("statechange", refresh);
  watch();
  refresh();
  registration.addEventListener("updatefound", watch);
  navigator.serviceWorker.addEventListener("controllerchange", refresh);
}

export async function applyAppUpdate(worker: ServiceWorker) {
  if (updateRegistration?.waiting !== worker)
    throw new Error("Update unavailable");
  await new Promise<void>((resolve, reject) => {
    const done = () => {
      if (navigator.serviceWorker.controller !== worker) return;
      cleanup();
      resolve();
    };
    const cleanup = () => {
      window.clearTimeout(timeout);
      navigator.serviceWorker.removeEventListener("controllerchange", done);
    };
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Update timed out"));
    }, 10000);
    navigator.serviceWorker.addEventListener("controllerchange", done);
    worker.postMessage("KHUB_APPLY_UPDATE");
  });
  window.location.reload();
}
