import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { swapStream } from "./api";
import type { Me } from "./types";

const accessKeys = new Set([
  "me", "branches", "employees", "access-roles", "access-grants",
  "access-role-picker", "access-history", "access-candidates",
]);

const affected = new Set([
  "swaps",
  "approvals",
  "my-schedule",
  "my-schedule-shared",
  "swap-options",
  "schedules",
  "reports",
  "employee-home-schedule",
  "mobile-live-schedule",
  "employee-request-center",
  "mobile-requests",
  "notifications",
  "mobile-live-notices",
  "mobile-operations",
  "message-unread",
]);

// Merge the local mutation and its SSE echo into the same refresh batch.
export function notifySwapChange() {
  window.dispatchEvent(new Event("khub-swap-change"));
}

export function useSwapUpdates(me: Me) {
  const client = useQueryClient();
  const branch = me.branch.id;
  const enabled =
    me.role === "owner" ||
    !!me.employee_id ||
    me.can_manage_branch;
  useEffect(() => {
    if (!enabled) return;
    let controller: AbortController | undefined;
    let retry: number | undefined;
    let watchdog: number | undefined;
    let update: number | undefined;
    let live = false;
    let failures = 0;

    let all = false;
    let draft = false;
    let access = false;
    function refresh() {
      if (document.hidden) return;
      all = true;
      schedule();
    }
    const waiting = new Set<string>();
    function schedule() {
      if (update !== undefined) return;
      update = window.setTimeout(() => {
        update = undefined;
        const refreshAccess = access;
        access = false;
        const refreshDraft = draft;
        draft = false;
        const refreshAll = all;
        all = false;
        // A first fetch may have read its snapshot before the commit.
        const keys = new Set(waiting);
        waiting.clear();
        void client.invalidateQueries({
          predicate: (q) => {
            const key = String(q.queryKey[0]);
            if (
              !keys.has(q.queryHash) &&
              !(refreshAccess && accessKeys.has(key)) &&
              !(refreshAll && affected.has(key)) &&
              !(refreshDraft && key === "schedules")
            ) return false;
            if (
              q.isActive() &&
              q.state.fetchStatus === "fetching" &&
              q.state.data === undefined
            ) {
              waiting.add(q.queryHash);
              return false;
            }
            return true;
          },
        });
        if (waiting.size) schedule();
      }, 220 + Math.random() * 100);
    }

    async function connect() {
      if (document.hidden || controller) return;
      const active = new AbortController();
      controller = active;
      function arm() {
        window.clearTimeout(watchdog);
        watchdog = window.setTimeout(() => active.abort(), 25000);
      }
      arm();
      try {
        const reader = await swapStream(branch, active.signal);
        let partial = "";
        while (!active.signal.aborted) {
          const part = await reader.read();
          if (part.done || active.signal.aborted) break;
          arm();
          const lines = (partial + part.value).split("\n");
          partial = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const topic = line.slice(5).trim();
            if (topic === "ready") {
              live = true;
              failures = 0;
            }
            if (["ready", "access", "all"].includes(topic)) {
              access = true;
              schedule();
            }
            if (["checkout", "all", "ready"].includes(topic)) {
              for (const key of ["checkout-plans", "open-shifts", "attendance-device-status", "attendance-calendar", "notifications"]) {
                void client.invalidateQueries({ queryKey: [key] });
              }
            }
            if (["shift-request", "all", "ready"].includes(topic)) {
              for (const key of ["day-requests", "shift-request-inbox"]) {
                void client.invalidateQueries({ queryKey: [key] });
              }
              if (topic === "shift-request") refresh();
            }
            if (topic === "draft") {
              draft = true;
              schedule();
            }
            if (topic === "published" && me.can_manage_branch) {
              // Publishing advances the input revision for the next draft.
              void client.invalidateQueries({ queryKey: ["me"] });
            }
            if (["ready", "swap", "published", "all"].includes(topic)) refresh();
          }
        }
      } catch {
        // Poll only when the event stream is down.
      } finally {
        if (controller === active) {
          controller = undefined;
          live = false;
          window.clearTimeout(watchdog);
          retry = window.setTimeout(
            connect,
            Math.min(30000, 1000 * 2 ** failures++),
          );
        }
      }
    }
    function stop() {
      waiting.clear();
      controller?.abort();
      controller = undefined;
      live = false;
      window.clearTimeout(watchdog);
      window.clearTimeout(retry);
      window.clearTimeout(update);
      update = undefined;
    }
    function resume() {
      stop();
      if (!document.hidden) {
        void connect();
      }
    }
    const fallback = window.setInterval(() => {
      if (!live && !document.hidden) {
        access = true;
        refresh();
      }
    }, 10000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("khub-swap-change", refresh);
    void connect();
    return () => {
      stop();
      window.clearInterval(fallback);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("khub-swap-change", refresh);
    };
  }, [client, branch, enabled, me.id, me.can_manage_branch]);
}
