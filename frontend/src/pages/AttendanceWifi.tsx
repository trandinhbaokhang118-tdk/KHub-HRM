import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Wifi,
  Info,
  XCircle,
  SlidersHorizontal,
  Settings,
  ChevronRight,
  Headphones,
  Home,
  UserCheck,
  Filter,
} from "lucide-react";
import { api } from "../api";
import { Capacitor } from "@capacitor/core";
import { readCompanyWifi, type NativeWifi } from "../native-wifi";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Form, Loading, Modal } from "../components";
import "./attendance-wifi.css";
import { useConfirmAction, useUnsavedChanges } from "../useConfirmAction";

type WifiSetup = {
  branch_id: string;
  version: number;
  wifi_ssid: string;
  wifi_bssid: string;
  automatic_checkin_enabled: boolean;
};
export function WifiAttendanceAction({
  autoNotice = false,
}: {
  autoNotice?: boolean;
}) {
  const { me } = useWorkspace();
  const nav = useNavigate();
  const [dismissed, setDismissed] = useState(false);
  const [notice, setNotice] = useState(false);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; wifi_configured?: boolean | null }[]>("/branches"),
    enabled: me.role === "owner",
  });
  if (me.role !== "owner") return null;
  return (
    <>
      <Button
        className="wifi-attendance-action"
        variant="secondary"
        onClick={() => {
          if (
            branches.data?.find((b) => b.id === me.branch.id)
              ?.wifi_configured === false
          )
            setNotice(true);
          else nav("/attendance");
        }}
      >
        Chấm công
      </Button>
      <Modal
        className="owner-wifi-notice"
        description={null}
        open={
          notice ||
          (autoNotice &&
            !dismissed &&
            window.matchMedia("(max-width: 700px)").matches &&
            branches.data?.find((b) => b.id === me.branch.id)
              ?.wifi_configured === false)
        }
        title="Thông báo"
        onClose={() => {
          setNotice(false);
          setDismissed(true);
        }}
      >
        <p className="wifi-unconfigured">
          Chi nhánh {me.branch.name} chưa được cấu hình WiFi! Hãy cấu hình ngay
          để nhân viên có thể thực hiện chấm công
        </p>

        <div className="wifi-notice-actions">
          <Button
            variant="secondary"
            onClick={() => {
              setNotice(false);
              setDismissed(true);
            }}
          >
            Quay lại
          </Button>
          <Button
            onClick={() => {
              setNotice(false);
              setDismissed(true);
              nav("/settings/wifi");
            }}
          >
            Cấu hình WiFi
          </Button>
        </div>
      </Modal>
    </>
  );
}
// Keep setup above every owner route, including direct links and desktop login.
export function OwnerWifiSetupGate() {
  const { me } = useWorkspace();
  const [configuring, setConfiguring] = useState(false);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; wifi_configured?: boolean | null }[]>("/branches"),
    enabled: me.role === "owner",
  });
  const required =
    me.role === "owner" &&
    !me.branch.onboarding_pending &&
    branches.data?.find((branch) => branch.id === me.branch.id)
      ?.wifi_configured === false;
  return (
    <Modal
      open={required}
      onClose={() => {}}
      dismissible={false}
      title={
        configuring ? "Cấu hình WiFi chấm công" : "Thiết lập WiFi chấm công"
      }
      description={null}
      wide={configuring}
      className="owner-wifi-setup-gate"
    >
      {configuring ? (
        <AttendanceWifiPage />
      ) : (
        <>
          <p>
            Chi nhánh {me.branch.name} chưa được cấu hình WiFi. Hãy hoàn tất cấu
            hình để tiếp tục sử dụng.
          </p>
          <Button onClick={() => setConfiguring(true)}>Cấu hình WiFi</Button>
        </>
      )}
    </Modal>
  );
}
export function WifiSettingsLink() {
  const { me } = useWorkspace();
  if (me.role !== "owner") return null;
  return (
    <section className="wifi-settings-links">
      <h2>Cài đặt</h2>
      <div>
        <a href="#general-settings">
          <span>
            <Settings size={27} />
          </span>
          Cài đặt chung
        </a>
        <Link to="/settings/wifi">
          <span>
            <Wifi size={27} />
          </span>
          WiFi chấm công
          <ChevronRight size={16} />
        </Link>
      </div>
    </section>
  );
}

