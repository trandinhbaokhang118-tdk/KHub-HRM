import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { api } from "./api";
import { useWorkspace } from "./workspace";
import type { AttendanceDeviceStatus } from "./AttendanceDevice";
import "./presence.css";
import {
  backgroundAvailable,
  shiftLocation,
  stopBackground,
  type Ticket,
  type BackgroundState,
} from "./ios-presence";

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
  useEffect(() => {
    if (data && !session) stopBackground();
  }, [data, session]);
  if (!session) return null;
  return backgroundAvailable() ? (
    <IOSWatch key={session} sid={session} />
  ) : (
    <Watch key={session} sid={session} />
  );
}

function IOSWatch({ sid }: { sid: string }) {
  const [current, set] = useState<BackgroundState | null>(null);
  const [error, show] = useState("");
  const [busy, pending] = useState(false);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    function apply(value: BackgroundState) {
      if (!alive.current) return;
      if (value.running && value.session_id !== sid) {
        stopBackground();
        return;
      }
      set(value);
    }
    const listener = shiftLocation.addListener("change", apply);
    void shiftLocation
      .status()
      .then(apply)
      .catch(() => show("Không đọc được trạng thái định vị nền."));
    return () => {
      alive.current = false;
      void listener.then((handle) => handle.remove()).catch(() => undefined);
    };
  }, [sid]);
  async function toggle() {
    if (busy) return;
    pending(true);
    show("");
    try {
      if (current?.running) {
        await shiftLocation.end();
        return;
      }
      const grant = await api<Ticket>("/attendance-device/ios-ticket", "POST", {
        session_id: sid,
      });
      if (alive.current && grant.session_id === sid)
        set(await shiftLocation.begin(grant));
    } catch (e) {
      show(e instanceof Error ? e.message : "Không bật được định vị nền.");
    } finally {
      pending(false);
    }
  }
  const label =
    current?.state && Object.hasOwn(presenceLabels, current.state)
      ? presenceLabels[current.state as Presence["state"]]
      : current?.state === "denied"
        ? "Cần bật vị trí chính xác"
        : current?.state === "permission"
          ? "Chờ cấp quyền"
          : "Đang định vị";
  return (
    <>
      {!current?.running && <Watch sid={sid} inline />}
      <aside className="ios-presence" aria-label="Định vị trong ca">
        {error && <small role="alert">{error}</small>}
        {current?.state === "denied" && (
          <small>Cho phép vị trí chính xác trong Cài đặt iPhone.</small>
        )}
        {current?.running && (
          <button type="button" onClick={() => void shiftLocation.check()}>
            {label} · Đo lại
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => void toggle()}>
          {current?.running
            ? "Tắt định vị nền"
            : "Bật định vị khi khóa màn hình"}
        </button>
      </aside>
    </>
  );
}

function Watch({ sid, inline }: { sid: string; inline?: boolean }) {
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
      className={inline ? "geo-watch ios-foreground" : "geo-watch"}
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
