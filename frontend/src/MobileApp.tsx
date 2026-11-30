import { useEffect, useState } from "react";
import { Download, Smartphone, WifiOff, CheckCircle2 } from "lucide-react";
import { canInstall, installApp, isInstalled } from "./pwa";

export function MobileInstallCard() {
  const [available, setAvailable] = useState(canInstall);
  const [installed, setInstalled] = useState(isInstalled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const update = () => { setAvailable(canInstall()); setInstalled(isInstalled()); };
    window.addEventListener("khub-install-status", update);
    return () => window.removeEventListener("khub-install-status", update);
  }, []);
  return <section className="panel padded mobile-install-card" id="install" aria-labelledby="install-title">
    <Smartphone size={28} aria-hidden="true" />
    <h2 id="install-title">Cài Khub HRM trên điện thoại</h2>
    {installed ? <p><CheckCircle2 size={18} aria-hidden="true" /> Bạn đang mở ứng dụng từ màn hình chính.</p> : <>
      <p>Mở nhanh lịch làm việc và quản lý đội ngũ từ màn hình chính của bạn.</p>
      {available && <button className="button" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const result = await installApp();
          setMessage(result === "accepted" ? "Đã chấp nhận yêu cầu cài. Hãy kiểm tra màn hình chính của bạn." : "Bạn có thể cài lại từ menu của trình duyệt.");
        } catch { setMessage("Chưa mở được yêu cầu cài. Hãy dùng menu của trình duyệt."); }
        finally { setBusy(false); }
      }}><Download size={18} aria-hidden="true" />{busy ? "Đang mở yêu cầu…" : "Cài ứng dụng"}</button>}
      <ol>
        <li><strong>Android:</strong> mở menu trình duyệt, chọn Cài ứng dụng hoặc Thêm vào màn hình chính.</li>
        <li><strong>iPhone:</strong> mở mục Chia sẻ, chọn Thêm vào màn hình chính.</li>
      </ol>
      <p className="muted">Dùng địa chỉ HTTPS của Cài Khub HRM trên điện thoại. Các thao tác công việc cần kết nối mạng.</p>
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}

export function ConnectionStatus() {
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  return offline ? <div className="connection-status" role="status"><WifiOff size={18} aria-hidden="true" />Đang mất mạng. Kết nối lại để tải dữ liệu và gửi thao tác.</div> : null;
}
