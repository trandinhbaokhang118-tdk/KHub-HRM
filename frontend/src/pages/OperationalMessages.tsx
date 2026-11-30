import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bell, Clock3, FileText, Inbox } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Loading } from "../components";
import { date, clock } from "../time";
import { useOperations } from "./useOperations";
export function OperationalMessages({
  actionError,
}: {
  actionError?: unknown;
}) {
  const query = useOperations(),
    client = useQueryClient();
  const [filter, setFilter] = useState("all"),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState<string | null>(null);
  const labels: Record<string, string> = {
    all: "Tất cả",
    publication: "Từ cơ sở",
    attendance: "Chấm công",
    request: "Yêu cầu",
    notification: "Thông báo",
  };
  const rows =
    query.data?.filter((x) => filter === "all" || x.kind === filter) || [];
  return (
    <section className="hrm-operations">
      {!!query.data?.length && (
        <nav className="hrm-operation-filters" aria-label="Lọc tin vận hành">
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
      {!!error && <ErrorBox error={error} />}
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
          <article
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
            <div>
              <h2>{x.title}</h2>
              <p>{x.body}</p>
              <small>
                {date(x.created_at)} · {clock(x.created_at)}
              </small>
              <div className="hrm-operation-actions">
                <Link to={x.href}>Xem chi tiết</Link>
                {x.notification_id && !x.read && (
                  <Button
                    variant="secondary"
                    disabled={busy !== null}
                    onClick={async () => {
                      setBusy(x.id);
                      setError(null);
                      try {
                        await api(
                          `/notifications/${x.notification_id}`,
                          "PATCH",
                        );
                        await query.refetch();
                        await client.invalidateQueries({
                          queryKey: ["notifications"],
                        });
                      } catch (e) {
                        setError(e);
                      } finally {
                        setBusy(null);
                      }
                    }}
                  >
                    Đánh dấu đã đọc
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))
      )}
    </section>
  );
}
