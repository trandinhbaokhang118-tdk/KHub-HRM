import { CalendarField } from "../CalendarField";
import { useId, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  CirclePlus,
  Pencil,
  Flag,
  CheckSquare,
  ListChecks,
  Trash2,
  Info,
  List,
} from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import type { Employee, RuleOptions, TaskRule } from "../types";

const noPhotos = { require_photo: false, min_photos: 1, camera_only: false };

function PhotoFields({
  settings,
  checklist,
}: {
  settings: typeof noPhotos;
  checklist: boolean;
}) {
  const [enabled, setEnabled] = useState(settings.require_photo);
  const [minimum, setMinimum] = useState(String(settings.min_photos));
  const [cameraOnly, setCameraOnly] = useState(settings.camera_only);
  const message = !minimum
    ? "Số ảnh tối thiểu cần chụp để hoàn thành công việc không được để trống."
    : !Number.isInteger(Number(minimum)) ||
        Number(minimum) < 1 ||
        Number(minimum) > 10
      ? "Nhập số nguyên từ 1 đến 10."
      : "";
  const errorId = useId();
  return (
    <>
      <label className="tre-switch-row">
        <input
          type="checkbox"
          role="switch"
          name="requirePhoto"
          checked={enabled}
          onChange={(event) => {
            setEnabled(event.target.checked);
            if (event.target.checked) {
              const fields = event.target.closest(".form-fields");
              requestAnimationFrame(() =>
                fields?.lastElementChild?.scrollIntoView({ block: "nearest" }),
              );
            }
          }}
        />
        <span>
          Yêu cầu chụp ảnh để hoàn thành công việc
          {checklist && <small>Áp dụng cho toàn bộ checklist.</small>}
        </span>
      </label>
      {enabled && (
        <>
          <label className="tre-field">
            <span>
              Số ảnh tối thiểu cần chụp để hoàn thành công việc <em>*</em>
            </span>
            <input
              type="number"
              inputMode="numeric"
              name="minPhotos"
              min={1}
              max={10}
              required
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
              aria-invalid={!!message}
              aria-describedby={message ? errorId : undefined}
            />
            {message && (
              <small role="alert" id={errorId}>
                {message}
              </small>
            )}
          </label>
          <label className="tre-field">
            <span>
              Cách cung cấp hình ảnh <em>*</em>
            </span>
            <select
              name="photoSource"
              required
              value={cameraOnly ? "camera" : "either"}
              onChange={(event) =>
                setCameraOnly(event.target.value === "camera")
              }
            >
              <option value="either">Chụp ảnh hoặc chọn từ thư viện</option>
              <option value="camera">Chỉ chụp ảnh</option>
            </select>
          </label>
        </>
      )}
    </>
  );
}

