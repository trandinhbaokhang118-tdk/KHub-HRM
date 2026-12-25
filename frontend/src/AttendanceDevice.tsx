import { backgroundAvailable, stopBackground } from "./ios-presence";
import { ClockEntry } from "./ClockEntry";
import { freshLocation, type Reading } from "./attendance-location";
import { DisplaySettings } from "./ClockDisplay";
import { Capacitor } from "@capacitor/core";
import { CalendarField } from "./CalendarField";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  QrCode,
  ArrowLeft,
  UserCheck,
  Wifi,
  Hash,
  MapPin,
  ChevronDown,
  Check,
  PartyPopper,
  Share2,
  Headphones,
  Home,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "./components";
import { useWorkspace } from "./workspace";
import { date, clock, elapsedClock, toISO } from "./time";
import { readCompanyWifi, readShortcutPreview } from "./native-wifi";
import type { FaceSession } from "./AttendanceCamera";
const BranchMap = lazy(() => import("./BranchMap"));
const Camera = lazy(() => import("./AttendanceCamera"));
type Device = {
  id: string;
  label: string;
  backed_up: boolean;
  created_at: string;
};
type Session = {
  planned_end?: string | null;
  id: string;
  name: string;
  start_at: string;
  end_at: string | null;
  version: number;
  status: string;
  correction_id: string | null;
  assignment_id?: string | null;
  events: {
    kind: string;
    server_time: string;
    proof: Record<string, unknown>;
  }[];
};
type Policy = {
  monitor_presence?: boolean;
  presence_interval?: number;
  outside_minutes?: number;
  location_only?: boolean;
  active: boolean;
  latitude: number;
  longitude: number;
  radius_m: number;
  accuracy_m: number;
  early_minutes: number;
  max_hours: number;
  require_face: boolean;
  notice: string;
};
export type AttendanceDeviceStatus = {
  wifi_required?: boolean;
  on_site_available?: boolean;
  display_active?: boolean;
  wifi_configured?: boolean;
  wifi_name?: string | null;
  wifi_bssid?: string | null;
  policy: Policy | null;
  policy_version: number;
  face_provider_configured: boolean;
  devices: Device[];
  face: {
    id: string;
    version: number;
    status: string;
    expires_at: string;
  } | null;
  open_session: Session | null;
  open_shift_id?: string | null;
  shifts: { assignment_id: string; start_at: string; end_at: string }[];
};
type Options = {
  presence_code?: string;
  expires_at?: string;
  challenge_id: string;
  options: Record<string, unknown>;
  requires_face?: boolean;
};
type Face = {
  id: string;
  name: string;
  employee_id: string;
  status: string;
  version: number;
  expires_at: string;
};
const labels: Record<string, string> = {
  open: "Đang trong ca",
  pending_review: "Chờ đối chiếu công",
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
  abandoned: "Kết thúc ngoại lệ — chưa có công",
  expired: "Hết hạn",
  revoked: "Đã thu hồi",
};
function binary(value: string): ArrayBuffer {
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer;
}
function encoded(value: ArrayBuffer) {
  let str = "";
  for (const byte of new Uint8Array(value)) str += String.fromCharCode(byte);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function serialize(value: Credential | null) {
  if (!value) throw new Error("Bạn đã hủy xác minh passkey.");
  const credential = value as PublicKeyCredential,
    response = credential.response;
  const result: Record<string, unknown> = {
    id: credential.id,
    rawId: encoded(credential.rawId),
    type: credential.type,
    response: { clientDataJSON: encoded(response.clientDataJSON) },
  };
  if ("attestationObject" in response) {
    const r = response as AuthenticatorAttestationResponse;
    result.response = {
      ...(result.response as object),
      attestationObject: encoded(r.attestationObject),
      transports: r.getTransports?.() || [],
    };
  } else {
    const r = response as AuthenticatorAssertionResponse;
    result.response = {
      ...(result.response as object),
      authenticatorData: encoded(r.authenticatorData),
      signature: encoded(r.signature),
      userHandle: r.userHandle ? encoded(r.userHandle) : null,
    };
  }
  return result;
}
async function passkey(data: Options, register = false) {
  const raw = data.options,
    options = { ...raw, challenge: binary(String(raw.challenge)) };
  if (register) {
    const user = raw.user as Record<string, unknown>;
    return serialize(
      await navigator.credentials.create({
        publicKey: {
          ...options,
          user: { ...user, id: binary(String(user.id)) },
          excludeCredentials: (
            (raw.excludeCredentials || []) as { id: string }[]
          ).map((c) => ({ ...c, id: binary(c.id) })),
        } as unknown as PublicKeyCredentialCreationOptions,
      }),
    );
  }
  return serialize(
    await navigator.credentials.get({
      publicKey: {
        ...options,
        allowCredentials: (
          (raw.allowCredentials || []) as { id: string }[]
        ).map((c) => ({ ...c, id: binary(c.id) })),
      } as unknown as PublicKeyCredentialRequestOptions,
    }),
  );
}
function location(timeout = 15000): Promise<Reading> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Trình duyệt chưa hỗ trợ vị trí."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          accuracy: p.coords.accuracy,
          timestamp: new Date(p.timestamp).toISOString(),
        }),
      (error) =>
        reject(
          new Error(
            error.code === 1
              ? "Trình duyệt đang chặn vị trí. Cho phép KHub truy cập vị trí rồi thử lại."
              : "Chưa lấy được vị trí mới. Bật vị trí chính xác hoặc thử trên điện thoại.",
          ),
        ),
      { enableHighAccuracy: true, maximumAge: 0, timeout },
    );
  });
}

