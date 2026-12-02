import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useWorkspace } from "./workspace";
import "./message-unread.css";
export function MessageUnreadBadge() {
  const { me } = useWorkspace();
  const count = useQuery({
    queryKey: ["message-unread", me.id, me.branch.id],
    queryFn: () => api<{ total: number }>("/mobile/message-unread"),
    enabled: me.role !== "admin",
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });
  const total = count.data?.total ?? 0;
  return total > 0 ? (
    <span
      className="mobile-message-badge"
      aria-label={`${total} tin nhắn chưa đọc`}
    >
      {total > 99 ? "99+" : total}
    </span>
  ) : null;
}