function Picker({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="tre-picker">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>
          <small>{label}</small>
          <strong>{value}</strong>
        </span>
        <ChevronDown className={open ? "is-open" : ""} size={21} />
      </button>
      {open && (
        <div id={id} className="tre-options">
          {children}
        </div>
      )}
    </div>
  );
}
const days = [
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
  "Chủ nhật",
];
const steps = [
  ["content", "Nội dung"],
  ["target", "Đối tượng áp dụng"],
  ["schedule", "Đặt lịch"],
  ["notify", "Thông báo"],
] as const;
const timeMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};
const formatTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function TaskRuleEditor({
  initial,
  saved,
  onBusy,
  close,
}: {
  initial: TaskRule | null;
  saved: (message: string) => Promise<void>;
  onBusy: (v: boolean) => void;
  close: () => void;
}) {
  const { me } = useWorkspace();
  const [title, setTitle] = useState(initial?.title || "");
  const [kind, setKind] = useState(
    initial && initial.checklist.length > 1 ? "checklist" : "single",
  );
  const [items, setItems] = useState(initial?.checklist || []);
  const [employee, setEmployee] = useState(initial?.employee_id || "");
  const [employeeName, setEmployeeName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [weekdays, setWeekdays] = useState(
    initial?.weekdays || [0, 1, 2, 3, 4, 5, 6],
  );
  const [time, setTime] = useState(initial?.run_time || "08:00");
  const [end, setEnd] = useState(() =>
    formatTime(timeMinutes(time) + (initial?.due_minutes ?? 60)),
  );
  const [step, setStep] = useState(0);
  const [taskDialog, setTaskDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<number | null>(null);
  const [photos, setPhotos] = useState({
    require_photo: initial?.require_photo ?? false,
    min_photos: initial?.min_photos ?? 1,
    camera_only: initial?.camera_only ?? false,
  });
  const [taskDraft, setTaskDraft] = useState("");
  const taskName = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<"example" | "templates" | null>(null);
  const [busy, setBusy] = useState(false);
  const [branch, setBranch] = useState(me.branch.id);
  const [departmentMode, setDepartmentMode] = useState(false);
  const [department, setDepartment] = useState("");
  const [options, setOptions] = useState<RuleOptions>(
    initial?.options ?? {
      start: null,
      end: null,
      extra_times: [],
      attendance: false,
      allow_late: true,
      notify_completion: true,
      reminder: 0,
    },
  );
  const change = (patch: Partial<RuleOptions>) =>
    setOptions((prev) => ({ ...prev, ...patch }));
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner" && !initial,
  });
  const branchList = [
    me.branch,
    ...(branches.data ?? []).filter((b) => b.id !== me.branch.id && b.active),
  ];
  const departments = useQuery({
    queryKey: ["rule-departments", me.id, branch],
    queryFn: () =>
      api<{ id: string; name: string; employee_ids: string[] }[]>(
        "/task-rules/departments",
        "GET",
        undefined,
        true,
        undefined,
        branch,
      ),
    enabled: departmentMode,
    refetchOnWindowFocus: false,
  });
  const group = departments.data?.find((d) => d.id === department);
  const candidates = useQuery({
    queryKey: ["rule-recipients", me.id, branch, search, page],
    enabled: !departmentMode,
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?active=true&has_account=true&purpose=tasks.automation&page_size=30&page=${page}&q=${encodeURIComponent(search)}`,
        "GET",
        undefined,
        true,
        undefined,
        branch,
      ),
  });
  const name = employeeName || "Chọn nhân viên";
  const minutes = ((timeMinutes(end) - timeMinutes(time) + 1439) % 1440) + 1;
  const toggle = (
    label: string,
    checked: boolean,
    onChange: (next: boolean) => void,
  ) => (
    <label className="tre-switch-row">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
  return (
    <div
      className="task-rule-editor"
      onScrollCapture={(event) => {
        const scroll = event.target;
        if (
          !(scroll instanceof HTMLElement) ||
          !scroll.classList.contains("form-fields")
        )
          return;
        const nav = scroll.querySelector(".tre-progress");
        const navHeight = nav?.getBoundingClientRect().height ?? 0;
        const top =
          scroll.getBoundingClientRect().top +
          (window.matchMedia("(max-width: 700px)").matches ? navHeight : 0) +
          Math.min(160, scroll.clientHeight * 0.28);
        const sections = [...scroll.querySelectorAll(".tre-section")];
        let active = 0;
        sections.forEach((section, index) => {
          if (section.getBoundingClientRect().top <= top) active = index;
        });
        if (
          scroll.scrollTop > 0 &&
          scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight <= 2
        ) {
          active = sections.length - 1;
        }
        if (nav && active !== step && nav.scrollWidth > nav.clientWidth) {
          const button = nav.querySelectorAll("button")[active];
          if (button)
            nav.scrollLeft +=
              button.getBoundingClientRect().left -
              nav.getBoundingClientRect().left -
              (nav.clientWidth - button.offsetWidth) / 2;
        }
        setStep(active);
      }}
    >
      <header className="tre-header">
        <h1>
          {initial
            ? "Sửa cấu hình giao việc tự động"
            : "Thêm cấu hình giao việc tự động"}
        </h1>
        <button type="button" aria-label="Đóng" disabled={busy} onClick={close}>
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <Form
        label="Lưu"
        disabled={departmentMode ? !group : !employee}
        footer={
          <div className="tre-footer-content">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setDialog("templates")}
            >
              <List size={18} /> Mẫu công việc
            </Button>
            <Button variant="secondary" disabled={busy} onClick={close}>
              Quay lại
            </Button>
          </div>
        }
        onSubmit={async (data) => {
          if (title.trim().length < 3)
            throw new Error("Tên cấu hình cần ít nhất 3 ký tự.");
          if (
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)
          )
            throw new Error("Chọn giờ bắt đầu và giờ kết thúc hợp lệ.");
          const list = items.map((s) => s.trim());
          if (
            !list.length ||
            list.some((s) => !s) ||
            new Set(list).size !== list.length
          )
            throw new Error(
              "Thêm ít nhất một công việc, không để trống hoặc trùng tên.",
            );
          if (kind === "single" && list.length > 1)
            throw new Error(
              "Chọn Checklist để lưu nhiều đầu việc trong cùng một lần giao.",
            );
          if (!weekdays.length)
            throw new Error("Chọn ít nhất một ngày giao việc.");
          setBusy(true);
          onBusy(true);
          try {
            const times = [time, ...options.extra_times];
            if (times.some((t) => !t) || new Set(times).size !== times.length)
              throw new Error("Chọn giờ giao đầy đủ và không trùng nhau.");
            if (options.start && options.end && options.start > options.end)
              throw new Error("Ngày kết thúc phải từ ngày bắt đầu.");
            if (options.reminder >= minutes)
              throw new Error(
                "Thời gian nhắc phải ngắn hơn thời gian làm việc.",
              );
            const rule = {
              options,
              title: title.trim(),
              description,
              checklist: list,
              ...photos,
              weekdays,
              run_time: time,
              due_minutes: minutes,
              ...(initial
                ? {
                    version: initial.version,
                    active: data.get("active") === "on",
                  }
                : {}),
            };
            const location = branchList.find((b) => b.id === branch)?.name;
            if (departmentMode) {
              if (!group) throw new Error("Chọn bộ phận.");
              const result = await api<{ created: number }>(
                "/task-rules/department",
                "POST",
                {
                  department_id: group.id,
                  employee_ids: group.employee_ids,
                  rule,
                },
                true,
                undefined,
                branch,
              );
              await saved(
                `Đã tạo ${result.created} cấu hình cho ${group.name} tại ${location}.`,
              );
            } else {
              await api(
                `/task-rules${initial ? `/${initial.id}` : ""}`,
                initial ? "PUT" : "POST",
                { ...rule, employee_id: employee },
                true,
                undefined,
                branch,
              );
              await saved(`Đã lưu cấu hình tại ${location}.`);
            }
          } finally {
            setBusy(false);
            onBusy(false);
          }
        }}
      >
        <nav className="tre-progress" aria-label="Các bước cấu hình">
          {steps.map(([target, label], index) => (
            <button
              type="button"
              key={target}
              aria-current={step === index ? "step" : undefined}
              onClick={(event) => {
                const scroll = event.currentTarget.closest(".form-fields");
                const section = scroll?.querySelector(
                  `#tre-progress-${target}`,
                );
                if (!scroll || !section) return;
                const nav = event.currentTarget.closest("nav");
                const offset = window.matchMedia("(max-width: 700px)").matches
                  ? (nav?.getBoundingClientRect().height ?? 0)
                  : 0;
                scroll.scrollTo({
                  top:
                    scroll.scrollTop +
                    section.getBoundingClientRect().top -
                    scroll.getBoundingClientRect().top -
                    offset -
                    14,
                });
                setStep(index);
              }}
            >
              <b>{index + 1}</b>
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="tre-sections">
          <section
            id="tre-progress-content"
            className="tre-section tre-content"
          >
            <h2>1. Nội dung</h2>
            <label className="tre-field">
              <span>
                Tên cấu hình <em>*</em>
              </span>
              <input
                aria-label="Tên cấu hình"
                placeholder="Nhập tên cấu hình"
                value={title}
                required
                minLength={3}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <div className="tre-section-label">
              <strong>
                Kiểu hiển thị <em>*</em>
              </strong>
              <button type="button" onClick={() => setDialog("example")}>
                Xem ví dụ
              </button>
            </div>
            <fieldset className="tre-kinds">
              <legend className="sr-only">Kiểu hiển thị</legend>
              {[
                [
                  "single",
                  "Công việc riêng lẻ",
                  "Một đầu việc được giao và theo dõi độc lập.",
                ],
                [
                  "checklist",
                  "Checklist",
                  "Các đầu việc được gom trong một checklist.",
                ],
              ].map(([value, label, desc]) => (
                <label key={value} className={kind === value ? "selected" : ""}>
                  {value === "single" ? <CheckSquare /> : <ListChecks />}
                  <span>
                    <strong>{label}</strong>
                    <small>{desc}</small>
                  </span>
                  <input
                    type="radio"
                    name="display"
                    value={value}
                    checked={kind === value}
                    onChange={() => setKind(value)}
                  />
                </label>
              ))}
            </fieldset>
            <div className="tre-task-items">
              <strong>
                Danh sách công việc <em>*</em>
              </strong>
              {items.map((item, i) => (
                <div className="tre-item" key={i}>
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Sửa công việc ${i + 1}`}
                    onClick={() => {
                      setEditingItem(i);
                      setTaskDraft(item);
                      setTaskDialog(true);
                    }}
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa công việc ${i + 1}`}
                    onClick={() => {
                      setItems(items.filter((_, n) => n !== i));
                      if (items.length === 1) {
                        setPhotos(noPhotos);
                        setDescription("");
                      }
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="tre-add"
                disabled={
                  items.length >= 30 || (kind === "single" && items.length >= 1)
                }
                onClick={() => {
                  setEditingItem(null);
                  setTaskDraft("");
                  setTaskDialog(true);
                }}
              >
                <CirclePlus size={19} /> Thêm công việc mới
              </button>
            </div>
            {kind === "checklist" && (
              <label className="tre-field">
                <span>Mô tả chung</span>
                <textarea
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
            )}
            <strong>
              Độ ưu tiên <em>*</em>
            </strong>
            <div className="tre-priority">
              {["Thấp", "Trung bình", "Cao", "Khẩn cấp"].map((p, i) => (
                <button type="button" key={p} disabled aria-pressed={i === 1}>
                  <Flag size={17} aria-hidden="true" /> {p}
                </button>
              ))}
            </div>
            <small className="tre-muted">
              Quy tắc hiện tạo việc ở mức Trung bình.
            </small>
          </section>
          <section id="tre-progress-target" className="tre-section tre-target">
            <h2>2. Đối tượng áp dụng</h2>
            <label className="tre-field">
              <span>
                Chi nhánh áp dụng <em>*</em>
              </span>
              <select
                value={branch}
                disabled={!!initial || busy || me.role !== "owner"}
                onChange={(e) => {
                  setBranch(e.target.value);
                  setEmployee("");
                  setEmployeeName("");
                  setDepartment("");
                  setPage(1);
                  setSearch("");
                }}
              >
                {branchList.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            {!!branches.error && (
              <ErrorBox
                error={branches.error}
                retry={() => branches.refetch()}
              />
            )}
            {initial ? (
              <small className="tre-muted">
                Muốn giao cho chi nhánh hoặc cả bộ phận khác, hãy tạo cấu hình
                mới.
              </small>
            ) : (
              <>
                <strong>Đối tượng thực hiện</strong>
                <div
                  className="tre-modes"
                  role="group"
                  aria-label="Đối tượng thực hiện"
                >
                  <button
                    type="button"
                    aria-pressed={!departmentMode}
                    onClick={() => setDepartmentMode(false)}
                  >
                    Nhân viên
                  </button>
                  <button
                    type="button"
                    aria-pressed={departmentMode}
                    onClick={() => setDepartmentMode(true)}
                  >
                    Bộ phận
                  </button>
                </div>
              </>
            )}
            {departmentMode ? (
              <>
                {departments.isLoading ? (
                  <Loading />
                ) : departments.error ? (
                  <ErrorBox
                    error={departments.error}
                    retry={() => departments.refetch()}
                  />
                ) : (
                  <>
                    <label className="tre-field">
                      <span>
                        Bộ phận <em>*</em>
                      </span>
                      <select
                        required
                        value={group?.id ?? ""}
                        onChange={(e) => setDepartment(e.target.value)}
                      >
                        <option value="">Chọn bộ phận</option>
                        {departments.data?.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.employee_ids.length} nhân viên)
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="tre-note">
                      <Info size={18} />
                      {!departments.data?.length
                        ? "Chưa có bộ phận có nhân viên đủ điều kiện trong phạm vi của bạn."
                        : `Tạo một cấu hình riêng cho mỗi nhân viên đang hoạt động có tài khoản tại thời điểm lưu. ${group ? `Tổng cộng ${group.employee_ids.length} cấu hình.` : ""}`}
                    </p>
                    <button
                      className="tre-add"
                      type="button"
                      onClick={() => {
                        setDepartment("");
                        void departments.refetch();
                      }}
                    >
                      Tải lại bộ phận
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <Picker label="Nhân viên *" value={name}>
                  <label className="tre-field">
                    <span>Tìm nhân viên</span>
                    <input
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </label>
                  {candidates.isLoading ? (
                    <Loading />
                  ) : candidates.error ? (
                    <ErrorBox
                      error={candidates.error}
                      retry={() => candidates.refetch()}
                    />
                  ) : (
                    <>
                      {candidates.data?.items.map((e) => (
                        <label className="tre-employee" key={e.id}>
                          <input
                            type="radio"
                            name="recipient"
                            checked={employee === e.id}
                            onChange={() => {
                              setEmployee(e.id);
                              setEmployeeName(e.name);
                            }}
                          />
                          <span>
                            {e.name}
                            <small>{e.code}</small>
                          </span>
                        </label>
                      ))}
                      {!candidates.data?.items.length && (
                        <p>Không tìm thấy nhân viên phù hợp.</p>
                      )}
                      <div className="tre-page">
                        <button
                          type="button"
                          disabled={page === 1}
                          onClick={() => setPage(page - 1)}
                        >
                          Trước
                        </button>
                        <span>Trang {page}</span>
                        <button
                          type="button"
                          disabled={page * 30 >= (candidates.data?.total || 0)}
                          onClick={() => setPage(page + 1)}
                        >
                          Sau
                        </button>
                      </div>
                    </>
                  )}
                </Picker>
                <p className="tre-note">
                  <Info size={18} /> Nhân viên được chọn hoàn thành checklist
                  rồi gửi quản lý khác duyệt.
                </p>
              </>
            )}
          </section>
          <section
            id="tre-progress-schedule"
            className="tre-section tre-schedule"
          >
            <h2>3. Đặt lịch</h2>
            <Picker
              label="Chu kỳ áp dụng *"
              value={
                weekdays.length === 7
                  ? "Hằng ngày"
                  : weekdays.map((i) => days[i]).join(", ") || "Chọn ngày giao"
              }
            >
              <button
                type="button"
                className="tre-add"
                onClick={() => setWeekdays([0, 1, 2, 3, 4, 5, 6])}
              >
                Chọn hằng ngày
              </button>
              {days.map((day, i) => (
                <label className="tre-day" key={day}>
                  <input
                    type="checkbox"
                    checked={weekdays.includes(i)}
                    onChange={(e) =>
                      setWeekdays(
                        e.target.checked
                          ? [...weekdays, i].sort()
                          : weekdays.filter((d) => d !== i),
                      )
                    }
                  />
                  {day}
                </label>
              ))}
            </Picker>
            <Picker
              label="Khoảng thời gian áp dụng"
              value={
                options.start || options.end
                  ? `${options.start || "Lượt kế tiếp"} → ${options.end || "Khi tạm dừng"}`
                  : "Đến khi tạm dừng cấu hình"
              }
            >
              <div className="tre-times">
                <label className="tre-field">
                  <span>Ngày bắt đầu</span>
                  <input
                    type="date"
                    value={options.start ?? ""}
                    onChange={(e) => change({ start: e.target.value || null })}
                  />
                </label>
                <label className="tre-field">
                  <span>Ngày kết thúc</span>
                  <input
                    type="date"
                    value={options.end ?? ""}
                    onChange={(e) => change({ end: e.target.value || null })}
                  />
                </label>
              </div>
              <button
                type="button"
                className="tre-add"
                onClick={() => change({ start: null, end: null })}
              >
                Xóa giới hạn ngày
              </button>
            </Picker>
            {toggle(
              "Lặp lại nhiều lần trong ngày",
              !!options.extra_times.length,
              (v) =>
                change({
                  extra_times: v
                    ? [
                        formatTime(
                          timeMinutes(time) + (minutes === 1440 ? 60 : minutes),
                        ),
                      ]
                    : [],
                }),
            )}
            {options.extra_times.map((t, i) => (
              <div className="tre-repeat" key={i}>
                <label className="tre-field">
                  <span>Giờ giao lần {i + 2}</span>
                  <CalendarField
                    type="time"
                    required
                    value={t}
                    onChange={(e) =>
                      change({
                        extra_times: options.extra_times.map((a, j) =>
                          j === i ? e.target.value : a,
                        ),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  aria-label={`Xóa giờ giao lần ${i + 2}`}
                  onClick={() =>
                    change({
                      extra_times: options.extra_times.filter(
                        (_, j) => j !== i,
                      ),
                    })
                  }
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
            {options.extra_times.length > 0 &&
              options.extra_times.length < 11 && (
                <button
                  type="button"
                  className="tre-add"
                  onClick={() =>
                    change({ extra_times: [...options.extra_times, ""] })
                  }
                >
                  Thêm giờ giao
                </button>
              )}
            <strong>
              Khung giờ phải hoàn thành công việc <em>*</em>
            </strong>
            <div className="tre-times">
              <label className="tre-field">
                <span>Giờ bắt đầu</span>
                <CalendarField
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
              <label className="tre-field">
                <span>Giờ kết thúc</span>
                <CalendarField
                  type="time"
                  required
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
            </div>
            {end <= time && (
              <small className="tre-muted">
                Giờ kết thúc thuộc ngày kế tiếp.
              </small>
            )}
            <p className="tre-note">
              <Info size={18} />
              {1 + options.extra_times.length} lượt mỗi ngày đã chọn, mỗi lượt
              có {minutes} phút để hoàn thành. Giờ Việt Nam. Bỏ qua lượt đã quá
              hạn.
            </p>
            {toggle("Được phép hoàn thành muộn", options.allow_late, (v) =>
              change({ allow_late: v }),
            )}
            {toggle("Chỉ giao việc khi có chấm công", options.attendance, (v) =>
              change({ attendance: v }),
            )}
            {options.attendance && (
              <small className="tre-muted">
                Bỏ qua lượt nếu nhân viên chưa vào ca hoặc đã chấm công ra.
              </small>
            )}
            <small className="tre-muted">
              Chưa hỗ trợ phạt tự động khi hoàn thành muộn hoặc không hoàn
              thành.
            </small>
            {initial && (
              <label className="tre-day">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={initial.active}
                />
                Bật cấu hình
              </label>
            )}
          </section>
          <section id="tre-progress-notify" className="tre-section tre-notify">
            <h2>4. Thông báo</h2>
            {toggle(
              "Gửi thông báo khi nhân viên hoàn thành công việc",
              options.notify_completion,
              (v) => change({ notify_completion: v }),
            )}
            <label className="tre-field">
              <span>Nhắc nhở hoàn thành công việc trước khi hết hạn</span>
              <select
                value={options.reminder}
                onChange={(e) => change({ reminder: Number(e.target.value) })}
              >
                <option value={0}>Không nhắc</option>
                {[1, 5, 10, 15, 30, 60, 120, 240, 720].map((n) => (
                  <option key={n} value={n} disabled={n >= minutes}>
                    Trước {n} phút
                  </option>
                ))}
              </select>
            </label>
            {options.reminder >= minutes && (
              <p role="alert">
                Chọn thời gian nhắc ngắn hơn thời lượng công việc.
              </p>
            )}
            <p className="tre-muted">
              Nhân viên nhận lời nhắc trong ứng dụng nếu chưa gửi duyệt. Người
              giao nhận thông báo hoàn thành sau khi quản lý duyệt nếu bật công
              tắc.
            </p>
          </section>
        </div>
      </Form>
      <Modal
        open={taskDialog}
        onClose={() => setTaskDialog(false)}
        title={editingItem === null ? "Thêm công việc" : "Sửa công việc"}
        description={null}
        className="task-item-modal"
        overlayClassName="task-item-overlay"
        initialFocusRef={taskName}
        wide
      >
        <Form
          label="Lưu"
          footer={
            <Button variant="secondary" onClick={() => setTaskDialog(false)}>
              Quay lại
            </Button>
          }
          onSubmit={async (data) => {
            const value = taskDraft.trim();
            if (!value) throw new Error("Nhập tên công việc.");
            if (editingItem === null && items.length >= 30) {
              throw new Error("Checklist tối đa 30 công việc.");
            }
            if (
              items.some(
                (item, i) => i !== editingItem && item.trim() === value,
              )
            ) {
              throw new Error("Tên công việc đã có trong cấu hình.");
            }
            if (kind === "single")
              setDescription(String(data.get("taskDetails") ?? ""));
            setPhotos(
              data.has("requirePhoto")
                ? {
                    require_photo: true,
                    min_photos: Number(data.get("minPhotos")),
                    camera_only: data.get("photoSource") === "camera",
                  }
                : noPhotos,
            );
            setItems(
              editingItem === null
                ? [...items, value]
                : items.map((item, i) => (i === editingItem ? value : item)),
            );
            setTaskDialog(false);
          }}
        >
          <label className="tre-field">
            <span>
              Tên công việc <em>*</em>
            </span>
            <input
              ref={taskName}
              aria-label="Tên công việc"
              placeholder="Nhập tên công việc"
              value={taskDraft}
              maxLength={200}
              onChange={(event) => setTaskDraft(event.target.value)}
              required
            />
          </label>
          <label className="tre-field">
            <span>Nội dung công việc</span>
            <textarea
              name="taskDetails"
              maxLength={2000}
              disabled={kind === "checklist"}
              defaultValue={kind === "single" ? description : ""}
              placeholder={
                kind === "checklist"
                  ? "Nhập mô tả chung cho checklist ở cấu hình."
                  : "Nhập nội dung công việc"
              }
            />
          </label>
          <PhotoFields settings={photos} checklist={kind === "checklist"} />
        </Form>
      </Modal>
      <Modal
        open={!!dialog}
        onClose={() => setDialog(null)}
        title={dialog === "templates" ? "Mẫu công việc" : "Ví dụ kiểu hiển thị"}
      >
        {dialog === "templates" ? (
          <div className="tre-templates">
            {[
              {
                name: "Mở ca",
                items: [
                  "Kiểm tra khu vực làm việc",
                  "Kiểm tra dụng cụ đầu ca",
                  "Vệ sinh quầy trước khi phục vụ",
                ],
              },
              {
                name: "Đóng ca",
                items: [
                  "Vệ sinh dụng cụ và mặt quầy",
                  "Kiểm tra thiết bị trước khi đóng cửa",
                  "Bàn giao tình trạng khu vực làm việc",
                ],
              },
            ].map((t) => (
              <Button
                variant="secondary"
                key={t.name}
                onClick={() => {
                  setTitle(t.name);
                  setPhotos(noPhotos);
                  setDescription("");
                  setItems(t.items);
                  setKind("checklist");
                  setDialog(null);
                }}
              >
                {t.name}
              </Button>
            ))}
          </div>
        ) : (
          <p>
            Việc riêng lẻ có một mục cần thực hiện. Checklist gom nhiều mục vào
            cùng một công việc.
          </p>
        )}
      </Modal>
    </div>
  );
}
