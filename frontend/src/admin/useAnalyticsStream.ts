import { useEffect, useRef, useState } from "react";
import { analyticsStream } from "../api";
import { useQueryClient } from "@tanstack/react-query";

export function useAnalyticsStream(enabled: boolean, source: string) {
  const client = useQueryClient();
  const [live, setLive] = useState(false);
  const access = source === "access";
  const current = useRef(source);
  useEffect(() => {
    current.current = source;
  }, [source]);

  useEffect(() => {
    if (!enabled) return;
    let controller: AbortController | undefined;
    let reconnect: number | undefined;
    let update: number | undefined;
    let watchdog: number | undefined;
    let failures = 0;

    function scheduleUpdate() {
      if (update !== undefined) return;
      update = window.setTimeout(() => {
        update = undefined;
        const filter = { queryKey: [access ? "admin-access" : "admin-analytics"] };
        // A commit can arrive after the running query took its snapshot.
        if (client.isFetching(filter)) {
          scheduleUpdate();
          return;
        }
        void client.invalidateQueries(filter);
      }, 300);
    }

    async function connect() {
      if (document.hidden) return;
      const active = new AbortController();
      controller = active;
      const arm = () => {
        window.clearTimeout(watchdog);
        watchdog = window.setTimeout(() => active.abort(), 25000);
      };
      arm();
      try {
        const reader = await analyticsStream(active.signal);
        let buffer = "";
        while (!active.signal.aborted) {
          const part = await reader.read();
          if (part.done || active.signal.aborted) break;
          arm();
          const lines = (buffer + part.value).split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const topic = line.slice(5).trim();
            if (topic === "ready") {
              failures = 0;
              setLive(true);
            }
            if (["ready", "all", "accounts", current.current].includes(topic))
              scheduleUpdate();
          }
        }
      } catch {
        // The regular query polls while the event stream is unavailable.
      } finally {
        if (controller === active) {
          window.clearTimeout(watchdog);
          setLive(false);
          reconnect = window.setTimeout(
            connect,
            Math.min(30000, 1000 * 2 ** failures++),
          );
        }
      }
    }

    function stop() {
      controller?.abort();
      controller = undefined;
      window.clearTimeout(watchdog);
      window.clearTimeout(reconnect);
      window.clearTimeout(update);
      update = undefined;
      setLive(false);
    }
    function visibility() {
      if (document.hidden) stop();
      else void connect();
    }
    document.addEventListener("visibilitychange", visibility);
    void connect();
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      stop();
    };
  }, [enabled, client, access]);
  return live;
}
