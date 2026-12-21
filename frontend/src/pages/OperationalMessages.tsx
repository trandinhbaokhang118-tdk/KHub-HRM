import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Clock3, FileText, Inbox } from "lucide-react";
import { api } from "../api";
import { ErrorBox, Loading } from "../components";
import { date, clock } from "../time";
import { useOperations, type Operation } from "./useOperations";
import { NoticeDetail } from "./NoticeDetail";
export function OperationalMessages({
  actionError,
  opened,
  onOpen,
}: {
  actionError?: unknown;
  opened: Operation | null;
  onOpen: (item: Operation) => void;
}) {
  const query = useOperations(),
    client = useQueryClient();
  const [filter, setFilter] = useState("all"),
    [error, setError] = useState<{ id: string; cause: unknown } | null>(null);
  const [reading, setReading] = useState(false);
  const labels: Record<string, string> = {
    all: "Tất cả",
    unread: "Chưa đọc",
    read: "Đã đọc",
    publication: "Từ cơ sở",
    attendance: "Chấm công",
    checkIn: "Vào ca",
    checkOut: "Ra ca / kết thúc ca",
    request: "Yêu cầu",
    correction: "Bổ sung công",
    notification: "Thông báo",
  };
  const rows =
    query.data?.filter((item) => {
      switch (filter) {
        case "all":
          return true;
        case "unread":
          return !item.read;
        case "read":
          return item.notification_id !== null && item.read;
        case "checkIn":
          return item.kind === "attendance" && item.id.startsWith("in:");
        case "checkOut":
          return item.kind === "attendance" && item.id.startsWith("out:");
        case "correction":
          return item.kind === "request" && item.id.startsWith("correction:");
        default:
          return item.kind === filter;
      }
    }) ?? [];

  async function markOpened(item: Operation) {
    if (reading) return;
    setError(null);
    if (!item.notification_id || item.read) return;
    setReading(true);
    try {
      await api(`/notifications/${item.notification_id}`, "PATCH");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["mobile-operations"] }),
        client.invalidateQueries({ queryKey: ["notifications"] }),
        client.invalidateQueries({ queryKey: ["message-unread"] }),
      ]);
    } catch (cause) {
      setError({ id: item.id, cause });
    } finally {
      setReading(false);
    }
  }
  return (
    <>
      {opened && (
        <>
          {error?.id === opened.id && (
            <ErrorBox
              error={error.cause}
              retry={() => void markOpened(opened)}
            />
          )}
          <NoticeDetail body={opened.body} createdAt={opened.created_at} />
        </>
      )}
      <div hidden={opened !== null}>
        <section className="hrm-operations">
          {!!query.data?.length && (
            <nav
              className="hrm-operation-filters"
              aria-label="Lọc tin vận hành"
            >
              {Object.entries(labels).map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </nav>
          )}
          {error && <ErrorBox error={error.cause} />}
          {!!actionError && <ErrorBox error={actionError} />}
          {query.isLoading ? (
            <Loading />
          ) : query.error ? (
            <ErrorBox error={query.error} retry={() => query.refetch()} />
          ) : !rows.length ? (
            <div className="hrm-operation-empty">
              <Inbox size={72} strokeWidth={1.2} aria-hidden="true" />
              <p>
                {filter === "all"
                  ? "Chưa có tin nhắn vận hành"
                  : "Chưa có tin trong mục này"}
              </p>
            </div>
          ) : (
            rows.map((x) => (
              <button
                type="button"
                disabled={reading}
                onClick={() => {
                  onOpen(x);
                  void markOpened(x);
                }}
                className={`hrm-operation-item ${!x.read ? "is-unread" : ""}`}
                key={x.id}
              >
                <span className="hrm-operation-icon">
                  {x.kind === "attendance" ? (
                    <Clock3 size={21} />
                  ) : x.kind === "request" ? (
                    <FileText size={21} />
                  ) : (
                    <Bell size={21} />
                  )}
                </span>
                <span className="hrm-operation-copy">
                  <strong>{x.title}</strong>
                  <span className="hrm-operation-preview">{x.body}</span>
                  <small>
                    {date(x.created_at)} · {clock(x.created_at)}
                  </small>
                </span>
              </button>
            ))
          )}
        </section>
      </div>
    </>
  );
}
