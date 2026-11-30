import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { api } from "./api";
import { BrandMark } from "./Brand";
import { PushNotifications } from "@capacitor/push-notifications";
import {
  hasNativePush,
  nativePushAvailable,
  registerNativePush,
} from "./native-push";
import { useWorkspace } from "./workspace";
import type { OwnShift } from "./types";
import {
  presentNotice,
  shiftNotices,
  type LiveNotice,
  type NoticeRow,
} from "./mobile-notices";
import "./mobile-live-notices.css";

export function MobileLiveNotices() {
  const { me } = useWorkspace();
  const navigate = useNavigate();
  const [queue, setQueue] = useState<LiveNotice[]>([]);
  const [now, setNow] = useState(Date.now());
  const key = `khub-live-notices:${me.id}:${me.branch.id}`;
  const seen = useRef(new Set<string>());
  const initialized = useRef(false);
  useEffect(() => {
    if (!nativePushAvailable()) return;
    let active = true;
    const received = PushNotifications.addListener(
      "pushNotificationReceived",
      (notification) => {
        if (!active) return;
        const notice = presentNotice({
          id: notification.data?.notice_id || notification.id,
          message: notification.body || "Bạn có cập nhật mới từ cơ sở.",
          read: false,
          created_at: new Date().toISOString(),
          event_key: notification.data?.event_key,
        });
        if (seen.current.has(notice.id)) return;
        seen.current.add(notice.id);
        setQueue((rows) => [...rows, notice].slice(-5));
      },
    );
    const clicked = PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (event) => {
        if (!active) return;
        const href = event.notification.data?.href;
        if (
          [
            "/my-schedule",
            "/employee/requests",
            "/swaps",
            "/attendance",
            "/tasks/mine",
            "/notifications",
          ].includes(href)
        )
          navigate(href);
        else navigate("/notifications");
      },
    );
    if (hasNativePush(me.id))
      void registerNativePush(me.id, false).catch(() => {
        /* Settings exposes retry and configuration errors. */
      });
    return () => {
      active = false;
      void received.then((handle) => handle.remove());
      void clicked.then((handle) => handle.remove());
    };
  }, [me.id, navigate]);
  const notices = useQuery({
    queryKey: ["mobile-live-notices", me.id],
    queryFn: () => api<NoticeRow[]>("/notifications"),
    refetchInterval: 10_000,
    refetchOnWindowFocus: "always",
  });
  const schedule = useQuery({
    queryKey: ["mobile-live-schedule", me.id, me.branch.id],
    queryFn: () => api<OwnShift[]>("/me/schedule"),
    enabled: !!me.employee_id,
    refetchInterval: 30_000,
    refetchOnWindowFocus: "always",
  });
  useEffect(() => {
    try {
      seen.current = new Set(JSON.parse(sessionStorage.getItem(key) || "[]"));
    } catch {
      seen.current = new Set();
    }
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, [key]);
  useEffect(() => {
    if (!notices.data) return;
    const fresh: LiveNotice[] = [];
    for (const row of [...notices.data].reverse()) {
      const notice = presentNotice(row);
      if (
        !seen.current.has(notice.id) &&
        !row.read &&
        (initialized.current ||
          Date.now() - Date.parse(row.created_at) < 5 * 60_000)
      )
        fresh.push(notice);
      seen.current.add(notice.id);
    }
    initialized.current = true;
    if (fresh.length) setQueue((current) => [...current, ...fresh].slice(-5));
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify([...seen.current].slice(-300)),
      );
    } catch {
      /* Banners still work if storage is unavailable. */
    }
  }, [notices.data, key]);
  useEffect(() => {
    if (!schedule.data || schedule.isFetching || schedule.isError) return;
    const fresh = shiftNotices(schedule.data, now, me.branch.name).filter(
      (notice) => !seen.current.has(notice.id),
    );
    if (!fresh.length) return;
    for (const notice of fresh) seen.current.add(notice.id);
    setQueue((current) => [...current, ...fresh].slice(-5));
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify([...seen.current].slice(-300)),
      );
    } catch {
      /* Optional deduplication persistence. */
    }
  }, [
    schedule.data,
    schedule.isFetching,
    schedule.isError,
    now,
    me.branch.name,
    key,
  ]);
  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((rows) => rows.slice(1)), 9_000);
    return () => clearTimeout(timer);
  }, [current]);
  if (!current) return null;
  return (
    <aside
      className="mobile-live-notice"
      role="status"
      aria-live="polite"
      aria-label="Thông báo mới"
    >
      <BrandMark size={48} />
      <button
        className="mobile-live-notice-content"
        onClick={() => {
          navigate(current.href);
          setQueue((rows) => rows.slice(1));
        }}
      >
        <span>
          <strong>{current.title}</strong>
          <small>bây giờ</small>
        </span>
        <p>{current.message}</p>
      </button>
      <button
        className="mobile-live-notice-close"
        aria-label="Đóng thông báo nổi"
        onClick={() => setQueue((rows) => rows.slice(1))}
      >
        <X size={18} />
      </button>
    </aside>
  );
}