export function AttendanceWifiPage() {
  const { me } = useWorkspace();
  const [selected, setSelected] = useState(me.branch.id);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const { confirm, confirmation } = useConfirmAction();
  const [help, setHelp] = useState(false);
  useUnsavedChanges(dirty, confirm, busy);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner",
  });
  if (me.role !== "owner")
    return (
      <ErrorBox
        error={new Error("Chỉ chủ cơ sở được cấu hình WiFi chấm công.")}
      />
    );
  return (
    <div className="attendance-wifi-page">
      {confirmation}
      <Modal
        open={help}
        title="Hướng dẫn WiFi"
        onClose={() => setHelp(false)}
        description={null}
      >
        <p>
          Kết nối WiFi của cơ sở, lấy thông tin mạng trên ứng dụng hoặc nhập thủ
          công trên trình duyệt, kiểm tra rồi lưu cấu hình.
        </p>
        <Button onClick={() => setHelp(false)}>Đã hiểu</Button>
      </Modal>
      <header className="wifi-page-heading">
        <Link
          to={
            window.matchMedia("(max-width: 700px)").matches
              ? "/app"
              : "/settings"
          }
          aria-label="Quay lại Cài đặt"
          onClick={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <ArrowLeft size={22} />
        </Link>
        <h1>Cấu hình WiFi</h1>
        <div className="wifi-mobile-tools">
          <UserCheck size={21} />
          <span>
            <button
              type="button"
              aria-label="Hướng dẫn WiFi"
              onClick={() => setHelp(true)}
            >
              <Headphones size={22} />
            </button>
            <Link to="/app" aria-label="Trang chủ">
              <Home size={22} />
            </Link>
          </span>
        </div>
      </header>
      <div className="wifi-branch-filter">
        <SlidersHorizontal className="wifi-desktop-filter" size={20} />
        <Filter className="wifi-mobile-filter" size={23} />
        <label>
          <span className="wifi-branch-label">Chi nhánh</span>
          <select
            aria-label="Chi nhánh cấu hình WiFi"
            value={selected}
            onChange={async (e) => {
              const next = e.target.value;
              if (
                dirty &&
                !(await confirm("Bỏ thay đổi WiFi chưa lưu và đổi chi nhánh?"))
              )
                return;
              setDirty(false);
              setSelected(next);
            }}
            disabled={!branches.data || busy}
          >
            {!branches.data?.some((b) => b.id === selected) && (
              <option value={selected}>{me.branch.name}</option>
            )}
            {branches.data?.map((b) => (
              <option value={b.id} key={b.id}>
                {b.name}
                {b.active ? "" : " · Tạm khóa"}
              </option>
            ))}
          </select>
        </label>
      </div>
      {branches.error ? (
        <ErrorBox error={branches.error} retry={() => branches.refetch()} />
      ) : (
        <WifiForm
          key={selected}
          branchId={selected}
          setDirty={setDirty}
          setBusy={setBusy}
          active={
            branches.data?.find((b) => b.id === selected)?.active !== false
          }
        />
      )}
    </div>
  );
}

