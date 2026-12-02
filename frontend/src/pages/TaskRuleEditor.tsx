import { useId, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronDown,
  Home,
  Headset,
  CheckSquare,
  ListChecks,
  Plus,
  Trash2,
  Info,
  List,
} from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import type { Employee, TaskRule } from "../types";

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
export function TaskRuleEditor({
  initial,
  saved,
  onBusy,
  close,
}: {
  initial: TaskRule | null;
  saved: () => Promise<void>;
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
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [weekdays, setWeekdays] = useState(
    initial?.weekdays || [0, 1, 2, 3, 4, 5, 6],
  );
  const [time, setTime] = useState(initial?.run_time || "08:00");
  const [minutes, setMinutes] = useState(initial?.due_minutes || 60);
  const [dialog, setDialog] = useState<"example" | "templates" | "help" | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const candidates = useQuery({
    queryKey: ["rule-recipients", me.branch.id, search, page],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?active=true&has_account=true&purpose=tasks.automation&page_size=30&page=${page}&q=${encodeURIComponent(search)}`,
      ),
  });
  const name =
    candidates.data?.items.find((e) => e.id === employee)?.name ||
    (employee === initial?.employee_id ? initial?.name : "") ||
    "Chọn nhân viên";
  const endMinutes =
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + minutes;
  const end = `${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}${endMinutes >= 1440 ? " ngày sau" : ""}`;
  const locked = (label: string, checked = false) => (
    <label className="tre-switch-row">
      <span>
        {label}
        <small>Chưa hỗ trợ trong quy tắc tự động</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled
        readOnly
      />
    </label>
  );
  return (
    <div className="task-rule-editor">
      <header className="tre-header">
        <button
          type="button"
          aria-label="Quay lại"
          disabled={busy}
          onClick={close}
        >
          <ChevronLeft />
        </button>
        <h1>
          {initial
            ? "Sửa cấu hình giao việc"
            : "Thêm cấu hình giao việc tự động"}
        </h1>
        <button
          type="button"
          aria-label="Hướng dẫn giao việc tự động"
          onClick={() => setDialog("help")}
        >
          <Headset />
        </button>
        <Link
          to="/app"
          aria-label="Về trang chủ"
          onClick={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <Home />
        </Link>
      </header>
      <Form
        label="Lưu"
        disabled={!employee || !candidates.data || !!candidates.error}
        footer={
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => setDialog("templates")}
          >
            <List size={18} /> Mẫu công việc
          </Button>
        }
        onSubmit={async (data) => {
          if (title.trim().length < 3)
            throw new Error("Tên cấu hình cần ít nhất 3 ký tự.");
          if (
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
            !Number.isInteger(minutes) ||
            minutes < 1 ||
            minutes > 1440
          )
            throw new Error(
              "Chọn giờ giao hợp lệ và hạn hoàn thành từ 1 đến 1440 phút.",
            );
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
            await api(
              `/task-rules${initial ? `/${initial.id}` : ""}`,
              initial ? "PUT" : "POST",
              {
                employee_id: employee,
                title: title.trim(),
                description: String(data.get("description") || ""),
                checklist: list,
                weekdays,
                run_time: time,
                due_minutes: minutes,
                ...(initial
                  ? {
                      version: initial.version,
                      active: data.get("active") === "on",
                    }
                  : {}),
              },
            );
            await saved();
          } finally {
            setBusy(false);
            onBusy(false);
          }
        }}
      >
        <section className="tre-section tre-content">
          <h2>1. Nội dung</h2>
          <label className="tre-field">
            <span>
              Tên cấu hình <em>*</em>
            </span>
            <input
              aria-label="Tên cấu hình"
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
                <label>
                  <span className="sr-only">Công việc {i + 1}</span>
                  <input
                    maxLength={200}
                    required
                    value={item}
                    onChange={(e) =>
                      setItems(
                        items.map((v, n) => (n === i ? e.target.value : v)),
                      )
                    }
                    placeholder={`Công việc ${i + 1}`}
                  />
                </label>
                <button
                  type="button"
                  aria-label={`Xóa công việc ${i + 1}`}
                  onClick={() => setItems(items.filter((_, n) => n !== i))}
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
              onClick={() => setItems([...items, ""])}
            >
              <Plus size={19} /> Thêm công việc
            </button>
          </div>
          <label className="tre-field">
            <span>Mô tả</span>
            <textarea
              name="description"
              maxLength={2000}
              defaultValue={initial?.description}
            />
          </label>
          <strong>Độ ưu tiên</strong>
          <div className="tre-priority">
            {["Thấp", "Trung bình", "Cao", "Khẩn cấp"].map((p, i) => (
              <button type="button" key={p} disabled aria-pressed={i === 1}>
                {p}
              </button>
            ))}
          </div>
          <small className="tre-muted">
            Quy tắc hiện tạo việc ở mức Trung bình.
          </small>
        </section>
        <section className="tre-section tre-target">
          <h2>2. Đối tượng áp dụng</h2>
          <Picker label="Chi nhánh" value={me.branch.name}>
            <p>
              Áp dụng cho cơ sở đang làm việc. Đổi cơ sở từ tài khoản trước khi
              tạo cấu hình.
            </p>
          </Picker>
          <Picker label="Giao việc theo" value="Theo nhân viên">
            <p>
              Mỗi cấu hình giao cho một nhân viên đang hoạt động, có tài khoản
              tại cơ sở.
            </p>
          </Picker>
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
                      onChange={() => setEmployee(e.id)}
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
            <Info size={18} /> Nhân viên được chọn hoàn thành checklist rồi gửi
            quản lý khác duyệt.
          </p>
        </section>
        <section className="tre-section tre-schedule">
          <h2>3. Đặt lịch</h2>
          <Picker
            label="Chu kỳ áp dụng *"
            value={weekdays.length === 7 ? "Hằng ngày" : "Theo ngày trong tuần"}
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
          <p className="tre-muted">
            Bắt đầu từ lượt sắp tới sau khi lưu. Tạm dừng cấu hình khi không còn
            áp dụng.
          </p>
          <Picker
            label="Khoảng thời gian áp dụng"
            value="Đến khi tạm dừng cấu hình"
          >
            <p>
              Hiện chưa đặt ngày bắt đầu/kết thúc riêng. Cấu hình chạy từ lượt
              sắp tới; có thể tắt bằng Sửa cấu hình.
            </p>
          </Picker>
          {locked("Lặp lại nhiều lần trong ngày")}
          <Picker
            label="Khung giờ phải hoàn thành công việc *"
            value={`${time} → ${end}`}
          >
            <label className="tre-field">
              <span>Giờ giao việc (Việt Nam)</span>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label className="tre-field">
              <span>Hoàn thành sau (phút)</span>
              <input
                type="number"
                required
                min={1}
                max={1440}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
              />
            </label>
          </Picker>
          <p className="tre-note">
            <Info size={18} /> Mỗi ngày được chọn sinh một công việc. Lượt đã
            quá hạn được bỏ qua, không tạo bù hàng loạt.
          </p>
          <p className="tre-muted">
            Quá hạn được ghi nhận trên công việc; hoàn thành vẫn theo luồng gửi
            kiểm tra và duyệt hiện có.
          </p>
          {locked("Phạt hoàn thành muộn")}
          {locked("Phạt không hoàn thành")}
          {locked("Chỉ giao việc khi có chấm công")}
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
        <section className="tre-section tre-notify">
          <h2>4. Thông báo</h2>
          {locked("Gửi thông báo khi nhân viên hoàn thành công việc")}
          <Picker label="Nhắc trước khi hết hạn" value="Không nhắc">
            <p>Quy tắc tự động chưa hỗ trợ nhắc trước hạn.</p>
          </Picker>
          <p className="tre-muted">
            Thông báo giao việc trong ứng dụng giữ theo luồng hiện có.
          </p>
        </section>
      </Form>
      <Modal
        open={!!dialog}
        onClose={() => setDialog(null)}
        title={
          dialog === "help"
            ? "Giao việc tự động"
            : dialog === "templates"
              ? "Mẫu công việc"
              : "Ví dụ kiểu hiển thị"
        }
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
            {dialog === "help"
              ? "Chọn công việc, nhân viên và lịch giao. Lưu sẽ bật cấu hình; việc chỉ được sinh khi tới lượt. Các tùy chọn chưa hỗ trợ không ảnh hưởng công hoặc lương."
              : "Việc riêng lẻ: Kiểm tra dụng cụ đầu ca. Checklist: Mở ca gồm kiểm tra dụng cụ, vệ sinh quầy và chuẩn bị khu vực phục vụ."}
          </p>
        )}
      </Modal>
    </div>
  );
}
