import { useSyncExternalStore } from "react";

export type Locale = "vi" | "en";
const key = "khub-locale";
let memory: Locale = "vi";
const listeners = new Set<() => void>();
function read(): Locale {
  try {
    const saved = localStorage.getItem(key);
    return saved === "en" || saved === "vi" ? saved : memory;
  } catch {
    return memory;
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const changed = (event: StorageEvent) => {
    if (event.key === key || event.key === null) listener();
  };
  window.addEventListener("storage", changed);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", changed);
  };
}
export function setLocale(locale: Locale) {
  memory = locale;
  try {
    localStorage.setItem(key, locale);
  } catch {
    /* Keep switching available when storage is blocked. */
  }
  listeners.forEach((listener) => listener());
}
export function useLocale() {
  const locale = useSyncExternalStore(subscribe, read, () => "vi" as Locale);
  return { locale, setLocale };
}
