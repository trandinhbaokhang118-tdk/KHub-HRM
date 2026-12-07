import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Home,
  MapPin,
  Smartphone,
  Sparkles,
  Store,
  Wifi,
} from "lucide-react";
import { api, selectBranch } from "../api";
import {
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  PageHeading,
} from "../components";
import type { BranchOption } from "./Branches";
import administrativeUnits from "./vietnam-administrative-units.json";
import "../branch-onboarding.css";

const vietnameseNames = new Intl.Collator("vi");
const provinces = administrativeUnits
  .map((province) => ({
    ...province,
    wards: [...province.wards].sort((a, b) =>
      vietnameseNames.compare(a.name, b.name),
    ),
  }))
  .sort((a, b) =>
    vietnameseNames.compare(
      a.name.replace(/^(Tỉnh|Thành phố) /u, ""),
      b.name.replace(/^(Tỉnh|Thành phố) /u, ""),
    ),
  );

type Setup = {
  branch_id: string;
  version: number;
  wifi_ssid: string;
  login: string;
  url: string;
  image: string;
  automatic_checkin_enabled: boolean;
};

export function BranchOnboarding({
  branch,
  onClose,
  onSaved,
}: {
  branch: BranchOption | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [created, setCreated] = useState(
    branch?.onboarding_pending ? null : branch,
  );
  const [provinceCode, setProvinceCode] = useState("");
  const [wardCode, setWardCode] = useState("");
  const province = provinces.find(({ code }) => String(code) === provinceCode);
  const [guide, setGuide] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  function close() {
    if (
      hasChanges &&
      !window.confirm(
        "Bạn có thông tin chưa lưu. Rời thiết lập và bỏ thay đổi?",
      )
    )
      return;
    onClose();
  }
  return (
    <div
      className="branch-onboarding"
      onChange={() => {
        if (!created) setHasChanges(true);
      }}
    >
      <Button variant="secondary" onClick={close}>
        <ArrowLeft size={17} />
        Danh sách cơ sở
      </Button>
      <PageHeading
        eyebrow="BẮT ĐẦU VỚI KHUB"
        title={
          created ? "Sẵn sàng cho đội ngũ của bạn." : "Thêm một điểm đến mới."
        }
        description="Thiết lập từng bước, quản lý riêng cho từng chi nhánh."
      />
      <div className="onboarding-layout">
        <aside className="onboarding-progress">
          <div className="onboarding-progress-label">
            KHỞI TẠO CHI NHÁNH<span>{created ? "02" : "01"} / 02</span>
          </div>
          <div className="onboarding-tip">
            <Sparkles size={20} />
            <span>Chỉ vài phút để bắt đầu quản lý nhân sự.</span>
          </div>
          <ol className="onboarding-steps">
            <li
              aria-current={!created ? "step" : undefined}
              className={created ? "is-complete" : "is-current"}
            >
              <span className="step-marker">
                {created ? <Check size={20} /> : "1"}
              </span>
              <div>
                <strong>Khai báo chi nhánh</strong>
                <p>
                  {created
                    ? `Đã tạo · ${created.name}`
                    : "Thông tin và địa chỉ nơi đội ngũ làm việc."}
                </p>
              </div>
            </li>
            <li
              aria-current={created ? "step" : undefined}
              className={created ? "is-current" : ""}
            >
              <span className="step-marker">2</span>
              <div>
                <strong>Thiết lập chấm công</strong>
                <p>Lưu Wi-Fi, mở KHub trên điện thoại và kiểm tra kết nối.</p>
              </div>
            </li>
          </ol>
          <div className="onboarding-store" aria-hidden="true">
            <MapPin className="store-pin" size={42} />
            <div className="store-graphic">
              <Store size={116} strokeWidth={1.2} />
              <span>KHub</span>
            </div>
            <div className="store-ground" />
          </div>
          <p className="onboarding-caption">
            Một chi nhánh mới.
            <br />
            Một đội ngũ được kết nối.
          </p>
        </aside>
        <section
          className="onboarding-content"
          aria-label={created ? "Thiết lập chấm công" : "Thông tin chi nhánh"}
        >
          {!created ? (
            <>
              <div className="onboarding-banner">
                <Store size={24} />
                <div>
                  <strong>Mỗi chi nhánh, một không gian vận hành.</strong>
                  <p>
                    Dữ liệu nhân viên, lịch làm và báo cáo được quản lý theo cơ
                    sở.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  aria-expanded={guide}
                  onClick={() => setGuide(!guide)}
                >
                  {guide ? "Thu gọn" : "Xem hướng dẫn"}
                </Button>
              </div>
              {guide && (
                <div className="onboarding-guide">
                  <strong>Chuẩn bị thông tin</strong>
                  <p>
                    Nhập tên dễ nhận biết và địa chỉ hiện tại. Sau khi tạo, bạn
                    có thể thêm nhân viên, giao quyền quản lý và tạo lịch tại
                    chi nhánh mới.
                  </p>
                  <p>
                    KHub chưa kết nối FABi. Hãy khai báo trực tiếp bằng biểu mẫu
                    bên dưới.
                  </p>
                </div>
              )}
              <div className="onboarding-section-title">
                <span>
                  <Store size={25} />
                </span>
                <div>
                  <h2>Tạo chi nhánh</h2>
                  <p>
                    Hoàn thiện thông tin để tiếp tục. Các trường có * là bắt
                    buộc.
                  </p>
                </div>
              </div>
              <Form
                label="Tạo chi nhánh và tiếp tục →"
                onSubmit={async (form) => {
                  const ward = province?.wards.find(
                    ({ code }) => String(code) === form.get("ward"),
                  );
                  const body = {
                    name: String(form.get("name")).trim(),
                    province: province?.name ?? "",
                    ward: ward?.name ?? "",
                    address_detail: String(form.get("address_detail")).trim(),
                  };
                  if (
                    body.name.length < 2 ||
                    !body.province ||
                    !body.ward ||
                    !body.address_detail
                  )
                    throw new Error(
                      "Vui lòng nhập đầy đủ thông tin, tên chi nhánh tối thiểu 2 ký tự.",
                    );
                  const address = [
                    body.address_detail,
                    body.ward,
                    body.province,
                  ].join(", ");
                  if (address.length > 240)
                    throw new Error("Địa chỉ đầy đủ không vượt quá 240 ký tự.");
                  const pending = branch?.onboarding_pending;
                  const result = pending
                    ? { id: branch.id }
                    : await api<{ id: string }>("/branches", "POST", body);
                  if (pending)
                    await api(`/branches/${branch.id}`, "PUT", {
                      ...body,
                      version: branch.version,
                    });
                  setCreated({
                    ...body,
                    address,
                    id: result.id,
                    active: true,
                    demo: false,
                    version: branch?.onboarding_pending
                      ? branch.version + 1
                      : 1,
                    owner_name: "",
                    employee_count: 0,
                  });
                  setHasChanges(false);
                  // A successful create is never replayed because a subsequent refresh fails.
                  void onSaved();
                  requestAnimationFrame(() => heading.current?.focus());
                }}
              >
                <Field label="Tên chi nhánh *">
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="organization"
                    placeholder="Ví dụ: KHub · Chi nhánh Thủ Đức"
                  />
                </Field>
                <div className="onboarding-address-grid">
                  <Field label="Tỉnh/thành phố *">
                    <select
                      name="province"
                      value={provinceCode}
                      required
                      onChange={(e) => {
                        setProvinceCode(e.target.value);
                        setWardCode("");
                      }}
                    >
                      <option value="">Chọn tỉnh/thành phố</option>
                      {provinces.map(({ code, name }) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Xã/phường *">
                    <select
                      name="ward"
                      value={wardCode}
                      required
                      disabled={!province}
                      onChange={(e) => setWardCode(e.target.value)}
                    >
                      <option value="">
                        {province
                          ? "Chọn xã/phường"
                          : "Chọn tỉnh/thành phố trước"}
                      </option>
                      {province?.wards.map(({ code, name }) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="Địa chỉ chi tiết *">
                  <input
                    name="address_detail"
                    required
                    maxLength={160}
                    autoComplete="street-address"
                    placeholder="Số nhà, tên đường, tòa nhà…"
                  />
                </Field>
                <p className="onboarding-field-hint">
                  Chọn địa danh hiện tại của chi nhánh. Bạn là chủ cơ sở mới và
                  có thể chỉnh sửa thông tin sau.
                </p>
                <Button type="button" variant="secondary" onClick={close}>
                  Bỏ qua, về danh sách
                </Button>
              </Form>
            </>
          ) : (
            <AttendanceSetup
              branch={created}
              headingRef={heading}
              onSaved={onSaved}
              onDirtyChange={setHasChanges}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function AttendanceSetup({
  branch,
  headingRef,
  onSaved,
  onDirtyChange,
}: {
  branch: BranchOption;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onSaved: () => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const query = useQuery({
    queryKey: ["branch-setup", branch.id],
    queryFn: () => api<Setup>(`/branches/${branch.id}/attendance-setup`),
  });
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState("");
  const [dirty, setDirty] = useState(false);
  const [formRevision, setFormRevision] = useState(0);
  async function copy(value: string, label: string) {
    setError(null);
    setFeedback("");
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(`Đã sao chép ${label}.`);
    } catch {
      setError(
        new Error(
          "Không thể sao chép tự động. Hãy chọn và sao chép nội dung hiển thị bên dưới.",
        ),
      );
    }
  }
  return (
    <>
      <div className="onboarding-section-title">
        <span>
          <Smartphone size={25} />
        </span>
        <div>
          <p className="onboarding-eyebrow">KẾT NỐI ĐỘI NGŨ</p>
          <h2 ref={headingRef} tabIndex={-1}>
            Thiết lập Wi-Fi và chấm công
          </h2>
          <p>
            {branch.name} · {branch.address}
          </p>
        </div>
      </div>
      {query.isLoading ? (
        <Loading label="Đang tải thiết lập chi nhánh…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        query.data && (
          <>
            <div className="onboarding-setup-grid">
              <div>
                <section className="setup-step">
                  <span className="step-marker">1</span>
                  <div>
                    <h3>Mở KHub và đăng nhập</h3>
                    <p>Tài khoản của bạn</p>
                    <div className="setup-copy">
                      <span>{query.data.login}</span>
                      <Button
                        variant="secondary"
                        aria-label="Sao chép tài khoản"
                        onClick={() =>
                          void copy(query.data!.login, "tài khoản")
                        }
                      >
                        <Copy size={18} />
                      </Button>
                    </div>
                    <p>
                      Mỗi nhân viên dùng tài khoản riêng được mời từ mục Nhân
                      viên. Không chia sẻ mật khẩu của chủ cơ sở.
                    </p>
                  </div>
                </section>
                <section className="setup-step">
                  <span className="step-marker">2</span>
                  <div>
                    <h3>Lưu Wi-Fi tại chi nhánh</h3>
                    <p>Kết nối điện thoại với mạng nơi nhân viên làm việc.</p>
                    <Form
                      label="Lưu thông tin Wi-Fi"
                      key={`${branch.id}:${query.data.version}:${formRevision}`}
                      onSubmit={async (form) => {
                        await api(
                          `/branches/${branch.id}/attendance-setup`,
                          "PUT",
                          {
                            wifi_ssid: String(form.get("wifi_ssid")).trim(),
                            version: query.data!.version,
                          },
                        );
                        setDirty(false);
                        onDirtyChange(false);
                        setCheckResult("");
                        setFeedback("Đã lưu thông tin Wi-Fi cho chi nhánh.");
                        await query.refetch();
                        void onSaved();
                      }}
                    >
                      <Field label="Tên mạng Wi-Fi (SSID)">
                        <input
                          name="wifi_ssid"
                          defaultValue={query.data.wifi_ssid}
                          maxLength={32}
                          placeholder="Ví dụ: KHub-Staff"
                          onChange={() => {
                            setDirty(true);
                            onDirtyChange(true);
                            setCheckResult("");
                          }}
                        />
                      </Field>
                      <small>
                        Không cần mật khẩu Wi-Fi. Để trống và lưu nếu muốn xóa
                        tên mạng đã cấu hình.
                      </small>
                    </Form>
                    <Button
                      variant="secondary"
                      onClick={async () => {
                        if (
                          dirty &&
                          !window.confirm(
                            "Tải lại và bỏ thay đổi Wi-Fi chưa lưu?",
                          )
                        )
                          return;
                        const result = await query.refetch();
                        if (!result.isError) {
                          setDirty(false);
                          onDirtyChange(false);
                          setFormRevision((value) => value + 1);
                          setCheckResult("");
                          setFeedback("Đã tải lại thiết lập mới nhất.");
                        }
                      }}
                    >
                      Tải lại thiết lập
                    </Button>
                    <div className="onboarding-tip">
                      <Wifi size={19} />
                      <span>
                        Thông tin hướng dẫn kết nối. Trình duyệt chưa xác minh
                        được bạn đang dùng mạng Wi-Fi này.
                      </span>
                    </div>
                  </div>
                </section>
              </div>
              <aside className="setup-qr">
                <img
                  src={query.data.image}
                  width={216}
                  height={216}
                  alt={`Mã QR mở KHub cho ${branch.name}`}
                />
                <strong>Quét mã để mở KHub</strong>
                <p>Web trên iOS & Android</p>
                <a href={query.data.url} target="_blank" rel="noreferrer">
                  Mở liên kết <ArrowRight size={14} />
                </a>
                <div className="setup-qr-actions">
                  <Button
                    variant="secondary"
                    onClick={() => void copy(query.data!.url, "liên kết")}
                  >
                    <Copy size={16} />
                    Sao chép
                  </Button>
                  <a
                    className="button secondary"
                    href={query.data.image}
                    download={`khub-${branch.id}-qr.svg`}
                  >
                    <Download size={16} />
                    Tải QR
                  </a>
                </div>
                <input
                  aria-label="Liên kết mở KHub"
                  readOnly
                  value={query.data.url}
                  onFocus={(e) => e.currentTarget.select()}
                />
                {["localhost", "127.0.0.1", "[::1]"].includes(
                  new URL(query.data.url).hostname,
                ) && (
                  <p className="setup-local-warning">
                    Đang chạy local: mã này chỉ mở trên máy chủ hiện tại. Để
                    quét bằng điện thoại, cần triển khai KHub với địa chỉ HTTPS
                    truy cập được.
                  </p>
                )}
              </aside>
            </div>
            <section className="setup-step setup-check">
              <span className="step-marker">3</span>
              <div>
                <h3>Kiểm tra thiết lập</h3>
                <p>
                  Kiểm tra kết nối máy chủ và tên mạng đã lưu trước khi bắt đầu.
                </p>
                <div className="onboarding-guide">
                  <strong>Chưa bật check-in tự động</strong>
                  <p>
                    Xác thực Wi-Fi, vị trí và thiết bị chưa được tích hợp. Bước
                    kiểm tra này không ghi giờ công; công điều chỉnh vẫn cần
                    người quản lý khác duyệt.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={checking || dirty}
                  onClick={async () => {
                    setChecking(true);
                    setError(null);
                    setCheckResult("");
                    try {
                      const result = await api<{ message: string }>(
                        `/branches/${branch.id}/attendance-setup/check`,
                      );
                      setCheckResult(result.message);
                    } catch (err) {
                      setError(err);
                    } finally {
                      setChecking(false);
                    }
                  }}
                >
                  <CheckCircle2 size={18} />
                  {checking ? "Đang kiểm tra…" : "Kiểm tra kết nối và cấu hình"}
                </Button>
                {dirty && (
                  <p className="onboarding-field-hint">
                    Lưu thay đổi Wi-Fi trước khi kiểm tra.
                  </p>
                )}
                {checkResult && (
                  <p className="setup-check-result" role="status">
                    {checkResult}
                  </p>
                )}
              </div>
            </section>
            {feedback && (
              <p role="status" className="setup-feedback">
                <CheckCircle2 size={18} />
                {feedback}
              </p>
            )}
            {!!error && <ErrorBox error={error} />}
            <div className="onboarding-footer">
              <Button
                variant="secondary"
                onClick={() => {
                  if (
                    dirty &&
                    !window.confirm(
                      "Thông tin Wi-Fi chưa lưu. Rời thiết lập và bỏ thay đổi?",
                    )
                  )
                    return;
                  selectBranch(branch.id);
                }}
              >
                <Home size={17} />
                Vào chi nhánh <ArrowRight size={17} />
              </Button>
            </div>
          </>
        )
      )}
    </>
  );
}
