import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Camera,
  MapPin,
  Images,
  FolderOpen,
  Wifi,
  Bell,
  HardDrive,
  RefreshCw,
} from "lucide-react";
import { PushNotifications } from "@capacitor/push-notifications";
import { nativePushAvailable, registerNativePush } from "./native-push";
import { readCompanyWifi } from "./native-wifi";
import { api } from "./api";
import { useWorkspace } from "./workspace";
import "./device-permissions.css";

type Check =
  | "camera"
  | "geolocation"
  | "images"
  | "file"
  | "storage"
  | "wifi"
  | "push";
type Result =
  | PermissionState
  | "unknown"
  | "unsupported"
  | "failed"
  | "ready"
  | "limited";
type Status = {
  policy: {
    active: boolean;
    require_face: boolean;
    location_only?: boolean;
    accuracy_m?: number;
    latitude?: number;
    longitude?: number;
    radius_m?: number;
  } | null;
  display_active: boolean;
  wifi_name?: string | null;
  wifi_bssid?: string | null;
};
export function DevicePermissions({
  t,
}: {
  t: (vi: string, en: string) => string;
}) {
  const { me } = useWorkspace();
  const native = nativePushAvailable();
  const [values, set] = useState<Partial<Record<Check, Result>>>({});
  const [busy, setBusy] = useState<Check | null>(null);
  const [revision, renew] = useState(0);
  const serial = useRef(0);
  const [position, setPosition] = useState<GeolocationCoordinates | null>(null);
  const [network, setNetwork] = useState<{
    ssid: string;
    bssid: string;
  } | null>(null);
  const status = useQuery({
    queryKey: ["device-readiness", me.id, me.branch.id],
    queryFn: () => api<Status>("/attendance-device/status"),
    retry: false,
  });
  const { refetch } = status;
  const labels = {
    unknown: t("Chưa kiểm tra", "Unchecked"),
    unsupported: t("Không hỗ trợ", "Unavailable"),
    prompt: t("Sẽ hỏi khi dùng", "Ask on use"),
    denied: t("Bị từ chối", "Denied"),
    failed: t("Chưa dùng được", "Failed"),
    granted: t("Đã cho phép", "Allowed"),
    ready: t("Dùng được", "Ready"),
    limited: t("Độ chính xác thấp", "Low accuracy"),
  };
  useEffect(() => {
    let active = true;
    async function refresh() {
      const id = ++serial.current;
      const next: Partial<Record<Check, Result>> = {};
      for (const name of ["camera", "geolocation"] as const) {
        if (
          !(name === "camera"
            ? navigator.mediaDevices?.getUserMedia
            : navigator.geolocation)
        ) {
          next[name] = "unsupported";
          continue;
        }
        try {
          next[name] = (await navigator.permissions.query({ name })).state;
        } catch {
          next[name] = "unknown";
        }
      }
      if (native)
        try {
          const p = (await PushNotifications.checkPermissions()).receive;
          next.push = p === "prompt-with-rationale" ? "prompt" : p;
        } catch {
          next.push = "unknown";
        }
      if (active && serial.current === id) set((old) => ({ ...old, ...next }));
    }
    const visible = () => {
      if (!document.hidden) {
        void refresh();
        void refetch();
      }
    };
    void refresh();
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", visible);
    };
  }, [native, refetch, revision]);
  async function check(key: Check) {
    if (busy) return;
    serial.current++;
    setBusy(key);
    let result: Result = "ready";
    try {
      if (key === "camera") {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        stream.getTracks().forEach((track) => track.stop());
        result = "granted";
      } else if (key === "geolocation") {
        setPosition(null);
        result = await new Promise<Result>((resolve) =>
          navigator.geolocation.getCurrentPosition(
            (p) => {
              setPosition(p.coords);
              resolve(
                p.coords.accuracy >
                  (status.data?.policy?.accuracy_m ?? Infinity)
                  ? "limited"
                  : "granted",
              );
            },
            (e) => resolve(e.code === 1 ? "denied" : "failed"),
            { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
          ),
        );
      } else if (key === "storage") {
        const id = "khub:check:" + crypto.randomUUID();
        try {
          localStorage.setItem(id, "1");
          if (localStorage.getItem(id) !== "1") result = "failed";
        } finally {
          localStorage.removeItem(id);
        }
      } else if (key === "wifi") {
        setNetwork(null);
        setNetwork(await readCompanyWifi());
      } else if (key === "push") {
        await registerNativePush(me.id, true);
        result = "granted";
      }
    } catch (error) {
      result =
        error instanceof DOMException &&
        ["NotAllowedError", "SecurityError"].includes(error.name)
          ? "denied"
          : "failed";
      if (
        key === "push" &&
        (await PushNotifications.checkPermissions().catch(() => null))
          ?.receive === "denied"
      )
        result = "denied";
    } finally {
      serial.current++;
      set((old) => ({ ...old, [key]: result }));
      setBusy(null);
    }
  }
  const data = status.data;
  const rows = [
    [
      "camera",
      Camera,
      t("Camera", "Camera"),
      t(
        "Quét QR, chụp ảnh và xác minh khuôn mặt khi được yêu cầu. Kiểm tra xong sẽ tắt camera.",
        "Scan QR, take photos and verify your face if required. The test stops the camera immediately.",
      ),
    ],
    [
      "geolocation",
      MapPin,
      t("Vị trí chính xác", "Precise location"),
      t(
        "Cần khi vào và ra ca, kể cả nhập mã. Kiểm tra không gửi tọa độ.",
        "Required for both QR and code entry. The test does not send coordinates.",
      ),
    ],
    [
      "images",
      Images,
      t("Thư viện ảnh", "Photos"),
      t(
        "Chỉ chọn thử một ảnh. Không tải lên.",
        "Choose a photo. Nothing is uploaded.",
      ),
    ],
    [
      "file",
      FolderOpen,
      t("Tệp đính kèm", "Files"),
      t(
        "Chọn thử một tệp PDF. Không đọc nội dung.",
        "Select a PDF. Contents are not read.",
      ),
    ],
    [
      "storage",
      HardDrive,
      t("Bộ nhớ trang web", "Site storage"),
      t(
        "Ghi và xóa một giá trị thử để kiểm tra lưu cài đặt.",
        "Write and remove a temporary setting.",
      ),
    ],
    [
      "wifi",
      Wifi,
      "Wi-Fi",
      native
        ? t(
            "Kết nối Wi-Fi cơ sở và cho phép vị trí.",
            "Connect to workplace Wi-Fi and allow location.",
          )
        : t(
            "Chỉ ứng dụng KHub đọc được Wi-Fi. Trên web dùng QR hoặc mã số.",
            "Wi-Fi detection requires the app. Use QR or PIN on the web.",
          ),
    ],
    [
      "push",
      Bell,
      t("Thông báo đẩy", "Push notifications"),
      native
        ? t(
            "Bật để nhận thông báo ngoài ứng dụng nếu dịch vụ đã cấu hình.",
            "Enable notifications if the service is configured.",
          )
        : t(
            "Thông báo ngoài ứng dụng cần bản KHub cài trên điện thoại.",
            "External notifications require the native app.",
          ),
    ],
  ] as const;
  return (
    <section className="dp-checks">
      <div className="dp-summary">
        <button
          type="button"
          aria-label={t("Làm mới trạng thái", "Refresh status")}
          disabled={!!busy}
          onClick={() => {
            setNetwork(null);
            setPosition(null);
            renew((n) => n + 1);
            void refetch();
          }}
        >
          <RefreshCw size={17} />
        </button>
        <strong>{me.branch.name}</strong>
        <p>
          {status.isError
            ? t(
                "Không lấy được cấu hình chấm công.",
                "Unable to load attendance settings.",
              )
            : !data
              ? t("Đang kiểm tra…", "Checking…")
              : !data.policy?.active
                ? t(
                    "Chủ cơ sở cần bật chấm công thiết bị.",
                    "Ask your owner to enable device attendance.",
                  )
                : data.policy.location_only
                  ? t(
                      "Chỉ cần vị trí khi vào và ra ca.",
                      "Only location is required for clock-in and clock-out.",
                    )
                  : !data.display_active
                    ? t(
                        "Chưa kích hoạt máy phát mã.",
                        "The counter display needs pairing.",
                      )
                    : t("Đã bật QR và mã 4 số.", "QR and PIN are enabled.")}
        </p>
        {data && !status.isError && (
          <dl className="dp-site">
            <div>
              <dt>{t("Wi-Fi cơ sở", "Workplace Wi-Fi")}</dt>
              <dd>{data.wifi_name || t("Chưa cấu hình", "Not configured")}</dd>
            </div>
            <div>
              <dt>{t("BSSID cơ sở", "Workplace BSSID")}</dt>
              <dd>{data.wifi_bssid || t("Chưa cấu hình", "Not configured")}</dd>
            </div>
            <div>
              <dt>{t("Vị trí cơ sở", "Workplace location")}</dt>
              <dd>
                {data.policy?.latitude != null && data.policy.longitude != null
                  ? `${data.policy.latitude.toFixed(6)}, ${data.policy.longitude.toFixed(6)}`
                  : t("Chưa cấu hình", "Not configured")}
              </dd>
            </div>
            {data.policy?.radius_m != null && (
              <div>
                <dt>{t("Bán kính", "Radius")}</dt>
                <dd>{data.policy.radius_m} m</dd>
              </div>
            )}
          </dl>
        )}
      </div>
      <p>
        {t(
          "Trên iPhone, mở menu trang trong Safari → Cài đặt trang web → Camera hoặc Vị trí. Chọn Cho phép rồi thử lại. Bật Vị trí chính xác trong Dịch vụ định vị.",
          "On iPhone, open Safari Page Menu → Website Settings → Camera or Location. Allow access and retry. Enable Precise Location in Location Services.",
        )}
      </p>
      {rows.map(([key, Icon, title, hint]) => {
        const state = values[key] || "unknown";
        const picker = key === "images" || key === "file";
        const appOnly = !native && (key === "wifi" || key === "push");
        return (
          <div key={key} className="dp-item">
            <Icon size={20} />
            <div>
              <strong>{title}</strong>
              <span role="status" data-status={state}>
                {appOnly
                  ? t("Chỉ ứng dụng", "App only")
                  : busy === key
                    ? t("Đang kiểm tra…", "Checking…")
                    : labels[state]}
              </span>
            </div>
            {picker ? (
              <label className="dp-pick">
                {t("Chọn thử", "Choose")}
                <input
                  type="file"
                  accept={key === "images" ? "image/*" : "application/pdf"}
                  aria-label={title}
                  onChange={(e) => {
                    if (e.target.files?.length)
                      set((old) => ({ ...old, [key]: "ready" }));
                    e.target.value = "";
                  }}
                />
              </label>
            ) : (
              !appOnly && (
                <button
                  type="button"
                  disabled={!!busy || state === "unsupported"}
                  onClick={() => void check(key)}
                >
                  {key === "push" ? t("Bật", "Enable") : t("Kiểm tra", "Test")}
                </button>
              )
            )}
            <p>{hint}</p>
            {key === "geolocation" && position && (
              <p role="status">
                {t("Vị trí thiết bị", "Device location")} ·{" "}
                {position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}{" "}
                (±{Math.ceil(position.accuracy)} m)
              </p>
            )}
            {key === "wifi" && network && (
              <p role="status">
                {t("Wi-Fi thiết bị", "Device Wi-Fi")} · {network.ssid} · BSSID{" "}
                {network.bssid}
              </p>
            )}
          </div>
        );
      })}
      <Link to="/attendance">{t("Mở chấm công", "Open attendance")} →</Link>
    </section>
  );
}
