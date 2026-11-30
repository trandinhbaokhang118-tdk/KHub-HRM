import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Bell, Clock3, FileText } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Loading } from "../components";
import { date, clock } from "../time";
export type Operation = {
  id: string;
  kind: string;
  title: string;
  body: string;
  created_at: string;
  href: string;
  read: boolean;
  notification_id: string | null;
};
function useOperations() {
  const { me } = useWorkspace();
  return useQuery({
    queryKey: ["mobile-operations", me.branch.id],
    queryFn: () => api<Operation[]>("/mobile/operations"),
    refetchInterval: 15000,
  });
}
export function OperationalMessages() {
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
      <p className="hrm-operation-note">
        Đồng bộ từ dữ liệu cơ sở và tài khoản của bạn. Cập nhật mỗi 15 giây khi
        mở trang.
      </p>
      {!!error && <ErrorBox error={error} />}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !rows.length ? (
        <div className="hrm-card hrm-empty">
          <Bell size={30} />
          <h2>Chưa có tin nhắn vận hành</h2>
          <p>Thông báo và hoạt động mới sẽ xuất hiện tại đây.</p>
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
