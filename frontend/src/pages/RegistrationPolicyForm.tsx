import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock3, Copy } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Form } from "../components";
import { useWorkspace } from "../workspace";
export type RegistrationPolicy = {
  enabled: boolean;
  show_count: boolean;
  show_names: boolean;
  open_day: number;
  close_day: number;
  open_time: string;
  close_time: string;
  advance_weeks: number;
  auto_review: boolean;
  version: number;
  cadence?: "daily" | "weekly" | "monthly";
  advance_days?: number;
  open_month_day?: number;
  close_month_day?: number;
  allow_overlap?: boolean;
  shift_rules?: { day: number; template_id: string }[] | null;
};
type Template = {
  id: string;
  name: string;
  start_minute: number;
  end_minute: number;
  requirements: { headcount: number }[];
};
const weekdays = [
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
  "Chủ Nhật",
];
const shortDays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const fmt = (n: number) =>
  `${Math.floor(n / 60)
    .toString()
    .padStart(2, "0")}:${(n % 60).toString().padStart(2, "0")}`;
function Toggle({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  description?: string;
}) {
  return (
    <label className="rr-switch">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>
    </label>
  );
}
function TimePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hour, minute] = value.split(":");
  return (
    <div
      className="rr-time"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      >
        {value}
        <Clock3 size={18} />
      </button>
      {open && (
        <div
          className="rr-time-options"
          role="group"
          aria-label={label + " — chọn giờ phút"}
        >
          {[24, 60].map((length, column) => (
            <div
              key={column}
              role="listbox"
              aria-label={column === 0 ? "Giờ" : "Phút"}
            >
              {Array.from({ length }, (_, n) =>
                n.toString().padStart(2, "0"),
              ).map((n) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={n === (column === 0 ? hour : minute)}
                  key={n}
                  onClick={() =>
                    onChange(column === 0 ? `${n}:${minute}` : `${hour}:${n}`)
                  }
                >
                  {n}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export function RegistrationPolicyForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: RegistrationPolicy;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const [data, setData] = useState<RegistrationPolicy>({
    cadence: "weekly",
    advance_days: 1,
    open_month_day: 1,
    close_month_day: 30,
    allow_overlap: false,
    ...initial,
    enabled: initial.version === 0 ? true : initial.enabled,
  });
  const update = <K extends keyof RegistrationPolicy>(
    key: K,
    value: RegistrationPolicy[K],
  ) => setData((prev) => ({ ...prev, [key]: value }));
  const templates = useQuery({
    queryKey: ["shift-templates", me.branch.id],
    queryFn: () => api<Template[]>("/shift-templates"),
  });
  const cadence = data.cadence || "weekly";
  const dayLabel = (isOpen: boolean) =>
    cadence === "weekly"
      ? weekdays[isOpen ? data.open_day : data.close_day]
      : cadence === "monthly"
        ? `ngày ${(isOpen ? data.open_month_day : data.close_month_day)?.toString().padStart(2, "0")}`
        : "";
  const rules = data.shift_rules;
  function selected(day: number, id: string) {
    return (
      rules == null || rules.some((r) => r.day === day && r.template_id === id)
    );
  }
  function toggleShift(day: number, id: string, checked: boolean) {
    const all =
      rules ??
      shortDays.flatMap(
        (_, day) =>
          templates.data?.map((t) => ({ day, template_id: t.id })) || [],
      );
    update(
      "shift_rules",
      checked
        ? [
            ...all.filter((r) => !(r.day === day && r.template_id === id)),
            { day, template_id: id },
          ]
        : all.filter((r) => !(r.day === day && r.template_id === id)),
    );
  }
  return (
    <div className="rr-policy">
      <Form
        label="Lưu cấu hình"
        footer={
          <Button variant="secondary" onClick={onClose}>
            Quay lại
          </Button>
        }
        onSubmit={async () => {
          await api("/registration-settings", "PUT", data);
          await onSaved();
        }}
      >
        <div className="rr-config-grid">
          <section className="rr-config-card">
            <div className="rr-enable">
              <div>
                <h2>Bật đăng ký lịch làm việc cho chi nhánh</h2>
                <p>
                  Nhân viên của chi nhánh có thể đăng ký lịch theo cấu hình bên
                  dưới
                </p>
              </div>
              <Toggle
                label="Bật đăng ký lịch làm việc cho chi nhánh"
                checked={data.enabled}
                onChange={(v) => update("enabled", v)}
              />
            </div>
            <div className="rr-card-body">
              <label className="rr-field-label">
                Kiểu đăng ký <em>*</em>
              </label>
              <div
                className="rr-cadence"
                role="tablist"
                aria-label="Kiểu đăng ký"
              >
                {(
                  [
                    ["daily", "Hàng ngày"],
                    ["weekly", "Hàng tuần"],
                    ["monthly", "Hàng tháng"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={cadence === value}
                    onClick={() => update("cadence", value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="rr-window">
                {[true, false].map((isOpen) => (
                  <div key={String(isOpen)}>
                    <label className="rr-field-label">
                      {cadence === "daily" ? "Giờ" : "Ngày, giờ"}{" "}
                      {isOpen ? "mở" : "đóng"} đăng ký
                      {cadence !== "daily" ? " lịch" : ""} <em>*</em>
                    </label>
                    <div className="rr-date-time">
                      {cadence !== "daily" && (
                        <select
                          aria-label={
                            isOpen ? "Ngày mở đăng ký" : "Ngày đóng đăng ký"
                          }
                          value={
                            cadence === "weekly"
                              ? isOpen
                                ? data.open_day
                                : data.close_day
                              : isOpen
                                ? data.open_month_day
                                : data.close_month_day
                          }
                          onChange={(e) =>
                            update(
                              cadence === "weekly"
                                ? isOpen
                                  ? "open_day"
                                  : "close_day"
                                : isOpen
                                  ? "open_month_day"
                                  : "close_month_day",
                              Number(e.target.value),
                            )
                          }
                        >
                          {(cadence === "weekly"
                            ? weekdays
                            : Array.from({ length: 31 }, (_, i) =>
                                String(i + 1),
                              )
                          ).map((name, i) => (
                            <option
                              key={i}
                              value={cadence === "weekly" ? i : i + 1}
                            >
                              {name}
                            </option>
                          ))}
                        </select>
                      )}
                      <TimePicker
                        label={isOpen ? "Giờ mở đăng ký" : "Giờ đóng đăng ký"}
                        value={isOpen ? data.open_time : data.close_time}
                        onChange={(value) =>
                          update(isOpen ? "open_time" : "close_time", value)
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
              {cadence !== "monthly" && (
                <label className="rr-advance">
                  <span>Đăng ký trước</span>
                  <div>
                    <input
                      aria-label="Đăng ký trước"
                      type="number"
                      required
                      min={1}
                      max={cadence === "weekly" ? 12 : 90}
                      value={
                        cadence === "weekly"
                          ? data.advance_weeks
                          : data.advance_days
                      }
                      onChange={(e) =>
                        update(
                          cadence === "weekly"
                            ? "advance_weeks"
                            : "advance_days",
                          Number(e.target.value),
                        )
                      }
                    />
                    <span>{cadence === "weekly" ? "Tuần" : "Ngày"}</span>
                  </div>
                </label>
              )}
              <div className="rr-summary">
                <div>
                  <small>Nhân viên đăng ký</small>
                  <strong>
                    {data.open_time} {dayLabel(true)} → {data.close_time}{" "}
                    {dayLabel(false)}
                  </strong>
                </div>
                <div>
                  <small>Quản lý duyệt</small>
                  <strong>Sau khi đóng đăng ký</strong>
                </div>
              </div>
              {cadence === "monthly" && (
                <small className="rr-month-note">
                  Mở trong tháng trước tháng làm việc. Ngày vượt cuối tháng được
                  tính là ngày cuối tháng.
                </small>
              )}
            </div>
          </section>
          <div className="rr-right-column">
            <section className="rr-config-card">
              <h2>Hiển thị cho nhân viên</h2>
              <Toggle
                label="Xem số lượng người đã đăng ký"
                checked={data.show_count}
                onChange={(v) => update("show_count", v)}
              />
              <Toggle
                label="Xem tên những người đã đăng ký"
                checked={data.show_names}
                onChange={(v) => update("show_names", v)}
              />
            </section>
            <section className="rr-config-card">
              <h2>Quy tắc duyệt</h2>
              <Toggle
                label="Cho phép nhân viên đăng ký nhiều ca trùng giờ trong ngày"
                description="Quản lý sẽ quyết định duyệt ca nào"
                checked={data.allow_overlap ?? true}
                onChange={(v) => update("allow_overlap", v)}
              />
              <Toggle
                label="Tự động duyệt khi quá giờ đóng đăng ký"
                description="Hệ thống chốt đăng ký khi hết hạn. Chưa tự phân công hoặc công bố lịch."
                checked={data.auto_review}
                onChange={(v) => update("auto_review", v)}
              />
            </section>
          </div>
        </div>
        <section className="rr-config-card rr-shifts">
          <h2>Cấu hình đăng ký chi tiết theo ca</h2>
          {templates.error ? (
            <ErrorBox
              error={templates.error}
              retry={() => templates.refetch()}
            />
          ) : (
            <div className="rr-shift-days">
              {shortDays.map((name, day) => (
                <div key={day}>
                  <header>
                    <div>
                      <strong>{name}</strong>
                      <small>
                        {templates.data?.length
                          ? `${templates.data.filter((t) => selected(day, t.id)).length} ca mở đăng ký`
                          : "Chưa có ca"}
                      </small>
                    </div>
                    <button
                      type="button"
                      aria-label={`Sao chép cấu hình ${name} sang các ngày khác`}
                      title="Sao chép sang các ngày khác"
                      disabled={!templates.data?.length}
                      onClick={() => {
                        const ids =
                          templates.data
                            ?.filter((t) => selected(day, t.id))
                            .map((t) => t.id) || [];
                        update(
                          "shift_rules",
                          shortDays.flatMap((_, i) =>
                            ids.map((template_id) => ({ day: i, template_id })),
                          ),
                        );
                      }}
                    >
                      <Copy size={20} />
                    </button>
                  </header>
                  {templates.data?.map((t) => (
                    <label className="rr-shift-option" key={t.id}>
                      <input
                        type="checkbox"
                        checked={selected(day, t.id)}
                        onChange={(e) =>
                          toggleShift(day, t.id, e.target.checked)
                        }
                      />
                      <span>
                        <strong>{t.name}</strong>
                        <small>
                          {fmt(t.start_minute)}–{fmt(t.end_minute)}
                        </small>
                        <small>
                          {t.requirements.reduce((n, r) => n + r.headcount, 0)}{" "}
                          người / ca
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}
          {!templates.isLoading &&
            !templates.data?.length &&
            !templates.error && (
              <p className="rr-no-templates">
                Chưa có mẫu ca. Tạo mẫu ca tại{" "}
                <Link to="/schedule" onClick={onClose}>
                  Lịch làm việc
                </Link>{" "}
                để cấu hình ca đăng ký.
              </p>
            )}
        </section>
      </Form>
    </div>
  );
}
