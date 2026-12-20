import { useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Save, ImagePlus, Trash2, Plus, LockKeyhole } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Field, Loading, Modal } from "../components";
import { AttendanceDeviceSettings } from "../AttendanceDevice";
import { SigningSettings } from "../ContractDocuments";
import { LegacySettingsPage } from "./Reports";
import "./owner-settings.css";
import { SalarySettings } from "./SalarySettings";
const tabs = [
  ["company", "Thông tin công ty"],
  ["employees", "Nhân viên"],
  ["contracts", "Hợp đồng"],
  ["scheduling", "Xếp lịch làm việc"],
  ["attendance", "Chấm công"],
  ["salary", "Lương, bảo hiểm"],
] as const;
type Values = Record<string, unknown>;
type Snapshot = Record<string, { version: number; values: Values }>;
export function OwnerSettingsPage() {
  const { me } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const section = tabs.some(([id]) => id === params.get("section"))
    ? params.get("section")!
    : "company";
  const query = useQuery({
    queryKey: ["owner-settings", me.branch.id],
    queryFn: () => api<Snapshot>("/owner-settings"),
    refetchOnWindowFocus: false,
  });
  const [extra, setExtra] = useState(false);
  return (
    <div className="owner-settings">
      <aside aria-label="Nhóm cài đặt">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            aria-current={section === id ? "page" : undefined}
            onClick={() => setParams({ section: id })}
          >
            {label}
          </button>
        ))}
        <button onClick={() => setExtra(true)}>Bảo mật và cấu hình khác</button>
      </aside>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : query.data ? (
        <SectionEditor
          key={`${me.branch.id}:${section}`}
          section={section}
          snapshot={query.data[section]}
          reload={() => query.refetch()}
        />
      ) : null}
      <Modal
        open={extra}
        onClose={() => setExtra(false)}
        title="Bảo mật và cấu hình khác"
        description={null}
        className="os-security"
        wide
      >
        <LegacySettingsPage />
      </Modal>
    </div>
  );
}
function SectionEditor({
  section,
  snapshot,
  reload,
}: {
  section: string;
  snapshot: { version: number; values: Values };
  reload: () => Promise<{ data?: Snapshot }>;
}) {
  const { me, refresh } = useWorkspace();
  const client = useQueryClient();
  const [draft, setDraft] = useState(snapshot.values);
  const [version, setVersion] = useState(snapshot.version);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [changed, setChanged] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const deps = useQuery({
    queryKey: ["settings-departments", me.branch.id],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/departments"),
    enabled: section === "attendance",
  });
  const update = (key: string, value: unknown) => {
    const next = { ...draft, [key]: value };
    if (key === "recovery_mode") {
      if (value !== "percent")
        next.recovery_percent = snapshot.values.recovery_percent ?? 20;
      if (value !== "fixed")
        next.recovery_fixed_vnd = snapshot.values.recovery_fixed_vnd ?? 500000;
    }
    setDraft(next);
    setSaved(false);
    setChanged(true);
  };
  const row = (label: string, description: string, control: ReactNode) => (
    <div className="os-row">
      <div>
        <strong>{label}</strong>
        {description && <p>{description}</p>}
      </div>
      <div className="os-control">{control}</div>
    </div>
  );
  const toggle = (key: string, label: string, description = "") =>
    row(
      label,
      description,
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={!!draft[key]}
        disabled={busy}
        className="os-switch"
        onClick={() => update(key, !draft[key])}
      >
        <i />
      </button>,
    );
  const fixed = (label: string, description: string, enabled = false) =>
    row(
      label,
      description,
      <span className={`os-fixed ${enabled ? "is-on" : ""}`}>
        <LockKeyhole size={14} aria-hidden="true" />
        {enabled ? "Luôn áp dụng" : "Không áp dụng"}
      </span>,
    );
  const number = (
    key: string,
    label: string,
    unit: string,
    min: number,
    max: number,
  ) =>
    row(
      label,
      "",
      <div className="os-unit">
        <input
          aria-label={label}
          type="number"
          disabled={
            busy ||
            (key === "checkout_minutes"
              ? !draft.enforce_checkout_window
              : key === "edit_week_days" && !draft.enforce_edit_week)
          }
          min={min}
          max={max}
          required
          value={Number(draft[key])}
          onChange={(e) => update(key, Number(e.target.value))}
        />
        <span>{unit}</span>
      </div>,
    );
  const title = tabs.find(([id]) => id === section)?.[1];
  const limits = (draft.edit_limits || []) as {
    department_id: string;
    maximum: number;
  }[];
  return (
    <section className={section === "salary" ? "os-main os-salary" : "os-main"}>
      <header>
        <h1>{title}</h1>
        <Button
          disabled={busy || (!changed && section !== "salary")}
          onClick={() => form.current?.requestSubmit()}
        >
          <Save size={18} />
          {busy ? "Đang lưu…" : "Lưu cài đặt"}
        </Button>
      </header>
      <div className="os-scroll" role="region" aria-label={title} tabIndex={0}>
        <form
          ref={form}
          className={
            section === "company" ? "os-body os-company-form" : "os-body"
          }
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setSaved(false);
            setBusy(true);
            setError(null);
            try {
              const result = await api<{ version: number; values: Values }>(
                `/owner-settings/${section}`,
                "PUT",
                {
                  version,
                  values: draft,
                },
              );
              setVersion(result.version);
              setDraft(result.values);
              setSaved(true);
              setChanged(false);
              await reload();
              await client.invalidateQueries({ queryKey: ["me"] });
              if (section === "salary")
                await client.invalidateQueries({ queryKey: ["payroll"] });
              if (section === "scheduling")
                await client.invalidateQueries({
                  queryKey: ["registration-policy", me.branch.id],
                });
              if (section === "attendance")
                await client.invalidateQueries({
                  queryKey: ["attendance-device-status", me.branch.id],
                });
              if (section === "company") await refresh();
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          {section === "salary" && (saved || !!error) && (
            <div className="salary-feedback" role="status">
              {saved
                ? "Đã lưu cài đặt."
                : "Không lưu được cài đặt. Kiểm tra lỗi đầu trang."}
            </div>
          )}
          {!!error && (
            <ErrorBox
              error={error}
              retry={async () => {
                const fresh = await reload();
                const current = fresh.data?.[section];
                if (current) {
                  setVersion(current.version);
                  setDraft(current.values);
                  setChanged(false);
                  setError(null);
                  setSaved(false);
                }
              }}
            />
          )}
          {saved && section !== "salary" && (
            <p role="status">Đã lưu cài đặt.</p>
          )}
          {section === "salary" && (
            <SalarySettings
              draft={draft}
              update={update}
              toggle={toggle}
              busy={busy}
            />
          )}
          {section === "company" && (
            <div className="os-company">
              <div className="os-logo">
                {draft.logo ? (
                  <img
                    alt="Logo công ty"
                    src={`data:image/jpeg;base64,${draft.logo}`}
                  />
                ) : (
                  <ImagePlus size={40} />
                )}
                <label>
                  Chọn logo
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 300000) {
                        setError(
                          new Error("Chọn ảnh PNG/JPEG không quá 300 KB."),
                        );
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () =>
                        update("logo", String(reader.result).split(",")[1]);
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {!!draft.logo && (
                  <button type="button" onClick={() => update("logo", "")}>
                    Xóa logo
                  </button>
                )}
              </div>
              <div>
                <Field label="Mã cơ sở">
                  <input readOnly value={me.branch.id} />
                </Field>
                <Field label="Tên công ty / cơ sở *">
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={String(draft.name || "")}
                    onChange={(e) => update("name", e.target.value)}
                  />
                </Field>
                <Field label="Địa chỉ">
                  <input
                    maxLength={240}
                    value={String(draft.address || "")}
                    placeholder="Nhập địa chỉ"
                    onChange={(e) => update("address", e.target.value)}
                  />
                </Field>
                <Field label="Lĩnh vực">
                  <input value="F&B — Đồ ăn, thức uống" readOnly />
                </Field>
                <Field label="Mô hình kinh doanh">
                  <input value="Quản lý nhân viên và ca làm" readOnly />
                </Field>
                {fixed(
                  "Làm việc tại nhiều chi nhánh",
                  "Phạm vi nhân viên và quyền truy cập do hồ sơ/cấp quyền chi nhánh quyết định. Không mở quyền bằng công tắc chung.",
                )}{" "}
                {toggle(
                  "allow_overnight",
                  "Làm việc qua đêm",
                  "Cho phép tạo, sửa và sao chép ca kéo dài sau 00:00 giờ Việt Nam, kể cả ca phát sinh và mẫu ca. Không thay đổi ca đã lưu.",
                )}
                <p className="os-muted">
                  Thông tin hiển thị lưu cho cơ sở đang chọn; không đổi quyền sở
                  hữu hoặc tên doanh nghiệp nền tảng.
                </p>
              </div>
            </div>
          )}
          {section === "employees" && (
            <>
              <Field label="Định dạng">
                <select
                  value={String(draft.format)}
                  onChange={(e) => update("format", e.target.value)}
                >
                  <option value="compact">Định dạng 1. Ví dụ: NV0001</option>
                  <option value="dash">Định dạng 2. Ví dụ: NV-0001</option>
                </select>
              </Field>
              <p className="os-muted">
                Tiền tố + số tự tăng. Chỉ áp dụng mã mới được sinh tự động, giữ
                nguyên mã cũ.
              </p>
              <Field label="Tiền tố mã nhân viên">
                <input
                  required
                  pattern="[A-Za-z0-9]+"
                  maxLength={12}
                  value={String(draft.prefix)}
                  onChange={(e) => update("prefix", e.target.value)}
                />
              </Field>
              {fixed(
                "Giữ nguyên mã nhân viên khi tái tuyển dụng",
                "Khôi phục hồ sơ cũ giữ nguyên mã. Hồ sơ mới có mã riêng; không tự gộp người theo tên hoặc email.",
                true,
              )}
              {fixed(
                "Tái sử dụng mã của nhân viên đã nghỉ",
                "Mã đã cấp vẫn thuộc hồ sơ lịch sử, không tái cấp cho người khác để tránh trộn công và lương.",
              )}
              {toggle(
                "require_identity",
                "Bắt buộc nhập CCCD hoặc hộ chiếu khi tạo hồ sơ nhân viên",
                "Áp dụng cho hồ sơ mới trong mục Nhân viên. Mẫu Excel không có số giấy tờ, nên khi bật cần tạo hồ sơ mới trực tiếp. Không yêu cầu ảnh.",
              )}
              {fixed(
                "Tự động cho nhân viên nghỉ việc",
                "Không tự cho nghỉ việc dựa vào số ngày vắng chấm công. Quản lý cần xác nhận và lưu lý do ở Hồ sơ.",
              )}
              {fixed(
                "Yêu cầu nghỉ việc của nhân viên",
                "Người quản lý xác nhận nghỉ việc và lưu lý do trong hồ sơ nhân viên.",
              )}
              <Link to="/profiles">Quản lý vòng đời nhân viên ›</Link>
            </>
          )}
          {section === "contracts" && (
            <>
              <Field label="Định dạng mã hợp đồng">
                <select
                  value={Number(draft.format)}
                  onChange={(e) => update("format", Number(e.target.value))}
                >
                  <option value={0}>Hiện tại. Ví dụ: HD000001</option>
                  {[
                    "HD0001/2026NV",
                    "HD0001NV",
                    "HD-0001NV",
                    "HD/0001/2026NV",
                    "HD-0001/2026NV",
                    "HD000001/2026-NV",
                    "HD2026/0001NV",
                  ].map((text, i) => (
                    <option key={text} value={i + 1}>
                      Định dạng {i + 1}. Ví dụ: {text}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="os-muted">
                Áp dụng mã hợp đồng được sinh mới. Hợp đồng cũ và nội dung đã ký
                được giữ nguyên.
              </p>
              <details>
                <summary>Cấu hình ký hợp đồng</summary>
                <SigningSettings />
              </details>
            </>
          )}
          {section === "scheduling" && (
            <>
              {toggle(
                "close_sunday",
                "Đóng xếp lịch làm việc sau 20 giờ Chủ nhật",
                "Chặn tạo nháp, phân công, tối ưu và công bố sau 20:00 Chủ nhật trước tuần được xếp. Không sửa lịch đã công bố.",
              )}
              {toggle(
                "show_positions",
                "Đánh dấu vị trí cần làm cho từng lịch làm việc",
                "Hiển thị nhiệm vụ trên thẻ ca theo nhân viên. Tắt chỉ ẩn nhãn, vẫn kiểm tra vị trí và kỹ năng khi phân công.",
              )}
              {toggle(
                "allow_preferences",
                "Cho phép nhân viên đăng ký nguyện vọng",
                "Bật/tắt gửi đăng ký theo thời gian mở/đóng hiện có. Dữ liệu đã gửi vẫn được giữ.",
              )}
              <Link to="/schedule/review">Cấu hình thời gian đăng ký ›</Link>
            </>
          )}
          {section === "attendance" && (
            <>
              {row(
                "Phương thức xác định vị trí",
                "Chấm công xác thực hiện kết hợp passkey, GPS và WiFi công ty. Thay đổi tọa độ/bán kính/khuôn mặt cần xác nhận mật khẩu.",
                <button
                  type="button"
                  className="os-link"
                  onClick={() =>
                    document
                      .getElementById("os-device-settings")
                      ?.scrollIntoView({ block: "start", behavior: "smooth" })
                  }
                >
                  WiFi + GPS · Cấu hình
                </button>,
              )}
              {fixed(
                "Cho phép chấm công từ xa",
                "Ngoài phạm vi: nhân viên gửi đề nghị bổ sung công để quản lý độc lập duyệt; không bỏ qua bằng chứng vị trí.",
              )}
              {fixed(
                "Cho phép chấm công bằng WiFi của các chi nhánh cùng công ty",
                "Chỉ mạng đã cấu hình cho cơ sở đang chọn được chấp nhận. Không dùng WiFi của cơ sở khác để vượt kiểm tra.",
              )}
              {fixed(
                "Chỉ chấm công bằng WiFi của chi nhánh được xếp lịch làm việc",
                "Backend kiểm tra ca published thuộc đúng nhân viên và cơ sở; WiFi phải khớp cấu hình cơ sở.",
                true,
              )}
              {fixed(
                "Chỉ được phép chấm công bằng thiết bị đã đăng ký",
                "Passkey đã đăng ký, xác minh người dùng và chống phát lại luôn bắt buộc.",
                true,
              )}
              {fixed(
                "Tự động duyệt ca phát sinh",
                "Phiên chấm công chỉ sinh đề nghị; cần người quản lý khác duyệt trước khi dùng tính lương.",
              )}
              {fixed(
                "Tự động check-in ca tiếp theo nếu khung giờ 2 ca nối tiếp nhau",
                "Nhân viên xác thực lượt vào mới. Không tạo sự kiện check-in khi chưa có hành động thực tế.",
              )}
              {toggle(
                "require_tasks",
                "Phải gửi kiểm tra hoặc hoàn thành mọi việc của ca trước khi check-out",
                "Chặn khi còn công việc đang thực hiện có khoảng hạn giao với ca; gửi kiểm tra là hoàn tất bước nhân viên. Không khóa theo việc đã hủy.",
              )}
              {toggle(
                "notify_in",
                "Gửi thông báo khi nhân viên check-in",
                "Thông báo trong ứng dụng tới chủ cơ sở.",
              )}
              {toggle(
                "notify_out",
                "Gửi thông báo khi nhân viên check-out",
                "Thông báo trong ứng dụng tới chủ cơ sở.",
              )}
              {toggle(
                "notify_late",
                "Gửi thông báo khi nhân viên check-in vào muộn",
                "Báo chủ cơ sở khi vào sau giờ bắt đầu ca. Mỗi lượt chỉ gửi một thông báo.",
              )}
              {toggle(
                "notify_early",
                "Gửi thông báo khi nhân viên check-out về sớm",
                "Báo chủ cơ sở khi ra trước giờ kết thúc ca. Mỗi lượt chỉ gửi một thông báo.",
              )}
              {toggle(
                "allow_schedule_conversion",
                "Cho phép quy đổi giờ qua duyệt ngoại lệ",
                "Người quản lý độc lập nhập giờ chấp nhận và lý do ở bước duyệt cuối. Không sửa check-in/out gốc; vẫn chặn trùng công và kỳ lương đã khóa.",
              )}
              {toggle(
                "enforce_checkout_window",
                "Giới hạn check-out sau khi kết thúc ca",
                "Quá khoảng này phải gửi ngoại lệ để đối chiếu. Không tự tạo giờ checkout.",
              )}
              {number(
                "checkout_minutes",
                "Check-out sau khi kết thúc ca",
                "phút",
                0,
                1440,
              )}
              {toggle(
                "enforce_edit_week",
                "Giới hạn thời gian duyệt điều chỉnh sau tuần làm việc",
                "Chỉ áp dụng người quản lý được ủy quyền; chủ cơ sở vẫn chịu kiểm tra kỳ lương đã khóa.",
              )}
              {number(
                "edit_week_days",
                "Số ngày quản lý được duyệt công sau khi kết thúc tuần",
                "ngày",
                0,
                365,
              )}
              <div className="os-conditions">
                <strong>
                  Giới hạn số lần duyệt điều chỉnh công của quản lý theo tháng
                </strong>
                {limits.map((limit, i) => (
                  <div className="os-condition" key={i}>
                    <select
                      aria-label={`Bộ phận điều kiện ${i + 1}`}
                      required
                      value={limit.department_id}
                      onChange={(e) =>
                        update(
                          "edit_limits",
                          limits.map((v, n) =>
                            n === i
                              ? { ...v, department_id: e.target.value }
                              : v,
                          ),
                        )
                      }
                    >
                      <option value="">Chọn bộ phận</option>
                      {deps.data
                        ?.filter((d) => d.active)
                        .map((d) => (
                          <option value={d.id} key={d.id}>
                            {d.name}
                          </option>
                        ))}
                    </select>
                    <input
                      aria-label={`Số lần điều kiện ${i + 1}`}
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={limit.maximum}
                      onChange={(e) =>
                        update(
                          "edit_limits",
                          limits.map((v, n) =>
                            n === i
                              ? { ...v, maximum: Number(e.target.value) }
                              : v,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      aria-label={`Xóa điều kiện ${i + 1}`}
                      onClick={() =>
                        update(
                          "edit_limits",
                          limits.filter((_, n) => n !== i),
                        )
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                <Button
                  variant="secondary"
                  disabled={limits.length >= 10}
                  onClick={() =>
                    update("edit_limits", [
                      ...limits,
                      { department_id: "", maximum: 5 },
                    ])
                  }
                >
                  <Plus size={16} />
                  Thêm điều kiện
                </Button>
              </div>
              <p className="os-muted">
                Bán kính, check-in sớm, camera và giới hạn phiên ở phần xác thực
                bên dưới được lưu riêng bằng mật khẩu.
              </p>
            </>
          )}
        </form>
        {section === "attendance" && (
          <div className="os-body" id="os-device-settings">
            <AttendanceDeviceSettings />
            <Link to="/settings/wifi">Cấu hình WiFi cơ sở ›</Link>
          </div>
        )}
      </div>
    </section>
  );
}
