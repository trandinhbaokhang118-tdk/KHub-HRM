import { backgroundAvailable, stopBackground } from "./ios-presence";
import { ClockEntry } from "./ClockEntry";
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
import { date, clock, toISO } from "./time";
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
function location(): Promise<{
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
}> {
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
      () =>
        reject(
          new Error(
            "Chưa lấy được vị trí mới. Bật quyền vị trí/chính xác, thử ngoài vùng che sóng hoặc gửi công ngoại lệ.",
          ),
        ),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  });
}

export function AttendanceCapture({
  compact = false,
  directQR = false,
  homeSheetOpen,
  onHomeSheetClose,
}: {
  compact?: boolean;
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
    route.pathname === "/attendance" && route.hash.includes("clock=");
  const [selectedMethod, setMethod] = useState<"qr" | "legacy" | null>(
    directQR || qrLink ? "qr" : null,
  );
  useEffect(() => {
    if (qrLink) setMethod("qr");
  }, [qrLink]);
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
    } | null>(null),
    [page, setPage] = useState(1);
  const sessions = useQuery({
    queryKey: ["attendance-device-sessions", page],
    queryFn: () =>
      api<{ items: Session[]; total: number }>(
        `/attendance-device/sessions?page=${page}`,
      ),
  });
  const [displayCode, setDisplayCode] = useState("");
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
      : !supported
        ? "Thiết bị chưa hỗ trợ passkey."
        : !status.data.devices.length
          ? "Đăng ký passkey chấm công trước khi quét mã."
          : !checkingOut && !chosenShift
            ? shifts.length
              ? "Chọn ca làm việc trước khi chấm công."
              : "Chưa có ca làm việc phù hợp."
            : (status.data.policy.require_face || askPresence) && !consent
              ? "Vui lòng đồng ý xác minh theo chính sách cơ sở."
              : "";
  const needsPasskey =
    supported && status.data?.display_active && !status.data.devices.length;
  const codeInput = needsPasskey ? (
    <div className="clock-entry">
      <strong>Đăng ký thiết bị trước khi chấm công</strong>
      <p>
        Đăng ký passkey một lần trên điện thoại này, sau đó quét QR hoặc nhập mã
        4 số.
      </p>
      <Button
        type="button"
        disabled={busy}
        onClick={() => setAction({ type: "register" })}
      >
        Đăng ký passkey ngay
      </Button>
    </div>
  ) : (
    <ClockEntry
      branch={me.branch.id}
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
  async function complete(cid: string, credential: Record<string, unknown>) {
    const gps = await location();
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
        },
    );
    if (saved.end_at) stopBackground();
    setMessage(
      saved.end_at
        ? "Check-out thành công. Giờ công đang chờ đối chiếu."
        : "Check-in thành công.",
    );
    setCamera(null);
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
      if (displayMode) setDisplayCode("");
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
      if (onSite && !displayMode) {
        if (!data.presence_code) throw new Error("Chưa tạo được mã đối chiếu.");
        setPending(data);
      } else await verify(data);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function verify(data: Options) {
    setBusy(true);
    setError(null);
    try {
      const credential = await passkey(data);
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
    <section
      className={`panel padded completed-feature ${compact ? "hrm-capture" : ""} ${homeSheetOpen !== undefined ? "hrm-home-capture-host" : ""}`}
    >
      <Modal
        open={!!homeSheetOpen && !pending}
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
              <div className="hrm-shift-picker">
                <div className="hrm-shift-picker-frame">
                  <button
                    type="button"
                    className="hrm-shift-picker-trigger"
                    aria-labelledby="home-shift-value"
                    aria-expanded={shiftPickerOpen}
                    aria-controls="home-shift-options"
                    disabled={!!status.data?.open_session || busy}
                    onClick={() => setShiftPickerOpen((open) => !open)}
                  >
                    <span id="home-shift-value">
                      {status.data?.open_session
                        ? `Ca đang làm · Vào lúc ${clock(status.data.open_session.start_at)}`
                        : (() => {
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
              </div>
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
                      {expectedWifi && (
                        <div>
                          <dt>
                            <Wifi size={16} aria-hidden="true" />
                            Wi-Fi cơ sở
                          </dt>
                          <dd>{expectedWifi}</dd>
                        </div>
                      )}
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
                      Vị trí
                    </dt>
                    <dd>
                      {gpsPreview ? (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${gpsPreview.latitude},${gpsPreview.longitude}`)}`}
                        >
                          Xem trên Google Maps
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
              {(wifiUnavailable ||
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
                  ) : wifiUnavailable ? (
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
                status.data?.policy && (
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
                      {status.data.policy.notice ||
                        "Tôi đồng ý xác minh chấm công theo chính sách cơ sở."}
                    </span>
                  </label>
                )
              )}
              {!!error && (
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
      {homeSheetOpen === undefined && (
        <>
          <h2>{compact ? "Ghi nhận ca làm" : "Chấm công thiết bị"}</h2>
          {gpsOnly ? (
            rangeNote
          ) : (
            <p>
              Passkey xác minh người dùng theo thiết bị (PIN, vân tay hoặc mặt).
              GPS là tín hiệu có thể sai/giả; công chỉ được tính sau khi duyệt
              độc lập. Không ghi nhận offline bằng giờ tự nhập.
            </p>
          )}
          {message && <p role="status">{message}</p>}
          {!!error && <ErrorBox error={error} />}{" "}
          {!me.employee_id ? (
            <p>Tài khoản chưa gắn hồ sơ nhân viên để tự chấm công.</p>
          ) : status.isLoading ? (
            <Loading label="Đang tải chấm công thiết bị…" />
          ) : status.error ? (
            <ErrorBox error={status.error} retry={() => status.refetch()} />
          ) : (
            status.data && (
              <>
                {!method ? choose : back}
                {gpsOnly || !method ? null : displayMode ? (
                  <>
                    {!checkingOut && shifts.length > 1 && (
                      <Field label="Chọn ca làm việc">
                        <select
                          value={chosenShift}
                          disabled={busy}
                          onChange={(e) => setChosenShift(e.target.value)}
                        >
                          <option value="">Chọn ca làm việc</option>
                          {shifts.map((shift) => (
                            <option
                              key={shift.assignment_id}
                              value={shift.assignment_id}
                            >
                              {date(shift.start_at)} · {clock(shift.start_at)} –{" "}
                              {clock(shift.end_at)}
                            </option>
                          ))}
                        </select>
                      </Field>
                    )}
                    {codeInput}
                  </>
                ) : onSite ? (
                  <p>
                    Trên trình duyệt, hãy tạo mã và đưa trực tiếp cho chủ cơ sở.
                    Sau khi được xác nhận, bạn cần xác minh passkey và vị trí.
                  </p>
                ) : iosWifi ? (
                  <div className="hrm-sheet-notice">
                    <p role="status">
                      {wifiUnavailable ||
                        (readingShortcut
                          ? "Đang đọc KHub WiFi…"
                          : shortcutPreview
                            ? shortcutPreview.ssid +
                              " · " +
                              shortcutPreview.bssid
                            : "Đang chờ Wi-Fi…")}
                    </p>
                    {!readingShortcut && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => retryPreview((n) => n + 1)}
                      >
                        Kiểm tra lại
                      </button>
                    )}
                  </div>
                ) : (
                  status.data.wifi_required && (
                    <p>
                      Chấm công bằng ứng dụng KHub trên điện thoại đang kết nối
                      WiFi công ty. Ứng dụng sẽ đọc và kiểm tra lại mạng khi vào
                      hoặc ra ca.
                    </p>
                  )
                )}
                <p>
                  {status.data.policy?.active
                    ? "Chấm công thiết bị đã bật"
                    : "Cơ sở chưa bật chấm công thiết bị. Bạn vẫn có thể gửi yêu cầu công ngoại lệ bên dưới."}
                </p>
                {status.data.policy && (
                  <>
                    <p>{status.data.policy.notice}</p>
                    {presenceConsent}
                    {!gpsOnly && status.data.policy && (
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
                          Tôi đồng ý thông báo xử lý khuôn mặt cho lần xác minh
                          này
                        </label>
                        {status.data.policy.require_face &&
                          !status.data.face_provider_configured && (
                            <p role="status">
                              Camera chưa được cấu hình; không thể bỏ qua xác
                              minh khi cơ sở yêu cầu.
                            </p>
                          )}
                      </>
                    )}
                  </>
                )}
                {!supported && gpsOnly && (
                  <p role="status">
                    Cần trình duyệt hỗ trợ định vị và kết nối HTTPS.
                  </p>
                )}
                {!supported && !gpsOnly && (
                  <p role="status">
                    Passkey cần trình duyệt hỗ trợ và HTTPS (localhost được dùng
                    khi phát triển).
                  </p>
                )}
                {!gpsOnly && (
                  <details
                    className="hrm-device-settings"
                    open={compact ? undefined : true}
                  >
                    <summary>Thiết lập thiết bị và xác minh</summary>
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
                  </details>
                )}
                <h3>Vào / ra ca</h3>
                {status.data.open_session ? (
                  <>
                    <p>
                      Phiên đang mở: {date(status.data.open_session.start_at)}{" "}
                      {clock(status.data.open_session.start_at)}
                    </p>
                    <p className="muted">
                      Nếu có nghỉ không hưởng lương, khai đủ hai mốc. Mốc nghỉ
                      do bạn khai cần được quản lý đối chiếu.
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
                    {!displayMode && (
                      <Button
                        disabled={
                          busy ||
                          !supported ||
                          (iosWifi && (!shortcutPreview || wrongWifi)) ||
                          (!!status.data.policy?.require_face && !consent)
                        }
                        hidden={!method}
                        onClick={() => start("out")}
                      >
                        {gpsOnly
                          ? "Ra ca"
                          : onSite
                            ? "Tạo mã ra ca"
                            : "Xác minh và ra ca"}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => setAction({ type: "abandon" })}
                    >
                      Kết thúc ngoại lệ phiên mở
                    </Button>
                  </>
                ) : !status.data.shifts.length ? (
                  <p>
                    Không có ca phát hành sắp bắt đầu hoặc đang diễn ra. Gửi
                    ngoại lệ nếu có công cần đối chiếu.
                  </p>
                ) : (
                  status.data.shifts.map((shift) => (
                    <div className="panel padded" key={shift.assignment_id}>
                      <p>
                        {date(shift.start_at)} {clock(shift.start_at)} →{" "}
                        {date(shift.end_at)} {clock(shift.end_at)}
                      </p>
                      {!displayMode && (
                        <Button
                          disabled={
                            busy ||
                            !supported ||
                            (askPresence && !consent) ||
                            (iosWifi && (!shortcutPreview || wrongWifi)) ||
                            !status.data.policy?.active ||
                            (!!status.data.policy.require_face && !consent)
                          }
                          hidden={!method}
                          onClick={() => start("in", shift.assignment_id)}
                        >
                          {gpsOnly
                            ? "Vào ca"
                            : onSite
                              ? "Tạo mã vào ca"
                              : "Xác minh và vào ca"}
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </>
            )
          )}
        </>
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
                    Số giờ ghi nhận
                    <strong>
                      {(
                        (Date.parse(receipt.end_at) -
                          Date.parse(receipt.start_at)) /
                        3600000
                      ).toLocaleString("vi-VN", {
                        maximumFractionDigits: 1,
                      })}{" "}
                      giờ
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
                  {clock(receipt.start_at)}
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
                  {receipt.end_at ? clock(receipt.end_at) : "Đang mở"}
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
                      : "Passkey / GPS, không yêu cầu camera"}
              </p>
            ))}
            {item.correction_id && (
              <p>
                Mở yêu cầu công bên dưới để xem tiến trình duyệt. Phiên này
                không tự tạo công trả lương.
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
        <Button variant="secondary" disabled={busy} onClick={refresh}>
          Tải lại chấm công thiết bị
        </Button>
      </div>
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
                      await complete(camera.challenge_id, camera.credential!);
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
            QR, Wi-Fi hoặc đối chiếu trực tiếp và passkey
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
