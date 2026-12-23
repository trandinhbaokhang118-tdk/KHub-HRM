import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { api } from "./api";
import { useWorkspace } from "./workspace";
import type { AttendanceDeviceStatus } from "./AttendanceDevice";
import "./presence.css";

import { presenceLabels, type Presence } from "./presence";
type Check = Presence & {
  session_id: string;
  due_in: number;
  expires_in: number;
};
const endpoint = "/attendance-device/shift-presence";

export function PresenceWatch() {
  const { me } = useWorkspace();
  const { data } = useQuery({
    queryKey: ["attendance-device-status", me.branch.id],
    queryFn: () => api<AttendanceDeviceStatus>("/attendance-device/status"),
    staleTime: 60000,
    retry: false,
  });
  const session = data?.policy?.monitor_presence && data.open_session?.id;
  return session ? <Watch key={session} sid={session} /> : null;
}

function Watch({ sid }: { sid: string }) {
  const [mode, setMode] = useState<Presence["state"] | null>(null);
  const [checking, setChecking] = useState(false);
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    let stopped = false,
      timer = 0,
      generation = 0,
      running = false;
    function schedule(seconds: number) {
      window.clearTimeout(timer);
      if (!stopped && !document.hidden)
        timer = window.setTimeout(
          () => void run(),
          Math.max(5, seconds) * 1000,
        );
    }
    async function run(force = false) {
      if (stopped || document.hidden || running) return;
      running = true;
      const id = ++generation;
      const valid = () => !stopped && !document.hidden && generation === id;
      try {
        let result = await api<Check | null>(endpoint);
        if (!valid()) return;
        if (!result || result.session_id !== sid) {
          setMode(null);
          schedule(60);
          return;
        }
        setMode(result.state);
        if (result.state !== "excused" && (force || result.due_in < 1)) {
          if (result.expires_in < 2) {
            setMode(null);
            return;
          }
          setChecking(true);
          const gps = await new Promise<GeolocationPosition | null>(
            (resolve) => {
              if (!navigator.geolocation) return resolve(null);
              navigator.geolocation.getCurrentPosition(
                resolve,
                () => resolve(null),
                {
                  maximumAge: 0,
                  timeout: Math.min(15000, result!.expires_in * 1000),
                  enableHighAccuracy: true,
                },
              );
            },
          );
          if (!valid()) return;
          const location = gps
            ? {
                latitude: gps.coords.latitude,
                longitude: gps.coords.longitude,
                accuracy: gps.coords.accuracy,
                timestamp: new Date(gps.timestamp).toISOString(),
              }
            : null;
          result = await api<Check>(endpoint, "POST", {
            session_id: sid,
            location,
          });
          if (!valid()) return;
          setMode(result.state);
        }
        schedule(
          Math.min(
            result.expires_in,
            result.state === "excused" ? 30 : result.due_in + 0.3,
          ),
        );
      } catch {
        if (valid()) {
          setMode("lost");
          schedule(60);
        }
      } finally {
        if (id === generation) {
          running = false;
          if (!stopped) setChecking(false);
        }
      }
    }
    function visibility() {
      window.clearTimeout(timer);
      generation++;
      running = false;
      setChecking(false);
      if (!document.hidden) void run(true);
    }
    retry.current = () => void run(true);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("online", visibility);
    window.addEventListener("pageshow", visibility);
    void run();
    return () => {
      stopped = true;
      generation++;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("online", visibility);
      window.removeEventListener("pageshow", visibility);
    };
  }, [sid]);
  if (!mode) return null;
  return (
    <button
      type="button"
      className="geo-watch"
      data-geo={mode}
      onClick={() => retry.current()}
      disabled={checking || mode === "excused"}
      title="Kiểm tra lại vị trí trong ca"
      aria-live="polite"
    >
      <MapPin size={15} />
      {checking ? "Đang định vị…" : presenceLabels[mode]}
      {!checking && mode !== "excused" && " · Kiểm tra lại"}
    </button>
  );
}
