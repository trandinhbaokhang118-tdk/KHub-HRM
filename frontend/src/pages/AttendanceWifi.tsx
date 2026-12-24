import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Wifi,
  Info,
  XCircle,
  SlidersHorizontal,
  ChevronRight,
  Headphones,
  Home,
  UserCheck,
  Filter,
} from "lucide-react";
import { api } from "../api";
import { Capacitor } from "@capacitor/core";
import { readCompanyWifi } from "../native-wifi";
import {
  parseWindowsWifi,
  WINDOWS_WIFI_COMMAND,
  type WifiFieldsValue,
} from "../windows-wifi";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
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
  const location = useLocation();
  const switching = location.pathname === "/employee/account" &&
    ["switch-company", "company", "company-create", "company-join"].includes(new URLSearchParams(location.search).get("view") ?? "");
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
    !(me.has_work_profiles && switching) &&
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
      description={
        configuring
          ? null
          : "Thêm mạng WiFi của chi nhánh để nhân viên có thể chấm công qua WiFi."
      }
      wide={configuring}
      hideHeader={configuring}
      className={`owner-wifi-setup-gate${configuring ? "" : " owner-wifi-setup-notice"}`}
    >
      {configuring ? (
        <AttendanceWifiPage />
      ) : (
        <>
          <div className="wifi-setup-branch">
            <span className="wifi-setup-icon">
              <Wifi size={22} aria-hidden="true" />
            </span>
            <div>
              <strong>{me.branch.name}</strong>
              <p>Chưa cấu hình WiFi chấm công</p>
            </div>
          </div>
          <div className="wifi-setup-footer">
            {me.has_work_profiles && <Link to="/employee/account?view=switch-company">Đổi nơi làm việc</Link>}
            <Button onClick={() => setConfiguring(true)}>
              Cấu hình WiFi <ChevronRight size={17} aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
export function WifiSettingsLink() {
  const { me } = useWorkspace();
  if (me.role !== "owner") return null;
  return (
    <Link className="os-wifi" to="/settings/wifi">
      <Wifi size={21} aria-hidden="true" />
      WiFi chấm công
      <ChevronRight size={18} aria-hidden="true" />
    </Link>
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
          dirty={dirty}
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
  dirty,
  setDirty,
  setBusy,
}: {
  branchId: string;
  active: boolean;
  dirty: boolean;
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
  const [wifiPaste, setWifiPaste] = useState("");
  const [wifiImportError, setWifiImportError] = useState("");
  const [commandCopied, setCommandCopied] = useState(false);
  const { confirm, confirmation } = useConfirmAction();
  const [refreshing, setRefreshing] = useState<"capture" | "reload" | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const working = Boolean(refreshing) || saving;
  const native = Capacitor.isNativePlatform();
  const windowsWeb = !native && /Windows/i.test(navigator.userAgent);
  const [captured, setCaptured] = useState<WifiFieldsValue | null>(null);
  const [refreshError, setRefreshError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  function applyWindowsWifi(text: string) {
    const network = parseWindowsWifi(text);
    setCaptured(network);
    setSaved(false);
    setDirty(true);
    setWifiPaste("");
    setAutoInfo(false);
  }

  async function importWindowsWifi() {
    setWifiImportError("");
    try {
      applyWindowsWifi(
        wifiPaste.trim() ? wifiPaste : await navigator.clipboard.readText(),
      );
    } catch (error) {
      setWifiImportError(
        error instanceof DOMException || error instanceof TypeError
          ? "Không đọc được bộ nhớ tạm. Hãy dán kết quả vào ô rồi bấm Điền cấu hình."
          : error instanceof Error
            ? error.message
            : "Không đọc được thông tin WiFi.",
      );
    }
  }

  const attempted = useRef(false);
  useEffect(() => {
    if (
      !native ||
      !active ||
      !query.data ||
      attempted.current ||
      working ||
      dirty
    )
      return;
    attempted.current = true;
    if (!query.data.wifi_ssid && !query.data.wifi_bssid)
      void refreshWifi("capture");
  });

  async function refreshWifi(action: "capture" | "reload") {
    if (working) return;
    setRefreshing(action);
    setBusy(true);
    setRefreshError(null);
    try {
      if (
        action === "reload" &&
        dirty &&
        !(await confirm("Tải lại và bỏ thay đổi WiFi chưa lưu?"))
      )
        return;
      const fresh =
        action === "reload"
          ? await api<WifiSetup>(`/branches/${branchId}/attendance-setup`)
          : null;
      const network =
        action === "capture" && native && active
          ? await readCompanyWifi()
          : null;
      if (fresh) {
        client.setQueryData(["attendance-wifi", branchId], fresh);
        setReloadVersion((value) => value + 1);
      }
      setCaptured(network);
      setSaved(false);
      setDirty(Boolean(network));
    } catch (error) {
      setRefreshError(error);
    } finally {
      setRefreshing(null);
      setBusy(false);
    }
  }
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
            ? "KHub tự đọc WiFi khi cấu hình trống. Kiểm tra đúng chi nhánh và điểm phát trước khi lưu."
            : windowsWeb
              ? "Kết nối WiFi tại cơ sở, rồi dùng Windows để điền tên WiFi và BSSID vào biểu mẫu."
              : "Nhập SSID và BSSID từ trang quản trị router. Trên web, Tải lại cấu hình điền lại thông tin đã lưu của chi nhánh."}
        </p>
      </div>
      <Button
        className="wifi-capture-button"
        variant="secondary"
        disabled={working || !active}
        aria-busy={refreshing === "capture"}
        onClick={() => {
          if (!native) {
            setWifiPaste("");
            setWifiImportError("");
            setCommandCopied(false);
            setAutoInfo(true);
            return;
          }
          void refreshWifi("capture");
        }}
      >
        <Wifi size={20} />
        {refreshing === "capture"
          ? "Đang đọc WiFi…"
          : native
            ? "Lấy thông tin WiFi hiện tại"
            : windowsWeb
              ? "Lấy thông tin WiFi từ Windows"
              : "Hướng dẫn nhập WiFi thủ công"}
      </Button>
      {!!refreshError && <ErrorBox error={refreshError} />}
      {native && !!refreshError && (
        <div className="wifi-information">
          <Info size={20} />
          <p>
            Nếu ứng dụng thiếu quyền đọc WiFi, hãy mở Cài đặt WiFi trên máy
            Windows cùng điểm phát và chọn Lấy thông tin WiFi từ Windows.
          </p>
        </div>
      )}
      <WifiFields
        captured={captured}
        key={`${branchId}:${query.data.version}:${reloadVersion}`}
        setup={query.data}
        active={active}
        working={working}
        reloading={refreshing === "reload"}
        onReload={() => void refreshWifi("reload")}
        saved={saved}
        changed={() => {
          setSaved(false);
          setDirty(true);
        }}
        onSave={async (ssid, bssid) => {
          setSaving(true);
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
            setCaptured(null);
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
            setSaving(false);
            setBusy(false);
          }
        }}
      />
      <Modal
        open={autoInfo}
        title="Lấy thông tin WiFi hiện tại"
        onClose={() => setAutoInfo(false)}
      >
        {windowsWeb ? (
          <div className="wifi-windows-import">
            <ol>
              <li>
                Sao chép lệnh, dán vào PowerShell trên máy đang kết nối WiFi của
                cơ sở rồi nhấn Enter.
              </li>
              <li>
                Quay lại đây và bấm Điền cấu hình. Kiểm tra lại chi nhánh và
                mạng trước khi lưu.
              </li>
            </ol>
            <textarea
              readOnly
              rows={3}
              value={WINDOWS_WIFI_COMMAND}
              aria-label="Lệnh lấy WiFi Windows"
              onFocus={(event) => event.currentTarget.select()}
            />
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(WINDOWS_WIFI_COMMAND);
                  setCommandCopied(true);
                  setWifiImportError("");
                } catch {
                  setWifiImportError("Hãy chọn và sao chép lệnh trong ô trên.");
                }
              }}
            >
              Sao chép lệnh
            </Button>
            {commandCopied && <p role="status">Đã sao chép lệnh.</p>}
            <Field label="Dán kết quả nếu không đọc được bộ nhớ tạm">
              <textarea
                rows={2}
                maxLength={512}
                value={wifiPaste}
                onChange={(event) => setWifiPaste(event.target.value)}
              />
            </Field>
            {!!wifiImportError && (
              <ErrorBox error={new Error(wifiImportError)} />
            )}
            <Button onClick={() => void importWindowsWifi()}>
              Điền cấu hình
            </Button>
          </div>
        ) : (
          <>
            <div className="wifi-browser-notice">
              <Info size={22} />
              <p>
                Trình duyệt trên điện thoại và máy tính không cung cấp tên WiFi
                hoặc địa chỉ MAC của điểm phát. Hãy xem thông tin trong cài đặt
                mạng hoặc trang quản trị router, rồi nhập vào biểu mẫu.
              </p>
            </div>
            <p className="muted">
              Không dùng địa chỉ MAC riêng tư của điện thoại thay cho MAC điểm
              phát WiFi.
            </p>
            <Button onClick={() => setAutoInfo(false)}>Đã hiểu</Button>
          </>
        )}
      </Modal>
    </>
  );
}

function WifiFields({
  captured,
  setup,
  active,
  working,
  reloading,
  onReload,
  onSave,
  saved,
  changed,
}: {
  captured: WifiFieldsValue | null;
  setup: WifiSetup;
  active: boolean;
  working: boolean;
  reloading: boolean;
  onReload: () => void;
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
      disabled={!active || working}
      footer={
        <Button
          variant="secondary"
          disabled={working}
          aria-busy={reloading}
          onClick={onReload}
        >
          {reloading ? "Đang tải cấu hình…" : "Tải lại cấu hình"}
        </Button>
      }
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
      <fieldset className="wifi-form-fields" disabled={working}>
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
      </fieldset>
      <p id="wifi-mac-help" className="muted">
        Dùng BSSID của đúng điểm phát và băng tần, không dùng MAC của điện
        thoại.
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