function WifiForm({
  branchId,
  active,
  setDirty,
  setBusy,
}: {
  branchId: string;
  active: boolean;
  setDirty: (value: boolean) => void;
  setBusy: (value: boolean) => void;
}) {
  const client = useQueryClient();
  const nav = useNavigate();
  const query = useQuery({
    queryKey: ["attendance-wifi", branchId],
    queryFn: () => api<WifiSetup>(`/branches/${branchId}/attendance-setup`),
    refetchOnWindowFocus: false,
  });
  const [autoInfo, setAutoInfo] = useState(false);
  const { confirm, confirmation } = useConfirmAction();
  const [capturing, setCapturing] = useState(false);
  const native = Capacitor.isNativePlatform();
  const [captured, setCaptured] = useState<NativeWifi | null>(null);
  const [captureError, setCaptureError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [reloadError, setReloadError] = useState<unknown>(null);
  const [reloadVersion, setReloadVersion] = useState(0);
  if (query.isLoading) return <Loading label="Đang tải cấu hình WiFi…" />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => query.refetch()} />;
  if (!query.data) return null;
  return (
    <>
      {confirmation}
      <div className="wifi-information">
        <Info size={23} />
        <p>
          {native
            ? "Kết nối WiFi tại cơ sở, bấm Lấy thông tin WiFi hiện tại, kiểm tra rồi Lưu. Bạn cũng có thể nhập thủ công bên dưới."
            : "Nhập thủ công tên WiFi (SSID) và MAC điểm phát (BSSID) từ trang quản trị router, rồi bấm Lưu. Safari không tự đọc được thông tin WiFi đang kết nối."}
        </p>
      </div>
      <Button
        className="wifi-capture-button"
        variant="secondary"
        disabled={capturing || !active}
        aria-busy={capturing}
        onClick={async () => {
          if (!native) {
            setAutoInfo(true);
            return;
          }
          setCaptureError(null);
          setCapturing(true);
          setBusy(true);
          try {
            setCaptured(await readCompanyWifi());
            setDirty(true);
          } catch (error) {
            setCaptureError(error);
          } finally {
            setCapturing(false);
            setBusy(false);
          }
        }}
      >
        <Wifi size={20} />
        {capturing
          ? "Đang đọc WiFi…"
          : native
            ? "Lấy thông tin WiFi hiện tại"
            : "Hướng dẫn nhập WiFi thủ công"}
      </Button>
      {!!captureError && <ErrorBox error={captureError} />}
      <WifiFields
        captured={captured}
        key={`${branchId}:${query.data.version}:${reloadVersion}`}
        setup={query.data}
        active={active}
        saved={saved}
        changed={() => {
          setSaved(false);
          setDirty(true);
        }}
        onSave={async (ssid, bssid) => {
          setBusy(true);
          try {
            const response = await api<
              Pick<WifiSetup, "version" | "wifi_ssid" | "wifi_bssid">
            >(`/branches/${branchId}/attendance-setup`, "PUT", {
              version: query.data!.version,
              wifi_ssid: ssid,
              wifi_bssid: bssid,
            });
            client.setQueryData(["attendance-wifi", branchId], {
              ...query.data,
              ...response,
            });
            setSaved(true);
            setDirty(false);
            await Promise.all([
              client.invalidateQueries({ queryKey: ["branches"] }),
              client.invalidateQueries({ queryKey: ["notifications"] }),
              client.invalidateQueries({ queryKey: ["me"] }),
            ]);
            if (window.matchMedia("(max-width: 700px)").matches)
              nav("/app", { state: { wifiSaved: true } });
          } finally {
            setBusy(false);
          }
        }}
      />
      <div className="wifi-footer-note">
        <p>
          Tên WiFi và MAC được lưu để quản lý cấu hình. Việc lưu không xác minh
          bạn đang kết nối đúng mạng và không tự tạo giờ công.
        </p>
        <Button
          variant="ghost"
          disabled={reloading}
          onClick={async () => {
            if (!(await confirm("Tải lại và bỏ thay đổi WiFi chưa lưu?")))
              return;
            setReloading(true);
            setReloadError(null);
            try {
              const fresh = await api<WifiSetup>(
                `/branches/${branchId}/attendance-setup`,
              );
              client.setQueryData(["attendance-wifi", branchId], fresh);
              setSaved(false);
              setReloadVersion((v) => v + 1);
              setDirty(false);
            } catch (e) {
              setReloadError(e);
            } finally {
              setReloading(false);
            }
          }}
        >
          Tải lại cấu hình
        </Button>
      </div>
      {!!reloadError && <ErrorBox error={reloadError} />}
      <Modal
        open={autoInfo}
        title="Lấy thông tin WiFi hiện tại"
        onClose={() => setAutoInfo(false)}
      >
        <div className="wifi-browser-notice">
          <Info size={22} />
          <p>
            Trình duyệt trên điện thoại và máy tính không cung cấp tên WiFi hoặc
            địa chỉ MAC của điểm phát. Hãy xem thông tin trong cài đặt mạng hoặc
            trang quản trị router, rồi nhập vào biểu mẫu.
          </p>
        </div>
        <p className="muted">
          Không dùng địa chỉ MAC riêng tư của điện thoại thay cho MAC điểm phát
          WiFi.
        </p>
        <Button onClick={() => setAutoInfo(false)}>Đã hiểu</Button>
      </Modal>
    </>
  );
}