export function AttendanceDeviceSetup() {
  return <AttendanceCapture setup />;
}
export function AttendanceSessionHistory() {
  const [page, setPage] = useState(1);
  const sessions = useQuery({
    queryKey: ["attendance-device-sessions", page],
    queryFn: () =>
      api<{ items: Session[]; total: number }>(
        `/attendance-device/sessions?page=${page}`,
      ),
  });
  return (
    <section className="panel padded khub-session-history">
      <h3>Lịch sử phiên thiết bị</h3>
      {sessions.isLoading ? (
        <Loading />
      ) : sessions.error ? (
        <ErrorBox error={sessions.error} retry={() => sessions.refetch()} />
      ) : !sessions.data?.items.length ? (
        <Empty
          title="Chưa có phiên thiết bị"
          description="Phiên được ghi bằng giờ server sẽ xuất hiện tại đây."
        />
      ) : (
        sessions.data.items.map((item) => (
          <details className="panel padded" key={item.id}>
            <summary>
              {item.name} · {date(item.start_at)} {clock(item.start_at)} →{" "}
              {item.end_at
                ? `${date(item.end_at)} ${clock(item.end_at)}`
                : "Đang mở"}{" "}
              · {labels[item.status]}
            </summary>
            {item.events.map((e, i) => (
              <p key={i}>
                {e.kind === "in"
                  ? "Vào"
                  : e.kind === "out"
                    ? "Ra"
                    : "Kết thúc ngoại lệ"}{" "}
                · {date(e.server_time)} {clock(e.server_time)} ·{" "}
                {e.proof.presence === "location_only"
                  ? "Vị trí trong phạm vi cơ sở"
                  : e.proof.face === "provider_matched"
                    ? "Camera đã khớp mẫu"
                    : e.kind === "abandon"
                      ? "Chưa có checkout xác minh"
                      : e.proof.presence === "branch_display"
                        ? "Mã tại quầy / GPS"
                        : "Passkey / GPS"}
              </p>
            ))}
            {item.correction_id && (
              <p>
                Mở yêu cầu công để xem tiến trình duyệt. Phiên này không tự tạo
                công trả lương.
              </p>
            )}
          </details>
        ))
      )}
      <div className="row-actions">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Phiên trước
        </Button>
        <span>Trang {page}</span>
        <Button
          variant="secondary"
          disabled={page * 30 >= (sessions.data?.total || 0)}
          onClick={() => setPage(page + 1)}
        >
          Phiên sau
        </Button>
        <Button
          variant="secondary"
          disabled={sessions.isFetching}
          onClick={() => void sessions.refetch()}
        >
          Tải lại chấm công thiết bị
        </Button>
      </div>
    </section>
  );
}
export function AttendanceCapture({
  setup = false,
  directQR = false,
  homeSheetOpen,
  onHomeSheetClose,
}: {
  setup?: boolean;
  directQR?: boolean;
  homeSheetOpen?: boolean;
  onHomeSheetClose?: () => void;
}) {
  const [pending, setPending] = useState<Options | null>(null);
  const nativeWifi = Capacitor.isNativePlatform();
  const { me } = useWorkspace(),
    client = useQueryClient();
  const status = useQuery({
    queryKey: ["attendance-device-status", me.branch.id],
    queryFn: () => api<AttendanceDeviceStatus>("/attendance-device/status"),
    enabled: !!me.employee_id,
  });
  const gpsOnly = !!status.data?.policy?.location_only;
  const route = useLocation();
  const qrLink =
    route.pathname === "/employee" && route.hash.includes("clock=");
  const [selectedMethod, setMethod] = useState<"qr" | "legacy" | null>(
    directQR || qrLink ? "qr" : null,
  );
  useEffect(() => {
    if (homeSheetOpen && (directQR || qrLink)) setMethod("qr");
  }, [homeSheetOpen, directQR, qrLink]);
  const method = gpsOnly ? "location" : selectedMethod;
  const [selectedShift, setChosenShift] = useState("");
  const shifts = status.data?.shifts ?? [];
  const chosenShift =
    shifts.length === 1
      ? shifts[0].assignment_id
      : shifts.some((shift) => shift.assignment_id === selectedShift)
        ? selectedShift
        : "";
  const [shiftPickerOpen, setShiftPickerOpen] = useState(false);
  const [wifiPreview, setWifiPreview] = useState<{
    ssid: string;
    bssid: string;
  } | null>(null);
  const iosWifi = Capacitor.getPlatform() === "ios" && method === "legacy";
  const [shortcutPreview, setShortcutPreview] = useState<{
    ssid: string;
    bssid: string;
    expires: number;
  } | null>(null);
  const shownWifi = iosWifi ? shortcutPreview : wifiPreview;
  const [readingShortcut, setReadingShortcut] = useState(false);
  const [previewAttempt, retryPreview] = useState(0);
  const [gpsPreview, setGpsPreview] = useState<Awaited<
    ReturnType<typeof location>
  > | null>(null);
  const [wifiUnavailable, setWifiUnavailable] = useState("");
  const [gpsUnavailable, setGpsUnavailable] = useState(false);
  useEffect(() => {
    setShortcutPreview(null);
    setReadingShortcut(false);
    setWifiUnavailable("");
    if (!method || homeSheetOpen === false || (!homeSheetOpen && !iosWifi))
      return;
    let live = true;
    let expiry: number | undefined;
    async function preview() {
      try {
        if (iosWifi) {
          setReadingShortcut(true);
          const network = await readShortcutPreview();
          if (!live) return;
          setShortcutPreview({ ...network, expires: Date.now() + 60000 });
          expiry = window.setTimeout(() => {
            setShortcutPreview(null);
            setWifiUnavailable("Thông tin Wi-Fi đã hết hạn. Hãy kiểm tra lại.");
          }, 60000);
        } else {
          const wifi =
            nativeWifi && method === "legacy" ? await readCompanyWifi() : null;
          if (live) setWifiPreview(wifi);
        }
      } catch (error) {
        if (!live) return;
        setWifiPreview(null);
        setWifiUnavailable(
          error instanceof Error && error.message
            ? error.message
            : "Chưa đọc được Wi-Fi.",
        );
      } finally {
        if (live) setReadingShortcut(false);
      }
      if (!live || !homeSheetOpen) return;
      try {
        const gps = await location();
        if (live) setGpsPreview(gps);
      } catch {
        if (live) setGpsUnavailable(true);
      }
    }
    // Cancel duplicate effect mounts before opening the external Shortcuts app.
    const timer = window.setTimeout(() => void preview(), 0);
    return () => {
      live = false;
      window.clearTimeout(timer);
      window.clearTimeout(expiry);
    };
  }, [
    homeSheetOpen,
    previewAttempt,
    nativeWifi,
    method,
    iosWifi,
    status.data?.policy_version,
  ]);
  function shortcutProof() {
    if (!shortcutPreview || Date.now() >= shortcutPreview.expires)
      throw new Error("Hãy kiểm tra lại Wi-Fi trước khi chấm công.");
    return {
      ssid: shortcutPreview.ssid,
      bssid: shortcutPreview.bssid,
      platform: "ios_shortcut" as const,
    };
  }
  const [receiptShare, setReceiptShare] = useState("");
  const [receipt, setReceipt] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [message, setMessage] = useState(""),
    [consentedVersion, setConsentedVersion] = useState<number | null>(null),
    [breakStart, setBreakStart] = useState(""),
    [breakEnd, setBreakEnd] = useState(""),
    [action, setAction] = useState<{
      type: "register" | "revoke" | "enroll" | "face_revoke" | "abandon";
      device?: Device;
    } | null>(null),
    [camera, setCamera] = useState<{
      session: FaceSession;
      challenge_id: string;
      credential?: Record<string, unknown>;
      enroll?: boolean;
      consent?: string;
    } | null>(null);
  const [displayCode, setDisplayCode] = useState("");
  const [locating, setLocating] = useState("");
  const acquisition = useRef<AbortController | null>(null);
  useEffect(() => () => acquisition.current?.abort(), [me.branch.id, homeSheetOpen]);
  const displayMode = method === "qr";
  const rangeNote = (
    <p>
      Chấm công bằng vị trí trong bán kính{" "}
      <strong>{status.data?.policy?.radius_m} m</strong> quanh điểm chấm công
      của cơ sở.
    </p>
  );
  const choose = (
    <div className="ce-choices">
      <h3>Chọn cách chấm công</h3>
      <button
        type="button"
        disabled={!status.data?.display_active}
        onClick={() => setMethod("qr")}
      >
        <span>
          <QrCode />
        </span>
        <div>
          <b>Chấm công QR</b>
          <small>
            {status.data?.display_active
              ? "Quét QR hoặc nhập mã 4 số tại quầy"
              : "Cơ sở chưa kích hoạt máy tại quầy"}
          </small>
        </div>
        <ChevronDown />
      </button>
      <button type="button" onClick={() => setMethod("legacy")}>
        <span>{nativeWifi ? <Wifi /> : <UserCheck />}</span>
        <div>
          <b>{nativeWifi ? "Chấm công Wi-Fi" : "Chủ cơ sở xác nhận"}</b>
          <small>
            {nativeWifi
              ? "Kết nối Wi-Fi của cơ sở"
              : "Tạo mã 8 số để đối chiếu trực tiếp"}
          </small>
        </div>
        <ChevronDown />
      </button>
    </div>
  );
  const back = gpsOnly ? null : (
    <button
      type="button"
      className="ce-back"
      disabled={busy}
      onClick={() => {
        setMethod(null);
        setDisplayCode("");
        setError(null);
        setWifiUnavailable("");
        setGpsUnavailable(false);
        setWifiPreview(null);
        setGpsPreview(null);
        setShiftPickerOpen(false);
      }}
    >
      <ArrowLeft size={16} />
      Đổi phương thức
    </button>
  );

  const onSite =
    gpsOnly || displayMode || (!nativeWifi && !!status.data?.on_site_available);
  const expectedWifi = status.data?.wifi_name;
  const wrongWifi = !!(
    !onSite &&
    expectedWifi &&
    shownWifi &&
    shownWifi.ssid !== expectedWifi
  );
  const resetPreview = () => {
    setShiftPickerOpen(false);
    setDisplayCode("");
    setWifiPreview(null);
    setGpsPreview(null);
    setWifiUnavailable("");
    setGpsUnavailable(false);
    setError(null);
  };
  const consent = consentedVersion === status.data?.policy_version;
  const askPresence =
    !!status.data?.policy?.monitor_presence && !status.data.open_session;
  const presenceConsent = askPresence ? (
    <label className="hrm-sheet-consent">
      <input
        type="checkbox"
        checked={consent}
        onChange={(e) =>
          setConsentedVersion(
            e.target.checked ? status.data!.policy_version : null,
          )
        }
      />
      <span>
        Tôi đồng ý kiểm tra vị trí trong ca, tối đa{" "}
        {status.data?.policy?.presence_interval} phút giữa các lần kiểm tra. Khi
        ra ngoài, kiểm tra mỗi phút và báo chủ sau{" "}
        {status.data?.policy?.outside_minutes} phút.{" "}
        {backgroundAvailable()
          ? "Sau khi vào ca, bạn có thể bật định vị khi khóa màn hình. iPhone sẽ tiếp tục dùng GPS trong ca cho tới khi bạn tắt hoặc hết ca."
          : "Giữ KHub mở trên màn hình để duy trì xác minh."}
      </span>
    </label>
  ) : null;
  const supported =
    window.isSecureContext &&
    (gpsOnly ? !!navigator.geolocation : !!window.PublicKeyCredential);
  const checkingOut = !!status.data?.open_session;
  const qrBlock =
    !status.data?.policy?.active || !status.data.display_active
      ? "Cơ sở chưa bật mã tại quầy."
      : !window.isSecureContext || !navigator.geolocation
        ? "Cần bật vị trí và dùng HTTPS để chấm công."
        : !checkingOut && !chosenShift
          ? shifts.length
            ? "Chọn ca làm việc trước khi chấm công."
            : "Chưa có ca làm việc phù hợp."
          : (status.data.policy.require_face || askPresence) && !consent
            ? "Vui lòng đồng ý xác minh theo chính sách cơ sở."
            : "";
  const codeInput = (
    <ClockEntry
      branch={me.branch.id}
      branchName={me.branch.name}
      locating={locating}
      error={error instanceof Error ? error.message : error ? "Chưa thể chấm công. Hãy thử lại." : ""}
      code={displayCode}
      change={setDisplayCode}
      busy={busy || !!camera}
      blocked={qrBlock}
      checkingOut={checkingOut}
      submit={() =>
        void start(
          checkingOut ? "out" : "in",
          checkingOut ? undefined : chosenShift,
        )
      }
    />
  );
  async function refresh() {
    await client.invalidateQueries();
  }
  async function complete(cid: string, credential?: Record<string, unknown>) {
    let gps: Reading;
    if (displayMode && status.data?.policy) {
      const controller = new AbortController();
      acquisition.current = controller;
      try {
        gps = await freshLocation(
          location,
          status.data.policy.accuracy_m,
          setLocating,
          controller.signal,
        );
        setGpsPreview(gps);
        setGpsUnavailable(false);
      } finally {
        acquisition.current = null;
        setLocating("");
      }
    } else gps = await location();
    const wifi =
      !onSite && status.data?.wifi_required
        ? iosWifi
          ? shortcutProof()
          : await readCompanyWifi()
        : undefined;
    const saved = await api<Session>("/attendance-device/proof", "POST", {
      challenge_id: cid,
      credential,
      location: gps,
      wifi,
      break_start:
        status.data?.open_session && breakStart ? toISO(breakStart) : null,
      break_end: status.data?.open_session && breakEnd ? toISO(breakEnd) : null,
    });
    await finish(saved);
  }
  async function finish(saved: Session) {
    client.setQueryData<AttendanceDeviceStatus>(
      ["attendance-device-status", me.branch.id],
      (previous) =>
        previous && {
          ...previous,
          open_session: saved.end_at ? null : saved,
          open_shift_id: null,
        },
    );
    if (saved.end_at) stopBackground();
    setMessage(
      saved.end_at
        ? `Check-out thành công. Thời gian từ lúc vào đến lúc ra: ${elapsedClock(saved.start_at, saved.end_at)}. Giờ công đang chờ đối chiếu.`
        : "Check-in thành công.",
    );
    setCamera(null);
    setBreakStart("");
    setBreakEnd("");
    setConsentedVersion(null);
    setReceipt(saved);
    setMethod(null);
    resetPreview();
    onHomeSheetClose?.();
    await refresh();
  }
  async function start(action: "in" | "out", assignment_id?: string) {
    if (!method) return;
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      if (gpsOnly) {
        const saved = await api<Session>(
          "/attendance-device/location",
          "POST",
          {
            action,
            version: status.data!.policy_version,
            acknowledge_presence: askPresence && consent,
            assignment_id: action === "in" ? assignment_id : undefined,
            session_id:
              action === "out" ? status.data?.open_session?.id : undefined,
            location: await location(),
            break_start:
              action === "out" && breakStart ? toISO(breakStart) : null,
            break_end: action === "out" && breakEnd ? toISO(breakEnd) : null,
          },
        );
        await finish(saved);
        return;
      }
      if (
        !onSite &&
        status.data?.wifi_required &&
        status.data.wifi_configured === false
      )
        throw new Error(
          "Chi nhánh chưa cấu hình đủ WiFi chấm công. Liên hệ chủ cơ sở.",
        );
      if (displayMode && displayCode.length !== 4)
        throw new Error("Nhập đủ 4 số hoặc quét QR tại quầy.");
      if (!onSite && status.data?.wifi_required) {
        if (iosWifi) shortcutProof();
        else await readCompanyWifi();
      }
      const data = await api<Options>("/attendance-device/challenge", "POST", {
        action,
        on_site: onSite && !displayMode,
        display_code: displayMode ? displayCode : undefined,
        assignment_id,
        session_id:
          action === "out" ? status.data?.open_session?.id : undefined,
        consent: consent
          ? `attendance-policy-v${status.data?.policy_version}`
          : "",
      });
      if (displayMode) setDisplayCode("");
      if (onSite && !displayMode) {
        if (!data.presence_code) throw new Error("Chưa tạo được mã đối chiếu.");
        setPending(data);
      } else await verify(data);
    } catch (e) {
      if (displayMode) setDisplayCode("");
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function verify(data: Options) {
    setBusy(true);
    setError(null);
    try {
      const credential = displayMode ? undefined : await passkey(data);
      if (data.requires_face) {
        const session = await api<FaceSession>(
          `/attendance-device/face/start/${data.challenge_id}`,
          "POST",
        );
        setCamera({ session, challenge_id: data.challenge_id, credential });
      } else await complete(data.challenge_id, credential);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={setup ? "khub-setup-host" : "hrm-home-capture-host"}>
      <Modal
        open={!!homeSheetOpen && !pending && !action && !camera}
        className="hrm-clock-modal"
        focusContainerOnOpen
        title={
          status.data?.open_session
            ? "Check-out ca làm việc"
            : "Check-in ca làm việc"
        }
        onClose={() => {
          if (!busy) {
            setMethod(null);
            setConsentedVersion(null);
            setBreakStart("");
            setBreakEnd("");
            resetPreview();
            onHomeSheetClose?.();
          }
        }}
      >
        <div className="hrm-clock-sheet">
          {status.isLoading ? (
            <Loading />
          ) : status.error ? (
            <div className="hrm-sheet-notice" role="status">
              <p>Chưa tải được thông tin ca làm. Bạn thử lại nhé.</p>
              <button type="button" onClick={() => void status.refetch()}>
                Tải lại
              </button>
            </div>
          ) : !method ? (
            choose
          ) : (
            <>
              {back}
              {checkingOut && (
                <details className="hrm-sheet-notice">
                  <summary>Giờ nghỉ và kết thúc ngoại lệ</summary>
                  <p className="muted">
                    Nếu có nghỉ không hưởng lương, khai đủ hai mốc. Mốc nghỉ do
                    bạn khai cần được quản lý đối chiếu.
                  </p>
                  <Field label="Bắt đầu nghỉ không hưởng lương">
                    <CalendarField
                      type="datetime-local"
                      value={breakStart}
                      onChange={(e) => setBreakStart(e.target.value)}
                    />
                  </Field>
                  <Field label="Kết thúc nghỉ không hưởng lương">
                    <CalendarField
                      type="datetime-local"
                      value={breakEnd}
                      onChange={(e) => setBreakEnd(e.target.value)}
                    />
                  </Field>

                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setAction({ type: "abandon" })}
                  >
                    Kết thúc ngoại lệ phiên mở
                  </Button>
                </details>
              )}
              {status.data?.open_session?.planned_end && (
                <p role="status">Giờ tan ca đã chỉnh · {clock(status.data.open_session.planned_end)} ngày {date(status.data.open_session.planned_end)}. Bạn vẫn cần chấm công ra.</p>
              )}
              {!checkingOut && !shifts.length && (
                <p role="status">
                  Chưa có ca phù hợp.{" "}
                  <Link to="/attendance?tab=requests">
                    Gửi yêu cầu bổ sung công
                  </Link>
                </p>
              )}
              {!checkingOut && <div className="hrm-shift-picker">
                <div className="hrm-shift-picker-frame">
                  <button
                    type="button"
                    className="hrm-shift-picker-trigger"
                    aria-labelledby="home-shift-value"
                    aria-expanded={shiftPickerOpen}
                    aria-controls="home-shift-options"
                    disabled={busy}
                    onClick={() => setShiftPickerOpen((open) => !open)}
                  >
                    <span id="home-shift-value">
                      {(() => {
                            const shift = status.data?.shifts.find(
                              (item) => item.assignment_id === chosenShift,
                            );
                            return shift
                              ? `${date(shift.start_at)} · ${clock(shift.start_at)} — ${clock(shift.end_at)}`
                              : "Chọn ca làm việc";
                          })()}
                    </span>
                    <ChevronDown
                      size={20}
                      aria-hidden="true"
                      className={shiftPickerOpen ? "is-open" : ""}
                    />
                  </button>
                  <div
                    id="home-shift-options"
                    hidden={!shiftPickerOpen}
                    className="hrm-shift-picker-options"
                    aria-label="Các ca làm việc"
                  >
                    {status.data?.shifts.map((shift) => (
                      <button
                        type="button"
                        key={shift.assignment_id}
                        aria-pressed={chosenShift === shift.assignment_id}
                        onClick={(event) => {
                          setChosenShift(shift.assignment_id);
                          setShiftPickerOpen(false);
                          event.currentTarget
                            .closest(".hrm-shift-picker")
                            ?.querySelector<HTMLButtonElement>(
                              ".hrm-shift-picker-trigger",
                            )
                            ?.focus();
                        }}
                      >
                        <span>
                          {date(shift.start_at)} · {clock(shift.start_at)} —{" "}
                          {clock(shift.end_at)}
                        </span>
                        {chosenShift === shift.assignment_id && (
                          <Check size={18} aria-hidden="true" />
                        )}
                      </button>
                    ))}
                    {!status.data?.shifts.length && (
                      <p>Chưa có ca làm việc phù hợp.</p>
                    )}
                  </div>
                </div>
              </div>}
              <div className="hrm-wifi-preview">
                {gpsOnly
                  ? rangeNote
                  : displayMode
                    ? codeInput
                    : onSite && (
                        <p>
                          Đưa mã cho chủ cơ sở đối chiếu trực tiếp, sau đó xác
                          minh passkey và vị trí.
                        </p>
                      )}
                <dl>
                  {!onSite && (
                    <>
                      <div>
                        <dt><Wifi size={16} aria-hidden="true" />Wi-Fi cơ sở</dt>
                        <dd>{expectedWifi || "Chưa cấu hình"}</dd>
                      </div>
                      <div>
                        <dt><Hash size={16} aria-hidden="true" />BSSID cơ sở</dt>
                        <dd>{status.data?.wifi_bssid || "Chưa cấu hình"}</dd>
                      </div>
                      <div>
                        <dt>
                          <Wifi size={16} aria-hidden="true" />
                          Wi-Fi thiết bị
                        </dt>
                        <dd>
                          {shownWifi?.ssid ||
                            (wifiUnavailable
                              ? "Chưa đọc được Wi-Fi"
                              : "Đang kiểm tra…")}
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <Hash size={16} aria-hidden="true" />
                          BSSID thiết bị
                        </dt>
                        <dd>
                          {shownWifi?.bssid ||
                            (wifiUnavailable
                              ? "Chưa xác định"
                              : "Đang kiểm tra…")}
                        </dd>
                      </div>
                    </>
                  )}
                  <div>
                    <dt>
                      <MapPin size={16} aria-hidden="true" />
                      Vị trí thiết bị
                    </dt>
                    <dd>
                      {gpsPreview ? (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${gpsPreview.latitude},${gpsPreview.longitude}`)}`}
                        >
                          {gpsPreview.latitude.toFixed(6)}, {gpsPreview.longitude.toFixed(6)} · ±{Math.ceil(gpsPreview.accuracy)} m · Xem trên Google Maps
                        </a>
                      ) : gpsUnavailable ? (
                        "Chưa lấy được vị trí"
                      ) : (
                        "Đang lấy vị trí…"
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              {!gpsOnly &&
                ((!displayMode && !status.data?.devices.length) ||
                  (status.data?.policy?.require_face && !status.data.face)) && (
                  <Link
                    className="hrm-sheet-notice"
                    to="/employee/account?view=verification"
                  >
                    {!displayMode && !status.data?.devices.length
                      ? "Đăng ký passkey"
                      : "Thiết lập xác minh khuôn mặt"}{" "}
                    trong Xác minh chấm công →
                  </Link>
                )}
              {iosWifi && (
                <div className="hrm-sheet-notice khub-shortcut">
                  <p role="status">
                    {readingShortcut
                      ? "Đang lấy tên mạng và BSSID từ KHub WiFi…"
                      : !status.data?.devices.length
                        ? "Đăng ký passkey chấm công trước khi vào hoặc ra ca."
                        : shortcutPreview
                          ? "KHub sẽ đối chiếu tên mạng, BSSID và vị trí khi bạn xác nhận."
                          : "Cần phím tắt KHub WiFi trên iPhone."}
                  </p>
                  {shortcutPreview && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        resetPreview();
                        retryPreview((n) => n + 1);
                      }}
                    >
                      Đọc lại Wi-Fi
                    </button>
                  )}
                </div>
              )}
              {((!onSite && wifiUnavailable) ||
                gpsUnavailable ||
                wrongWifi ||
                (!onSite && status.data?.wifi_configured === false)) && (
                <div className="hrm-sheet-notice" role="status">
                  {!onSite && status.data?.wifi_configured === false ? (
                    <p>
                      Cơ sở chưa thiết lập Wi-Fi chấm công. Bạn có thể nhờ quản
                      lý kiểm tra.
                    </p>
                  ) : wrongWifi ? (
                    <p>
                      Bạn đang dùng mạng khác. Hãy kết nối Wi-Fi {expectedWifi}{" "}
                      rồi kiểm tra lại.
                    </p>
                  ) : !onSite && wifiUnavailable ? (
                    <p>
                      {Capacitor.getPlatform() === "ios"
                        ? wifiUnavailable
                        : "Hãy mở app KHub trên điện thoại, kết nối Wi-Fi cơ sở và cấp quyền vị trí chính xác."}
                    </p>
                  ) : null}
                  {gpsUnavailable && (
                    <p>Bạn có thể bật quyền vị trí chính xác rồi thử lại.</p>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      resetPreview();
                      retryPreview((attempt) => attempt + 1);
                    }}
                  >
                    Kiểm tra lại
                  </button>
                </div>
              )}
              {gpsOnly ? (
                <>
                  <p>{status.data?.policy?.notice}</p>
                  {presenceConsent}
                </>
              ) : (
                status.data?.policy?.require_face && (
                  <label className="hrm-sheet-consent">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) =>
                        setConsentedVersion(
                          e.target.checked ? status.data!.policy_version : null,
                        )
                      }
                    />
                    <span>
                      Tôi đồng ý xác minh khuôn mặt cho lần chấm công này.{" "}
                      {status.data.policy.notice}
                    </span>
                  </label>
                )
              )}
              {!displayMode && !!error && (
                <p className="hrm-sheet-notice" role="status">
                  {error instanceof Error
                    ? error.message
                    : "Chưa thể chấm công. Bạn thử lại nhé."}
                </p>
              )}
              {!displayMode && (
                <div className="hrm-sheet-submit">
                  <Button
                    disabled={
                      busy ||
                      !supported ||
                      (iosWifi && !shortcutPreview) ||
                      wrongWifi ||
                      (!onSite && status.data?.wifi_configured === false) ||
                      !status.data?.policy?.active ||
                      (askPresence && !consent) ||
                      (!gpsOnly && !status.data?.devices.length) ||
                      (!status.data?.open_session && !chosenShift) ||
                      (!!status.data?.policy?.require_face && !consent)
                    }
                    onClick={() =>
                      start(
                        status.data?.open_session ? "out" : "in",
                        status.data?.open_session ? undefined : chosenShift,
                      )
                    }
                  >
                    {busy
                      ? "Đang xác minh…"
                      : gpsOnly
                        ? status.data?.open_session
                          ? "Ra ca"
                          : "Vào ca"
                        : onSite
                          ? "Tạo mã đối chiếu"
                          : iosWifi
                            ? checkingOut
                              ? "Ra ca"
                              : "Vào ca"
                            : "Đồng ý"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Modal>
      {pending && (
        <PresenceDialog
          data={pending}
          close={() => setPending(null)}
          proceed={() => {
            setPending(null);
            void verify(pending);
          }}
        />
      )}
      {setup && (
        <section className="dp-checks khub-device-setup">
          {message && <p role="status">{message}</p>}
          {!!error && <ErrorBox error={error} />}
          {!me.employee_id ? (
            <p>Tài khoản chưa gắn hồ sơ nhân viên.</p>
          ) : status.isLoading ? (
            <Loading />
          ) : status.error ? (
            <ErrorBox error={status.error} retry={() => status.refetch()} />
          ) : (
            status.data &&
            !gpsOnly && (
              <>
                <h3>Passkey của tôi</h3>
                {status.data.devices.map((device) => (
                  <div className="panel padded" key={device.id}>
                    <p>
                      {device.label} ·{" "}
                      {device.backed_up
                        ? "Có thể đồng bộ qua tài khoản thiết bị"
                        : "Không báo sao lưu"}{" "}
                      · {date(device.created_at)}
                    </p>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => setAction({ type: "revoke", device })}
                    >
                      Thu hồi {device.label}
                    </Button>
                  </div>
                ))}
                <Button
                  variant="secondary"
                  disabled={!supported || busy}
                  onClick={() => setAction({ type: "register" })}
                >
                  Đăng ký passkey chấm công
                </Button>

                {!supported && (
                  <p>Thiết bị cần hỗ trợ passkey và kết nối HTTPS.</p>
                )}
                {status.data.policy?.require_face && (
                  <>
                    <label>
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) =>
                          setConsentedVersion(
                            e.target.checked
                              ? status.data!.policy_version
                              : null,
                          )
                        }
                      />{" "}
                      Tôi đồng ý xử lý khuôn mặt để đăng ký mẫu.
                    </label>
                    <h3>Hồ sơ camera của tôi</h3>
                    {status.data.face ? (
                      <>
                        <p>
                          {labels[status.data.face.status]} · Hạn{" "}
                          {date(status.data.face.expires_at)}
                        </p>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() => setAction({ type: "face_revoke" })}
                        >
                          Thu hồi và xóa mẫu khuôn mặt
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="secondary"
                        disabled={
                          busy ||
                          !status.data.face_provider_configured ||
                          !consent
                        }
                        onClick={() => setAction({ type: "enroll" })}
                      >
                        Đăng ký mẫu qua camera liveness
                      </Button>
                    )}
                  </>
                )}
              </>
            )
          )}
        </section>
      )}
      <Modal
        open={!!receipt}
        title={receipt?.end_at ? "Kết quả chấm công" : "Check-in thành công"}
        description={null}
        onClose={() => setReceipt(null)}
      >
        {receipt && (
          <div
            className={`hrm-session-detail ${receipt.end_at ? "hrm-checkout-result" : ""}`}
          >
            {receipt.end_at && (
              <nav
                className="checkout-toolbar"
                aria-label="Tác vụ kết quả chấm công"
              >
                <button
                  type="button"
                  aria-label="Chia sẻ kết quả chấm công"
                  onClick={async () => {
                    const text = `KHub · ${me.name} · ${date(receipt.start_at)} · ${clock(receipt.start_at)}–${receipt.end_at ? clock(receipt.end_at) : ""} · ${labels[receipt.status] || receipt.status}`;
                    try {
                      if (navigator.share)
                        await navigator.share({
                          title: "Kết quả chấm công",
                          text,
                        });
                      else {
                        await navigator.clipboard.writeText(text);
                        setReceiptShare("Đã sao chép kết quả.");
                      }
                    } catch (cause) {
                      if (
                        !(
                          cause instanceof DOMException &&
                          cause.name === "AbortError"
                        )
                      )
                        setReceiptShare("Chưa chia sẻ được. Vui lòng thử lại.");
                    }
                  }}
                >
                  <Share2 size={21} />
                </button>
                <Link to="/employee/messages?feedback=idea" aria-label="Hỗ trợ">
                  <Headphones size={21} />
                </Link>
                <Link to="/app" aria-label="Về trang chủ">
                  <Home size={21} />
                </Link>
              </nav>
            )}
            {receiptShare && <p role="status">{receiptShare}</p>}
            {receipt.end_at && (
              <section className="hrm-result-congratulations">
                <h2>
                  <span className="checkout-celebration">
                    <PartyPopper size={29} />
                  </span>
                  Chúc mừng bạn đã hoàn thành ca làm việc
                </h2>
                <div>
                  <strong className="checkout-person">
                    <span className="checkout-avatar">
                      {me.name.slice(0, 1)}
                    </span>
                    {me.name}
                  </strong>
                  <span>
                    Thời gian vào – ra
                    <strong>
                      {elapsedClock(receipt.start_at, receipt.end_at)}
                    </strong>
                  </span>
                </div>
              </section>
            )}
            <div
              className={`hrm-session-result ${receipt.end_at ? "checkout-hide" : ""}`}
            >
              <h2>{me.name}</h2>
              <p>{me.branch.name}</p>
              <strong>{labels[receipt.status] || receipt.status}</strong>
            </div>
            <dl className="checkout-times">
              <div>
                <dt>Check-in</dt>
                <dd>
                  {clock(receipt.start_at, true)}
                  <small className="checkout-distance">
                    {receipt.events.find((e) => e.kind === "in")?.proof
                      .distance_bucket_m !== undefined
                      ? `Trong khoảng ${String(receipt.events.find((e) => e.kind === "in")?.proof.distance_bucket_m)} m`
                      : "Chưa có khoảng cách"}
                  </small>
                </dd>
              </div>
              <div>
                <dt>Check-out</dt>
                <dd>
                  {receipt.end_at ? clock(receipt.end_at, true) : "Đang mở"}
                  <small className="checkout-distance">
                    {receipt.events.find((e) => e.kind === "out")?.proof
                      .distance_bucket_m !== undefined
                      ? `Trong khoảng ${String(receipt.events.find((e) => e.kind === "out")?.proof.distance_bucket_m)} m`
                      : "Chưa có khoảng cách"}
                  </small>
                </dd>
              </div>
            </dl>
            <dl>
              <div>
                <dt>Ngày</dt>
                <dd>
                  {date(receipt.start_at, {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </dd>
              </div>
              <div>
                <dt>Ca làm việc</dt>
                <dd>
                  {receipt.assignment_id ? "Ca được phân công" : "Ca phát sinh"}
                </dd>
              </div>
              <div>
                <dt>Trạng thái</dt>
                <dd>{labels[receipt.status] || receipt.status}</dd>
              </div>
              <div>
                <dt>Ghi chú / giải trình</dt>
                <dd>
                  <Link
                    to="/attendance?tab=requests"
                    onClick={() => setReceipt(null)}
                  >
                    Thêm ghi chú
                  </Link>
                </dd>
              </div>
            </dl>
            <p>
              Giờ ghi nhận theo server. Công chỉ được tính sau khi quản lý kiểm
              tra và duyệt.
            </p>
            <Link to="/employee/history" onClick={() => setReceipt(null)}>
              Xem nhật ký và chi tiết ca
            </Link>
            <Button onClick={() => setReceipt(null)}>Hoàn tất</Button>
            {receipt.end_at && (
              <footer className="checkout-brand">
                Powered by <strong>KHub HRM</strong>
              </footer>
            )}
          </div>
        )}
      </Modal>
      <Modal
        open={!!action}
        onClose={() => {
          if (!busy) setAction(null);
        }}
        title={
          action?.type === "register"
            ? "Đăng ký passkey"
            : action?.type === "abandon"
              ? "Kết thúc phiên ngoại lệ"
              : "Xác nhận bảo mật chấm công"
        }
      >
        {action && (
          <Form
            label="Xác nhận thao tác thiết bị"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                if (action.type === "register") {
                  const options = await api<Options>(
                    "/attendance-device/devices/options",
                    "POST",
                    { password: String(data.get("password")) },
                  );
                  const credential = await passkey(options, true);
                  await api("/attendance-device/devices", "POST", {
                    challenge_id: options.challenge_id,
                    credential,
                    label: String(data.get("label")),
                  });
                } else if (action.type === "revoke")
                  await api(
                    `/attendance-device/devices/${action.device!.id}/revoke`,
                    "POST",
                    { password: String(data.get("password")) },
                  );
                else if (action.type === "face_revoke")
                  await api(
                    `/attendance-device/faces/${status.data!.face!.id}/revoke`,
                    "POST",
                    {
                      password: String(data.get("password")),
                      version: status.data!.face!.version,
                      reason: String(data.get("reason")),
                    },
                  );
                else if (action.type === "abandon")
                  await api(
                    `/attendance-device/sessions/${status.data!.open_session!.id}/abandon`,
                    "POST",
                    {
                      version: status.data!.open_session!.version,
                      reason: String(data.get("reason")),
                    },
                  );
                else {
                  const consent = `attendance-policy-v${status.data!.policy_version}`;
                  const result = await api<{ challenge_id: string }>(
                    "/attendance-device/face/enroll",
                    "POST",
                    { password: String(data.get("password")), consent },
                  );
                  const session = await api<FaceSession>(
                    `/attendance-device/face/start/${result.challenge_id}`,
                    "POST",
                  );
                  setCamera({
                    session,
                    challenge_id: result.challenge_id,
                    enroll: true,
                    consent,
                  });
                }
                if (action.type === "abandon") {
                  setMethod(null);
                  resetPreview();
                  onHomeSheetClose?.();
                }
                if (action.type === "register")
                  setMessage("Đã đăng ký passkey chấm công.");
                if (action.type === "revoke") setMessage("Đã thu hồi passkey.");
                setAction(null);
                await refresh();
              } finally {
                setBusy(false);
              }
            }}
          >
            {action.type === "register" && (
              <Field label="Tên passkey">
                <input
                  name="label"
                  defaultValue="Thiết bị cá nhân"
                  required
                  minLength={2}
                  maxLength={80}
                />
              </Field>
            )}
            {action.type !== "abandon" && (
              <Field label="Mật khẩu xác nhận thiết bị">
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </Field>
            )}
            {["face_revoke", "abandon"].includes(action.type) && (
              <Field label="Lý do thao tác chấm công">
                <textarea
                  name="reason"
                  required
                  minLength={10}
                  maxLength={500}
                />
              </Field>
            )}
            {action.type === "abandon" && (
              <p>
                Chỉ đóng phiên treo, không ghi checkout đã xác minh và không
                tính công. Sau đó gửi yêu cầu công ngoại lệ với khoảng giờ thực
                và bằng chứng.
              </p>
            )}
          </Form>
        )}
      </Modal>
      <Modal
        open={!!camera}
        onClose={() => {
          if (!busy) setCamera(null);
        }}
        title="Xác minh camera liveness"
      >
        {camera && (
          <Suspense fallback={<Loading label="Đang tải camera…" />}>
            <Camera
              session={camera.session}
              failed={(e) => {
                setError(e);
                setCamera(null);
              }}
              complete={() => {
                setBusy(true);
                setError(null);
                void (async () => {
                  try {
                    if (camera.enroll) {
                      await api(
                        "/attendance-device/face/enroll/finish",
                        "POST",
                        {
                          challenge_id: camera.challenge_id,
                          consent: camera.consent,
                        },
                      );
                      setMessage(
                        "Mẫu đã gửi; chủ cơ sở cần đối chiếu đúng người trước khi kích hoạt.",
                      );
                      setCamera(null);
                      await refresh();
                    } else
                      await complete(camera.challenge_id, camera.credential);
                  } catch (e) {
                    setCamera(null);
                    setError(e);
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            />
          </Suspense>
        )}
      </Modal>
    </section>
  );
}

function PresenceDialog({
  data,
  close,
  proceed,
}: {
  data: Options;
  close: () => void;
  proceed: () => void;
}) {
  const confirmed = useQuery({
    queryKey: ["attendance-presence", data.challenge_id],
    queryFn: () =>
      api<{ confirmed: boolean }>(
        "/attendance-device/presence/" + data.challenge_id,
      ),
    refetchInterval: (query) =>
      query.state.data?.confirmed || query.state.error ? false : 4000,
    retry: false,
  });
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setExpired(true), 180000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <Modal open title="Xác nhận tại cơ sở" onClose={close}>
      <div className="attendance-presence">
        {expired ? (
          <p role="alert">Mã hết hạn. Đóng cửa sổ và tạo mã mới.</p>
        ) : confirmed.error ? (
          <ErrorBox error={confirmed.error} retry={() => confirmed.refetch()} />
        ) : confirmed.data?.confirmed ? (
          <>
            <p role="status">
              Chủ cơ sở đã xác nhận. Hãy xác minh ngay để ghi nhận giờ công.
            </p>
            <Button onClick={proceed}>Xác minh bằng passkey</Button>
          </>
        ) : (
          <>
            <p>
              Đưa màn hình này cho chủ cơ sở tại nơi làm việc. Không gửi mã từ
              xa.
            </p>
            <strong className="presence-code">{data.presence_code}</strong>
            <p role="status">
              Đang chờ xác nhận · Mã dùng một lần trong 3 phút
            </p>
            <p>Giờ công được ghi khi hoàn tất xác minh.</p>
          </>
        )}
        <Button variant="secondary" onClick={close}>
          Đóng
        </Button>
      </div>
    </Modal>
  );
}

type PresenceRow = {
  id: string;
  name: string;
  action: "in" | "out";
  expires_at: string;
};
export function PresenceQueue() {
  const { me } = useWorkspace();
  const [show, setShow] = useState(false);
  const [selected, setSelected] = useState<PresenceRow | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const rows = useQuery({
    queryKey: ["attendance-witness", me.branch.id],
    queryFn: () => api<PresenceRow[]>("/attendance-device/witness"),
    enabled: show && me.role === "owner",
    refetchInterval: show ? 8000 : false,
  });
  if (me.role !== "owner") return null;
  async function submit() {
    if (!selected || saving) return;
    setSaving(true);
    try {
      await api("/attendance-device/witness/" + selected.id, "POST", { code });
      setSelected(null);
      setCode("");
      await rows.refetch();
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="attendance-presence">
      <Button
        variant="secondary"
        aria-expanded={show}
        onClick={() => setShow(!show)}
      >
        {show ? "Ẩn danh sách" : "Xác nhận có mặt tại cơ sở"}
      </Button>
      {show && (
        <>
          <p>
            Chỉ xác nhận khi trực tiếp thấy đúng nhân viên và mã trên thiết bị
            của họ. Giờ công vẫn cần duyệt riêng.
          </p>
          {rows.isLoading ? (
            <Loading />
          ) : rows.error ? (
            <ErrorBox error={rows.error} retry={() => rows.refetch()} />
          ) : rows.data?.length ? (
            rows.data.map((row) => (
              <Button
                key={row.id}
                variant="secondary"
                onClick={() => {
                  setSelected(row);
                  setCode("");
                  setError(null);
                }}
              >
                {row.name} · {row.action === "in" ? "Vào ca" : "Ra ca"} · Hạn{" "}
                {clock(row.expires_at)}
              </Button>
            ))
          ) : (
            <p>Chưa có lượt chờ xác nhận.</p>
          )}
        </>
      )}
      <Modal
        open={!!selected}
        title="Đối chiếu trực tiếp"
        onClose={() => {
          if (!saving) setSelected(null);
        }}
      >
        <div className="attendance-presence">
          <strong>
            {selected?.name} · {selected?.action === "in" ? "Vào ca" : "Ra ca"}
          </strong>
          <Field label="Mã 8 số trên màn hình nhân viên">
            <input
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
            />
          </Field>
          {!!error && <ErrorBox error={error} />}
          <Button
            disabled={saving || code.length !== 8}
            onClick={() => void submit()}
          >
            Xác nhận có mặt
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function BranchPolicyForm({
  config,
  onSubmit,
  children,
}: {
  config: Policy | null;
  onSubmit: (data: FormData) => Promise<void>;
  children: React.ReactNode;
}) {
  const [gpsOnly, setGpsOnly] = useState(
    config ? !!config.location_only : true,
  );
  const [radius, setRadius] = useState(String(config?.radius_m ?? 100));
  const [monitor, setMonitor] = useState(!!config?.monitor_presence);
  const [latitude, setLatitude] = useState(String(config?.latitude ?? ""));
  const [longitude, setLongitude] = useState(String(config?.longitude ?? ""));
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState(false);
  const [focusPoint, setFocusPoint] = useState(0);
  const initialLocate = useRef(!latitude && !longitude ? locate : null);
  useEffect(() => {
    initialLocate.current?.();
    initialLocate.current = null;
  }, []);
  function locate() {
    if (locating || saving) return;
    setWarning(false);
    setNotice("");
    const fail = (message: string) => {
      setLocating(false);
      setWarning(true);
      setNotice(message);
    };
    if (!window.isSecureContext || !navigator.geolocation) {
      fail(
        "Không thể lấy vị trí trên trình duyệt này. Mở KHub bằng HTTPS hoặc nhập tọa độ thủ công.",
      );
      return;
    }
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords, timestamp }) => {
          const { latitude: lat, longitude: lng, accuracy } = coords;
          if (
            !Number.isFinite(lat) ||
            Math.abs(lat) > 90 ||
            !Number.isFinite(lng) ||
            Math.abs(lng) > 180 ||
            !Number.isFinite(accuracy) ||
            accuracy <= 0 ||
            !Number.isFinite(timestamp) ||
            Date.now() - timestamp > 60000
          ) {
            fail("Vị trí chưa chính xác hoặc đã cũ. Hãy thử lại tại cơ sở.");
            return;
          }
          setFocusPoint((value) => value + 1);
          setLatitude(lat.toFixed(7));
          setLongitude(lng.toFixed(7));
          setLocating(false);
          const coarse = accuracy > (config?.accuracy_m ?? 50);
          setWarning(coarse);
          setNotice(
            "Sai số ước tính ±" +
              Math.ceil(accuracy) +
              " m. " +
              (coarse
                ? "Vị trí có thể lệch nhiều. Hãy bật vị trí chính xác trên điện thoại và thử lại."
                : "Kiểm tra tọa độ trước khi lưu."),
          );
        },
        ({ code }) =>
          fail(
            code === 1
              ? "Chưa có quyền vị trí. Cho phép vị trí cho KHub trong cài đặt trình duyệt rồi thử lại."
              : code === 3
                ? "Lấy vị trí quá thời gian. Hãy thử lại ở nơi thoáng hơn."
                : "Không xác định được vị trí. Kiểm tra dịch vụ định vị hoặc nhập thủ công.",
          ),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
      );
    } catch {
      fail(
        "Không truy cập được vị trí. Hãy kiểm tra quyền trình duyệt hoặc nhập thủ công.",
      );
    }
  }
  return (
    <Form
      label="Lưu chính sách chấm công"
      disabled={locating}
      onSubmit={async (data) => {
        setSaving(true);
        try {
          await onSubmit(data);
        } finally {
          setSaving(false);
        }
      }}
    >
      <label>
        <input
          name="active"
          type="checkbox"
          defaultChecked={config?.active || false}
        />{" "}
        Bật chấm công thiết bị
      </label>
      <Field label="Phương thức chấm công">
        <select
          name="mode"
          value={gpsOnly ? "location" : "verified"}
          onChange={(e) => setGpsOnly(e.target.value === "location")}
        >
          <option value="location">Chỉ dùng vị trí</option>
          <option value="verified">
            QR hoặc mã 4 số tại quầy, Wi-Fi hoặc đối chiếu trực tiếp
          </option>
        </select>
      </Field>
      {gpsOnly && (
        <small>
          Nhân viên vào và ra ca bằng vị trí điện thoại. Hệ thống không yêu cầu
          mã, Wi-Fi, passkey hay camera. Vị trí thiết bị có thể bị giả mạo.
        </small>
      )}
      <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
        <Button
          variant="secondary"
          onClick={locate}
          disabled={locating || saving}
          aria-busy={locating}
        >
          <MapPin size={17} />
          {locating ? "Đang lấy vị trí…" : "Lấy vị trí hiện tại"}
        </Button>
        <small
          role="status"
          style={{ lineHeight: 1.5, color: warning ? "#a63d12" : "#48617b" }}
        >
          {locating
            ? "Đang xác định vị trí của thiết bị…"
            : notice ||
              "Chỉ lấy vị trí khi bạn đang ở cơ sở. Bạn vẫn có thể sửa tọa độ trước khi lưu."}
        </small>
      </div>
      <Field label="Bán kính mét">
        <input
          type="number"
          min={20}
          max={2000}
          required
          name="radius_m"
          value={radius}
          onChange={(e) => setRadius(e.target.value)}
        />
      </Field>
      <Suspense fallback={<p>Đang tải bản đồ…</p>}>
        <BranchMap
          focusPoint={focusPoint}
          locked={locating || saving}
          latitude={latitude}
          longitude={longitude}
          radius={Math.min(2000, Math.max(20, Number(radius) || 20))}
          select={(lat, lng) => {
            if (!locating && !saving) {
              setLatitude(lat);
              setLongitude(lng);
              setNotice("");
              setWarning(false);
            }
          }}
        />
      </Suspense>
      <Field label="Vĩ độ cơ sở">
        <input
          name="latitude"
          type="number"
          min={-90}
          max={90}
          required
          step="any"
          readOnly={locating}
          value={latitude}
          onChange={(e) => {
            setLatitude(e.target.value);
            setNotice("");
            setWarning(false);
          }}
        />
      </Field>
      <Field label="Kinh độ cơ sở">
        <input
          name="longitude"
          type="number"
          min={-180}
          max={180}
          required
          step="any"
          readOnly={locating}
          value={longitude}
          onChange={(e) => {
            setLongitude(e.target.value);
            setNotice("");
            setWarning(false);
          }}
        />
      </Field>
      {gpsOnly && (
        <div className="geo-options">
          <label>
            <input
              type="checkbox"
              name="monitor_presence"
              checked={monitor}
              onChange={(e) => setMonitor(e.target.checked)}
            />{" "}
            Theo dõi hiện diện trong ca
          </label>
          {monitor && (
            <>
              <Field label="Kiểm tra tối đa mỗi (phút)">
                <input
                  type="number"
                  name="presence_interval"
                  min={1}
                  max={60}
                  required
                  defaultValue={config?.presence_interval ?? 15}
                />
              </Field>
              <Field label="Cho phép ra ngoài (phút)">
                <input
                  type="number"
                  name="outside_minutes"
                  min={1}
                  max={120}
                  required
                  defaultValue={config?.outside_minutes ?? 5}
                />
              </Field>
              <small>
                Áp dụng khi vào ca mới. Vị trí được kiểm tra khi KHub mở trên
                màn hình. Mất tín hiệu không tính là ra ngoài. Đơn ra ngoài đã
                duyệt được miễn kiểm tra trong thời gian cho phép.
              </small>
            </>
          )}
        </div>
      )}
      {latitude && longitude && (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(latitude + "," + longitude)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Xem điểm chấm công trên bản đồ ↗
        </a>
      )}
      {!gpsOnly && (
        <label>
          <input
            name="require_face"
            type="checkbox"
            defaultChecked={config?.require_face || false}
          />{" "}
          Bắt buộc camera liveness và khớp mẫu đã đối chiếu
        </label>
      )}
      {children}
    </Form>
  );
}

export function AttendanceDeviceSettings() {
  const { me } = useWorkspace();
  const client = useQueryClient();
  useEffect(() => {
    if (window.location.hash === "#os-device-settings") {
      document
        .getElementById("os-device-settings")
        ?.scrollIntoView({ block: "start" });
    }
  }, []);
  const [devicePage, setDevicePage] = useState(1),
    [revoking, setRevoking] = useState<{
      id: string;
      label: string;
      name: string;
    } | null>(null);
  const managedDevices = useQuery({
    queryKey: ["attendance-managed-devices", devicePage],
    queryFn: () =>
      api<{
        items: { id: string; label: string; name: string }[];
        total: number;
      }>(`/attendance-device/managed-devices?page=${devicePage}`),
  });
  const [open, setOpen] = useState(false),
    [selected, setSelected] = useState<Face | null>(null),
    [image, setImage] = useState(""),
    [error, setError] = useState<unknown>(null),
    [page, setPage] = useState(1);
  const policy = useQuery({
    queryKey: ["attendance-device-policy", me.branch.id],
    queryFn: () =>
      api<{
        version: number;
        config: Policy | null;
        display_until?: string | null;
        face_provider_configured: boolean;
      }>("/attendance-device/policy"),
  });
  const faces = useQuery({
    queryKey: ["attendance-faces", page],
    queryFn: () =>
      api<{ items: Face[]; total: number }>(
        `/attendance-device/faces?page=${page}`,
      ),
  });
  return (
    <section className="panel padded completed-feature">
      <h2>Cấu hình chấm công thiết bị</h2>
      <p>
        Chủ cơ sở xác nhận tọa độ, phạm vi, thông báo xử lý dữ liệu và yêu cầu
        camera trước khi bật. Wi-Fi do trình duyệt khai báo không dùng làm bằng
        chứng.
      </p>
      {policy.isLoading ? (
        <Loading />
      ) : policy.error ? (
        <ErrorBox error={policy.error} retry={() => policy.refetch()} />
      ) : (
        <>
          <p>
            Phiên bản {policy.data?.version} ·{" "}
            {policy.data?.config?.active ? "Đang bật" : "Đang tắt"} ·{" "}
            {policy.data?.config?.location_only ? (
              "Chỉ dùng vị trí"
            ) : (
              <>
                Camera{" "}
                {policy.data?.face_provider_configured
                  ? "đã có biến cấu hình (cần UAT thật)"
                  : "chưa cấu hình"}
              </>
            )}
          </p>
          <Button onClick={() => setOpen(true)}>Cấu hình chấm công</Button>
          {!policy.data?.config?.location_only &&
            (policy.data?.config?.active || policy.data?.display_until) && (
              <DisplaySettings
                until={policy.data?.display_until}
                refresh={() => {
                  void policy.refetch();
                }}
              />
            )}
          {!policy.data?.config?.location_only &&
            policy.data?.config?.active && <PresenceQueue />}
        </>
      )}
      <h3>Thu hồi passkey khi mất thiết bị</h3>
      {managedDevices.isLoading ? (
        <Loading />
      ) : managedDevices.error ? (
        <ErrorBox
          error={managedDevices.error}
          retry={() => managedDevices.refetch()}
        />
      ) : !managedDevices.data?.items.length ? (
        <p>Chưa có passkey đang hoạt động.</p>
      ) : (
        managedDevices.data.items.map((device) => (
          <div className="section-heading" key={device.id}>
            <p>
              {device.name} · {device.label}
            </p>
            <Button variant="secondary" onClick={() => setRevoking(device)}>
              Thu hồi passkey của {device.name}
            </Button>
          </div>
        ))
      )}
      <div className="row-actions">
        <Button
          variant="secondary"
          disabled={devicePage <= 1}
          onClick={() => setDevicePage(devicePage - 1)}
        >
          Thiết bị trước
        </Button>
        <span>Trang {devicePage}</span>
        <Button
          variant="secondary"
          disabled={devicePage * 30 >= (managedDevices.data?.total || 0)}
          onClick={() => setDevicePage(devicePage + 1)}
        >
          Thiết bị sau
        </Button>
      </div>
      <Modal
        open={!!revoking}
        onClose={() => setRevoking(null)}
        title="Thu hồi passkey nhân viên"
      >
        {revoking && (
          <Form
            label="Xác nhận thu hồi passkey"
            onSubmit={async (data) => {
              await api(
                `/attendance-device/devices/${revoking.id}/revoke`,
                "POST",
                { password: String(data.get("password")) },
              );
              setRevoking(null);
              await client.invalidateQueries();
            }}
          >
            <p>
              {revoking.name} · {revoking.label}. Khóa đã thu hồi không xác minh
              được các lượt đang mở; nhân viên đăng ký khóa mới bằng mật khẩu
              sau khi đã được xác minh danh tính.
            </p>
            <Field label="Mật khẩu thu hồi passkey">
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
          </Form>
        )}
      </Modal>
      <h3>Đối chiếu mẫu khuôn mặt</h3>
      {!!error && <ErrorBox error={error} />}{" "}
      {faces.isLoading ? (
        <Loading />
      ) : faces.error ? (
        <ErrorBox error={faces.error} retry={() => faces.refetch()} />
      ) : !faces.data?.items.length ? (
        <p>Chưa có mẫu cần đối chiếu.</p>
      ) : (
        faces.data.items.map((item) => (
          <div className="section-heading" key={item.id}>
            <p>
              {item.name} · {labels[item.status]} · Hạn {date(item.expires_at)}
            </p>
            <Button
              variant="secondary"
              onClick={async () => {
                setError(null);
                try {
                  const result = await api<{ image_base64: string }>(
                    `/attendance-device/faces/${item.id}/reference`,
                  );
                  setImage(result.image_base64);
                  setSelected(item);
                } catch (e) {
                  setError(e);
                }
              }}
            >
              Đối chiếu mẫu của {item.name}
            </Button>
          </div>
        ))
      )}
      <div className="row-actions">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Mẫu trước
        </Button>
        <span>Trang {page}</span>
        <Button
          variant="secondary"
          disabled={page * 30 >= (faces.data?.total || 0)}
          onClick={() => setPage(page + 1)}
        >
          Mẫu sau
        </Button>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Chính sách chấm công thiết bị"
      >
        {open && policy.data && (
          <BranchPolicyForm
            key={policy.data.version}
            config={policy.data.config}
            onSubmit={async (d) => {
              const numeric = Object.fromEntries(
                [
                  "latitude",
                  "longitude",
                  "radius_m",
                  "accuracy_m",
                  "early_minutes",
                  "max_hours",
                ].map((key) => [key, Number(d.get(key))]),
              );
              await api("/attendance-device/policy", "PUT", {
                version: policy.data!.version,
                ...numeric,
                active: d.get("active") === "on",
                location_only: d.get("mode") === "location",
                monitor_presence:
                  d.get("mode") === "location" &&
                  d.get("monitor_presence") === "on",
                presence_interval: Number(d.get("presence_interval") ?? 15),
                outside_minutes: Number(d.get("outside_minutes") ?? 5),
                require_face:
                  d.get("mode") === "verified" &&
                  d.get("require_face") === "on",
                notice: String(d.get("notice")),
                reason: String(d.get("reason")),
                password: String(d.get("password")),
              });
              setOpen(false);
              await client.invalidateQueries();
            }}
          >
            {(
              [
                {
                  key: "accuracy_m",
                  label: "Độ chính xác tối đa mét",
                  min: 1,
                  max: 200,
                },
                {
                  key: "early_minutes",
                  label: "Cho vào sớm tối đa phút",
                  min: 0,
                  max: 180,
                },
                {
                  key: "max_hours",
                  label: "Độ dài phiên tối đa giờ",
                  min: 1,
                  max: 24,
                },
              ] as const
            ).map((item) => (
              <Field key={item.key} label={item.label}>
                <input
                  name={item.key}
                  type="number"
                  required
                  min={item.min}
                  max={item.max}
                  step={1}
                  defaultValue={
                    policy.data!.config?.[item.key] ??
                    {
                      accuracy_m: 30,
                      early_minutes: 30,
                      max_hours: 12,
                    }[item.key]
                  }
                />
              </Field>
            ))}
            <Field label="Thông báo vị trí và khuôn mặt">
              <textarea
                name="notice"
                required
                minLength={20}
                maxLength={2000}
                defaultValue={
                  policy.data.config?.notice ||
                  "Vị trí được kiểm tra khi vào và ra ca để xác nhận bạn đang trong phạm vi cơ sở."
                }
              />
            </Field>
            <Field label="Lý do chính sách">
              <textarea name="reason" required minLength={10} maxLength={500} />
            </Field>
            <Field label="Mật khẩu đăng nhập KHub của chủ cơ sở">
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </Field>
            <small>
              Dùng mật khẩu KHub của tài khoản đang đăng nhập.{" "}
              <a
                href="/forgot-password"
                target="_blank"
                rel="noopener noreferrer"
              >
                Quên mật khẩu?
              </a>
            </small>
          </BranchPolicyForm>
        )}
      </Modal>
      <Modal
        open={!!selected}
        onClose={() => {
          setSelected(null);
          setImage("");
        }}
        title="Đối chiếu đúng người"
      >
        {selected && (
          <>
            <p>
              Đối chiếu trực tiếp danh tính {selected.name} với ảnh từ lượt
              liveness. Không kích hoạt khi chưa có căn cứ đúng người.
            </p>
            <img
              src={`data:image/jpeg;base64,${image}`}
              alt={`Mẫu liveness của ${selected.name}`}
              style={{ maxWidth: "100%", maxHeight: 320 }}
            />
            <Form
              label={
                selected.status === "pending"
                  ? "Kích hoạt mẫu đã đối chiếu"
                  : "Thu hồi và xóa mẫu"
              }
              onSubmit={async (d) => {
                await api(
                  `/attendance-device/faces/${selected.id}/${selected.status === "pending" ? "approve" : "revoke"}`,
                  "POST",
                  {
                    version: selected.version,
                    reason: String(d.get("reason")),
                    password: String(d.get("password")),
                  },
                );
                setSelected(null);
                setImage("");
                await client.invalidateQueries();
              }}
            >
              <label>
                <input type="checkbox" required /> Tôi đã đối chiếu đúng nhân
                viên và có căn cứ xử lý dữ liệu
              </label>
              <Field label="Căn cứ đối chiếu mẫu">
                <textarea
                  name="reason"
                  required
                  minLength={10}
                  maxLength={500}
                />
              </Field>
              <Field label="Mật khẩu đối chiếu mẫu">
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </Field>
            </Form>
          </>
        )}
      </Modal>
    </section>
  );
}
