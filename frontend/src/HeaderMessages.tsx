import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  MessageSquare,
  Megaphone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { api } from "./api";
import {
  conversationName,
  type Conversation,
  type MessageEntry,
} from "./conversations";
import { useWorkspace } from "./workspace";
import "./header-messages.css";

export function HeaderMessages() {
  const { me } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const region = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const conversations = useQuery({
    queryKey: ["mobile-conversations", me.branch.id, 1],
    queryFn: () => api<Conversation[]>("/mobile/conversations?page=1"),
    enabled: open,
    staleTime: 10_000,
  });
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!region.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const term = search.trim().toLocaleLowerCase("vi");
  const rows = (conversations.data ?? [])
    .filter((item) =>
      [
        conversationName(item, me.id),
        ...item.members.map((member) => member.name),
      ].some((name) => name.toLocaleLowerCase("vi").includes(term)),
    )
    .slice(0, 6);
  const entry = (messageEntry: MessageEntry) => ({ messageEntry });
  return (
    <div className="header-message-menu" ref={region}>
      <button
        ref={trigger}
        type="button"
        className="icon-button header-messages"
        aria-label="Tin nhắn đội ngũ"
        aria-expanded={open}
        aria-controls="header-message-panel"
        onClick={() => setOpen(!open)}
      >
        <MessageSquare size={20} />
      </button>
      {open && (
        <section
          className="header-message-panel"
          id="header-message-panel"
          aria-label="Tin nhắn đội ngũ"
        >
          <h2>Tin nhắn</h2>
          <label className="header-message-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Tìm hội thoại theo tên"
              aria-label="Tìm hội thoại theo tên"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div className="header-message-actions">
            <Link
              to="/employee/messages"
              state={entry({ mode: "direct" })}
              onClick={() => setOpen(false)}
            >
              <Plus size={17} /> Tin nhắn mới
            </Link>
            <Link
              to="/employee/messages"
              state={entry({ mode: "group" })}
              onClick={() => setOpen(false)}
            >
              <Users size={17} /> Tạo nhóm
            </Link>
            <Link
              to="/employee/messages"
              state={entry({ mode: "channel" })}
              onClick={() => setOpen(false)}
            >
              <Megaphone size={17} /> Kênh thông báo
            </Link>
          </div>
          <div className="header-message-list">
            {conversations.isLoading ? (
              <p>Đang tải hội thoại…</p>
            ) : conversations.error ? (
              <button
                type="button"
                onClick={() => void conversations.refetch()}
              >
                Không tải được hội thoại. Thử lại
              </button>
            ) : rows.length ? (
              rows.map((item) => (
                <Link
                  key={item.id}
                  to="/employee/messages"
                  state={entry({ conversationId: item.id })}
                  onClick={() => setOpen(false)}
                >
                  <strong>{conversationName(item, me.id)}</strong>
                  <span>{item.last_message || "Chưa có tin nhắn"}</span>
                </Link>
              ))
            ) : (
              <p>
                {term
                  ? "Không tìm thấy hội thoại gần đây."
                  : "Chưa có cuộc trò chuyện."}
              </p>
            )}
          </div>
          <Link
            className="header-message-expand"
            to="/employee/messages"
            state={entry({ search })}
            onClick={() => setOpen(false)}
          >
            Xem tất cả trong Tin nhắn <ArrowUpRight size={17} />
          </Link>
        </section>
      )}
    </div>
  );
}
