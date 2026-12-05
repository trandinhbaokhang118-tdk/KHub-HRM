import "./internal-posts.css";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Clipboard, UserRound } from "lucide-react";
import { api } from "../api";
import {
  DEFAULT_GREETING,
  useBranchGreeting,
  type BranchGreeting,
} from "../branch-greeting";
import { Button, ErrorBox, Loading } from "../components";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";

export function BranchMessagePage() {
  const { me } = useWorkspace();
  const query = useBranchGreeting(me.branch.id, false);
  if (query.isLoading) return <Loading label="Đang tải thông điệp…" />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => query.refetch()} />;
  if (!query.data) return null;
  return (
    <MessageEditor
      key={`${me.branch.id}:${query.data.version}`}
      initial={query.data}
      reload={() => query.refetch()}
    />
  );
}

function MessageEditor({
  initial,
  reload,
}: {
  initial: BranchGreeting;
  reload: () => unknown;
}) {
  const { me } = useWorkspace();
  const client = useQueryClient();
  const [message, setMessage] = useState(initial.message);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const writable = hasPermission(me, "internal.write");
  return (
    <section
      className="communications-page communications-message"
      aria-label="Thông điệp"
    >
      <div className="communications-message-heading">
        <div>
          <h2>Nội dung thông điệp</h2>
          <p>Thông điệp được hiển thị trên ứng dụng của nhân viên</p>
        </div>
        {writable && (
          <Button
            className="communications-default"
            disabled={busy}
            onClick={() => {
              setMessage(DEFAULT_GREETING);
            }}
          >
            <Clipboard size={17} /> Sử dụng thông điệp mặc định
          </Button>
        )}
      </div>
      <div className="communications-message-grid">
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (!writable || busy) return;
            setBusy(true);
            setError(null);
            try {
              const result = await api<BranchGreeting>(
                "/internal-posts/greeting",
                "PUT",
                { message: message.trim(), version: initial.version },
              );
              client.setQueryData(["branch-greeting", me.branch.id], result);
            } catch (cause) {
              setError(cause);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="communications-message-input">
            <textarea
              aria-label="Nội dung thông điệp"
              required
              maxLength={80}
              value={message}
              disabled={!writable || busy}
              onChange={(event) => {
                setMessage(event.target.value);
              }}
            />
            <span>{message.length}/80</span>
          </div>
          {error != null && <ErrorBox error={error} retry={() => reload()} />}
          <div className="communications-message-submit">
            {initial.version > 0 && message === initial.message && (
              <span role="status">Đã cập nhật thông điệp</span>
            )}
            {writable && (
              <Button
                type="submit"
                disabled={
                  busy || !message.trim() || message.trim() === initial.message
                }
              >
                {busy ? "Đang cập nhật…" : "Cập nhật"}
              </Button>
            )}
          </div>
        </form>
        <aside
          className="communications-message-preview"
          aria-label="Xem trước thông điệp"
        >
          <div className="communications-preview-sun" aria-hidden="true" />
          <div className="communications-preview-hill" aria-hidden="true" />
          <div className="communications-preview-greeting">
            <h3>Chào buổi chiều</h3>
            <Bell size={24} />
          </div>
          <div className="communications-preview-person">
            <span>
              <UserRound size={28} />
            </span>
            <div>
              <strong>Nhân viên Phục vụ</strong>
              <small>Bộ phận Phục vụ</small>
            </div>
          </div>
          <p>{message || "Thông điệp của bạn"}</p>
        </aside>
      </div>
    </section>
  );
}
