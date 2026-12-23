import {
  Capacitor,
  registerPlugin,
  type PluginListenerHandle,
} from "@capacitor/core";
export type BackgroundState = {
  running: boolean;
  session_id: string;
  state: string;
};
export type Ticket = { ticket: string; session_id: string; expires_in: number };
type Native = {
  begin: (options: Ticket) => Promise<BackgroundState>;
  status: () => Promise<BackgroundState>;
  end: () => Promise<void>;
  check: () => Promise<void>;
  addListener: (
    event: "change",
    listener: (state: BackgroundState) => void,
  ) => Promise<PluginListenerHandle>;
};
export const shiftLocation = registerPlugin<Native>("ShiftLocation");
export const backgroundAvailable = () =>
  Capacitor.getPlatform() === "ios" &&
  Capacitor.isPluginAvailable("ShiftLocation");
export function stopBackground() {
  if (backgroundAvailable()) void shiftLocation.end().catch(() => undefined);
}