function WifiFields({
  captured,
  setup,
  active,
  onSave,
  saved,
  changed,
}: {
  captured: NativeWifi | null;
  setup: WifiSetup;
  active: boolean;
  onSave: (ssid: string, bssid: string) => Promise<void>;
  saved: boolean;
  changed: () => void;
}) {
  const [ssid, setSsid] = useState(setup.wifi_ssid);
  const [bssid, setBssid] = useState(setup.wifi_bssid || "");
  useEffect(() => {
    if (captured) {
      setSsid(captured.ssid);
      setBssid(captured.bssid);
    }
  }, [captured]);
  return (
    <Form
      label="Lưu"
      disabled={!active}
      onSubmit={async () => {
        const name = ssid.trim();
        const mac = bssid.trim().replace(/-/g, ":").toUpperCase();
        if (new TextEncoder().encode(name).length > 32)
          throw new Error("Tên WiFi tối đa 32 byte UTF-8.");
        if (!name || !mac) throw new Error("Nhập tên WiFi và địa chỉ MAC.");
        if (!/^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac))
          throw new Error(
            "Địa chỉ MAC cần 6 cặp ký tự hex, ví dụ 02:00:00:00:00:01.",
          );
        await onSave(name, mac);
      }}
    >
      <div className="wifi-form-fields">
        <div className="wifi-config-field">
          <label htmlFor="wifi-name">
            Tên WiFi <b>*</b>
          </label>
          <input
            id="wifi-name"
            autoComplete="off"
            maxLength={32}
            placeholder="Nhập tên WiFi"
            value={ssid}
            onChange={(e) => {
              setSsid(e.target.value);
              changed();
            }}
          />
          <button
            type="button"
            aria-label="Xóa tên WiFi"
            onClick={() => {
              setSsid("");
              changed();
              document.getElementById("wifi-name")?.focus();
            }}
          >
            <XCircle size={20} />
          </button>
        </div>
        <div className="wifi-config-field">
          <label htmlFor="wifi-mac">
            Địa chỉ MAC (BSSID) <b>*</b>
          </label>
          <input
            id="wifi-mac"
            aria-describedby="wifi-mac-help"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={17}
            spellCheck={false}
            placeholder="02:00:00:00:00:01"
            value={bssid}
            onChange={(e) => {
              setBssid(e.target.value);
              changed();
            }}
          />
          <button
            type="button"
            aria-label="Xóa địa chỉ MAC"
            onClick={() => {
              setBssid("");
              changed();
              document.getElementById("wifi-mac")?.focus();
            }}
          >
            <XCircle size={20} />
          </button>
        </div>
      </div>
      <p id="wifi-mac-help" className="muted">
        Dùng BSSID của điểm phát WiFi đúng băng tần đang sử dụng; không dùng MAC
        WAN/LAN trên router hoặc Địa chỉ WiFi riêng tư của iPhone. Hãy nhờ người
        quản lý mạng cung cấp BSSID nếu chưa xác định được.
      </p>
      {!active && (
        <p role="alert">Chi nhánh đang tạm khóa, không thể lưu cấu hình.</p>
      )}
      {saved && (
        <p className="wifi-save-success" role="status">
          Đã lưu cấu hình WiFi chấm công.
        </p>
      )}
    </Form>
  );
}
