import { useState } from "react";
import { Bell } from "lucide-react";
import { Button, ErrorBox } from "./components";
import { useWorkspace } from "./workspace";
import {
  disableNativePush,
  hasNativePush,
  nativePushAvailable,
  registerNativePush,
} from "./native-push";

export function DevicePushSettings() {
  const { me } = useWorkspace();
  const [enabled, setEnabled] = useState(() => hasNativePush(me.id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return (
    <section className="panel padded">
      <h2>
        <Bell size={18} /> Thông báo trên điện thoại
      </h2>
      <p>
        {nativePushAvailable()
          ? "Nhận kết quả duyệt, cập nhật và nhắc ca khi ứng dụng đã đóng. Cần kết nối mạng và quyền thông báo của điện thoại."
          : "Thông báo nổi hiển thị khi đang mở trang. Để nhận khi đã đóng, dùng bản Android/iOS KHub được cấu hình push."}
      </p>
      {nativePushAvailable() && (
        <Button
          disabled={busy}
          variant="secondary"
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              if (enabled) await disableNativePush(me.id);
              else await registerNativePush(me.id, true);
              setEnabled(!enabled);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy
            ? "Đang xử lý…"
            : enabled
              ? "Tắt thông báo thiết bị"
              : "Bật thông báo thiết bị"}
        </Button>
      )}
      {!!error && <ErrorBox error={error} />}
    </section>
  );
}
