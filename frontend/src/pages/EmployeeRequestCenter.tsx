import { CalendarField } from "../CalendarField";
import { EmployeeBackButton } from "../EmployeeBackButton";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Baby,
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  Clock3,
  DoorOpen,
  FileClock,
  Filter,
  Fingerprint,
  HandHelping,
  Home,
  LogOut,
  Plus,
  Repeat2,
  Smartphone,
  UserRoundPen,
  WalletCards,
} from "lucide-react";
import { api, sendEmployeeRequest } from "../api";
import { useWorkspace } from "../workspace";
import type { OwnShift } from "../types";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "../components";
import { date, clock, dayKey } from "../time";
import { LeaveDayPicker } from "../LeaveDayPicker";

type RequestItem = {
  id: string;
  kind: string;
  title: string;
  status: string;
  summary: string;
  reason: string;
  created_at: string;
  href: string;
};
type Category = {
  id: string;
  title: string;
  detail: string;
  icon: typeof Clock3;
  group: string;
  tone: "blue" | "amber" | "violet" | "green" | "neutral";
  href?: string;
  serviceKind?: string;
  leaveMode?: "shift" | "day" | "maternity";
};
type LeaveType = { id: string; name: string; active: boolean };

const categories: Category[] = [
  {
    id: "correction",
    title: "Bổ sung / sửa công",
    detail: "Khai báo giờ đã làm để quản lý kiểm tra",
    icon: Fingerprint,
    group: "Chấm công",
    tone: "blue",
    href: "/attendance?tab=requests&create=1&center=1",
  },
  {
    id: "late_arrival",
    title: "Xin đi muộn",
    detail: "Báo ngày và giờ dự kiến đến",
    icon: Clock3,
    group: "Chấm công",
    tone: "amber",
    serviceKind: "late_arrival",
  },
  {
    id: "early_departure",
    title: "Xin về sớm",
    detail: "Báo ngày và giờ dự kiến rời ca",
    icon: LogOut,
    group: "Chấm công",
    tone: "amber",
    serviceKind: "early_departure",
  },
  {
    id: "leave_workplace",
    title: "Xin phép ra ngoài",
    detail: "Chọn khoảng thời gian cần ra ngoài",
    icon: DoorOpen,
    group: "Chấm công",
    tone: "amber",
    serviceKind: "leave_workplace",
  },
  {
    id: "swap",
    title: "Đổi ca",
    detail: "Chọn ca của bạn và ca muốn đổi",
    icon: ArrowLeftRight,
    group: "Lịch làm việc",
    tone: "blue",
    href: "/swaps",
  },
  {
    id: "shift_cover",
    title: "Nhờ làm thay",
    detail: "Gửi ngày, ca và người bạn muốn nhờ",
    icon: HandHelping,
    group: "Lịch làm việc",
    tone: "blue",
    serviceKind: "shift_cover",
  },
  {
    id: "shift_rotation",
    title: "Xoay ca",
    detail: "Đề nghị thay đổi ca để quản lý xem xét",
    icon: Repeat2,
    group: "Lịch làm việc",
    tone: "blue",
    serviceKind: "shift_rotation",
  },
  {
    id: "leave_shift",
    title: "Xin nghỉ ca",
    detail: "Chọn một ca đã được phân công",
    icon: CalendarDays,
    group: "Nghỉ phép",
    tone: "violet",
    leaveMode: "shift",
  },
  {
    id: "leave_day",
    title: "Xin nghỉ ngày",
    detail: "Chọn một hoặc nhiều ngày nghỉ",
    icon: CalendarPlus,
    group: "Nghỉ phép",
    tone: "violet",
    leaveMode: "day",
  },
  {
    id: "maternity",
    title: "Nghỉ thai sản",
    detail: "Gửi khoảng nghỉ theo loại nghỉ của cơ sở",
    icon: Baby,
    group: "Nghỉ phép",
    tone: "violet",
    leaveMode: "maternity",
  },
  {
    id: "position_review",
    title: "Đề nghị thay đổi chức vụ",
    detail: "Gửi chức vụ mong muốn và lý do",
    icon: UserRoundPen,
    group: "Thu nhập & hồ sơ",
    tone: "green",
    href: "/employee/requests?create=position_review&center=1",
  },
  {
    id: "salary_review",
    title: "Đề nghị điều chỉnh lương",
    detail: "Gửi đề xuất để chủ cơ sở xem xét",
    icon: WalletCards,
    group: "Thu nhập & hồ sơ",
    tone: "green",
    href: "/employee/requests?create=salary_review&center=1",
  },
  {
    id: "advance",
    title: "Tạm ứng lương",
    detail: "Gửi số tiền và lý do để chủ cơ sở xem xét",
    icon: WalletCards,
    group: "Thu nhập & hồ sơ",
    tone: "green",
    href: "/employee/requests?create=advance&center=1",
  },
  {
    id: "feedback",
    title: "Góp ý / báo lỗi",
    detail: "Gửi phản hồi riêng cho cơ sở",
    icon: FileClock,
    group: "Thu nhập & hồ sơ",
    tone: "neutral",
    href: "/employee/requests?create=feedback&center=1",
  },
  {
    id: "profile",
    title: "Cập nhật hồ sơ",
    detail: "Đề nghị chỉnh tên hồ sơ nhân viên",
    icon: UserRoundPen,
    group: "Thu nhập & hồ sơ",
    tone: "neutral",
    href: "/profiles?create=1&center=1",
  },
  {
    id: "device",
    title: "Thiết bị chấm công",
    detail: "Kiểm tra Wi-Fi và thiết lập thiết bị",
    icon: Smartphone,
    group: "Thu nhập & hồ sơ",
    tone: "neutral",
    href: "/employee/account?view=permissions",
  },
];

const filterOptions = [
  { value: "all", label: "Tất cả loại yêu cầu" },
  ...categories
    .filter((item) => !item.leaveMode && item.id !== "device")
    .map((item) => ({
      value: item.id === "correction" ? "attendance_correction" : item.id,
      label: item.title,
    })),
  { value: "leave", label: "Nghỉ phép" },
];

const statusLabels: Record<string, string> = {
  pending: "Chờ phê duyệt",
  awaiting_recipient: "Chờ người nhận",
  awaiting_manager: "Chờ quản lý",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};

function displaySummary(value: string) {
  const [start, end] = value.split(" → ");
  if (end && Date.parse(start) && Date.parse(end)) {
    return `${date(start)} · ${clock(start)}–${clock(end)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return date(value + "T00:00:00+07:00");
  }
  return value;
}

export function EmployeeRequestCenter() {
  const { me } = useWorkspace();
  const [filter, setFilter] = useState("pending");
  const [kindFilter, setKindFilter] = useState("all");
  const [filterSheet, setFilterSheet] = useState<
    "both" | "kind" | "status" | null
  >(null);
  const [choosing, setChoosing] = useState(false);
  const [selected, setSelected] = useState<Category | null>(null);
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: [
      "employee-request-center",
      me.branch.id,
      kindFilter,
      filter,
      page,
    ],
    queryFn: () =>
      api<{ items: RequestItem[]; has_more: boolean }>(
        `/mobile/my-requests?${new URLSearchParams({
          kind: kindFilter,
          status: filter,
          page: String(page),
        })}`,
      ),
    refetchInterval: 15000,
  });
  const rows = query.data?.items || [];
  const groups = [...new Set(categories.map((item) => item.group))];
  return (
    <div className="hrm-page hrm-request-center">
      <header className="hrm-request-header">
        <EmployeeBackButton />
        <h1>Trung tâm yêu cầu</h1>
        <Link to="/employee" aria-label="Trang chủ">
          <Home size={21} />
        </Link>
      </header>
      <nav className="hrm-request-filters" aria-label="Lọc yêu cầu">
        <button
          type="button"
          aria-label="Bộ lọc"
          onClick={() => setFilterSheet("both")}
        >
          <Filter size={19} />
        </button>
        <button type="button" onClick={() => setFilterSheet("kind")}>
          {filterOptions.find((item) => item.value === kindFilter)?.label}
        </button>
        <button type="button" onClick={() => setFilterSheet("status")}>
          {filter === "all" ? "Tất cả" : statusLabels[filter]}
        </button>
      </nav>
      <div className="hrm-request-results">
        {query.isLoading ? (
          <Loading label="Đang tải yêu cầu của bạn…" />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : !rows.length ? (
          <Empty
            title={
              filter === "pending"
                ? "Không có yêu cầu đang chờ"
                : "Không có yêu cầu phù hợp"
            }
            description="Yêu cầu mới và trạng thái xử lý sẽ hiển thị tại đây."
          />
        ) : (
          <section className="hrm-request-list" aria-label="Yêu cầu đã gửi">
            {rows.map((item) => (
              <article className="hrm-request-card" key={item.id}>
                <span
                  className={`hrm-request-card-icon ${categoryTone(item.kind)}`}
                >
                  {categoryIcon(item.kind)}
                </span>
                <div className="hrm-request-card-content">
                  <div className="hrm-request-card-heading">
                    <h2>{item.title}</h2>
                    <Badge
                      tone={
                        item.status === "approved"
                          ? "green"
                          : item.status === "pending" ||
                              item.status.startsWith("awaiting")
                            ? "amber"
                            : ""
                      }
                    >
                      {statusLabels[item.status] || item.status}
                    </Badge>
                  </div>
                  <p className="hrm-request-card-summary">
                    {displaySummary(item.summary)}
                  </p>
                  <p className="hrm-request-card-reason">{item.reason}</p>
                  <small>
                    Gửi {date(item.created_at)} · {clock(item.created_at)}
                  </small>
                  <Link to={item.href} className="hrm-request-detail-link">
                    Xem chi tiết <ChevronRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}
        {query.data && (page > 1 || query.data.has_more) && (
          <nav className="page-navigation" aria-label="Phân trang yêu cầu">
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </Button>
            <span aria-live="polite">Trang {page}</span>
            <Button
              variant="secondary"
              disabled={!query.data.has_more}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </Button>
          </nav>
        )}
      </div>
      <div className="hrm-request-create-bar">
        <Button onClick={() => setChoosing(true)}>
          <Plus size={20} /> Tạo yêu cầu
        </Button>
      </div>
      <Modal
        open={filterSheet !== null}
        title="Bộ lọc"
        className="hrm-request-sheet"
        onClose={() => setFilterSheet(null)}
      >
        {filterSheet && (
          <form
            className="hrm-request-filter-form"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              const kind = values.get("kind");
              const status = values.get("status");
              if (typeof kind === "string") setKindFilter(kind);
              if (typeof status === "string") setFilter(status);
              setPage(1);
              setFilterSheet(null);
            }}
          >
            {filterSheet !== "status" && (
              <fieldset>
                <legend>Chọn loại yêu cầu</legend>
                {filterSheet === "kind" ? (
                  <div className="hrm-request-kind-options">
                    {filterOptions.map(({ value, label }) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name="kind"
                          value={value}
                          defaultChecked={value === kindFilter}
                        />{" "}
                        {label}
                      </label>
                    ))}
                  </div>
                ) : (
                  <select
                    name="kind"
                    aria-label="Chọn loại yêu cầu"
                    defaultValue={kindFilter}
                  >
                    {filterOptions.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </fieldset>
            )}
            {filterSheet !== "kind" && (
              <Field label="Chọn trạng thái">
                <select name="status" defaultValue={filter}>
                  <option value="pending">Chờ phê duyệt</option>
                  <option value="approved">Đã duyệt</option>
                  <option value="rejected">Từ chối</option>
                  <option value="cancelled">Đã hủy</option>
                  <option value="all">Tất cả</option>
                </select>
              </Field>
            )}
            <Button type="submit">Áp dụng</Button>
          </form>
        )}
      </Modal>
      <Modal
        open={choosing}
        title="Tạo yêu cầu"
        className="hrm-request-sheet"
        onClose={() => setChoosing(false)}
      >
        <div className="hrm-request-category-list">
          {groups.map((group) => (
            <section className="hrm-request-category-group" key={group}>
              <div>
                {categories
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const content = (
                      <>
                        <span
                          className={`hrm-request-category-icon ${item.tone}`}
                        >
                          <Icon size={22} />
                        </span>
                        <span className="hrm-request-category-copy">
                          <strong>{item.title}</strong>
                        </span>
                        <ChevronRight size={19} />
                      </>
                    );
                    return item.href ? (
                      <Link
                        key={item.id}
                        to={item.href}
                        onClick={() => setChoosing(false)}
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => {
                          setChoosing(false);
                          setSelected(item);
                        }}
                      >
                        {content}
                      </button>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>
      </Modal>
      {selected?.serviceKind && (
        <Modal
          open
          title={selected.title}
          description={me.branch.name + " · " + serviceDescription(selected.serviceKind)}
          onClose={() => setSelected(null)}
        >
          <Form
            label="Gửi để chủ cơ sở duyệt"
            onSubmit={async (form) => {
              const details: Record<string, string> = {
                day: String(form.get("day")),
              };
              if (
                ["late_arrival", "early_departure"].includes(
                  selected.serviceKind!,
                )
              ) {
                details.time = String(form.get("time"));
              } else if (selected.serviceKind === "leave_workplace") {
                details.start_time = String(form.get("start_time"));
                details.end_time = String(form.get("end_time"));
              } else {
                details.shift = String(form.get("shift"));
                const colleague = String(form.get("colleague") || "").trim();
                if (colleague) details.colleague = colleague;
              }
              await sendEmployeeRequest(me.branch.id, {
                kind: selected.serviceKind,
                reason: form.get("reason"),
                details,
                client_key: crypto.randomUUID(),
              });
              setSelected(null);
              setFilter("all");
              await query.refetch();
            }}
          >
            <RequestDetailsFields category={selected} />
            <Field label="Lý do / ghi chú">
              <textarea
                name="reason"
                minLength={10}
                maxLength={1000}
                required
              />
            </Field>
            <p className="hrm-request-form-note">
              Gửi yêu cầu chưa làm thay đổi giờ công hoặc lịch đã công bố. Chỉ
              quản lý mới có thể xem xét và phản hồi.
            </p>
          </Form>
        </Modal>
      )}
      {selected?.leaveMode && (
        <LeaveRequestDialog
          category={selected}
          onClose={() => setSelected(null)}
          onCreated={async () => {
            setSelected(null);
            setFilter("all");
            await query.refetch();
          }}
        />
      )}
    </div>
  );
}

function RequestDetailsFields({ category }: { category: Category }) {
  const today = dayKey(new Date().toISOString());
  return (
    <>
      <Field label="Ngày áp dụng">
        <CalendarField name="day" type="date" min={today} required />
      </Field>
      {category.serviceKind === "late_arrival" && (
        <Field label="Giờ dự kiến đến">
          <CalendarField name="time" type="time" required />
        </Field>
      )}
      {category.serviceKind === "early_departure" && (
        <Field label="Giờ dự kiến rời ca">
          <CalendarField name="time" type="time" required />
        </Field>
      )}
      {category.serviceKind === "leave_workplace" && (
        <div className="form-grid">
          <Field label="Từ giờ">
            <CalendarField name="start_time" type="time" required />
          </Field>
          <Field label="Đến giờ">
            <CalendarField name="end_time" type="time" required />
          </Field>
        </div>
      )}
      {category.serviceKind === "shift_cover" && (
        <>
          <Field label="Ca cần nhờ làm thay">
            <input name="shift" maxLength={120} required />
          </Field>
          <Field label="Người muốn nhờ (không bắt buộc)">
            <input name="colleague" maxLength={120} />
          </Field>
        </>
      )}
      {category.serviceKind === "shift_rotation" && (
        <Field label="Ca / khung giờ muốn đổi">
          <input name="shift" maxLength={120} required />
        </Field>
      )}
    </>
  );
}

function LeaveRequestDialog({
  category,
  onClose,
  onCreated,
}: {
  category: Category;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const types = useQuery({
    queryKey: ["leave-types", me.branch.id],
    queryFn: () => api<LeaveType[]>("/leave-types"),
  });
  const schedule = useQuery({
    queryKey: ["employee-home-schedule", me.branch.id],
    queryFn: () => api<OwnShift[]>("/me/schedule"),
    enabled: category.leaveMode === "shift",
  });
  const availableTypes =
    types.data?.filter((type) => {
      if (!type.active) return false;
      if (category.leaveMode === "maternity")
        return /thai\s*sản|thai sản/i.test(type.name);
      return true;
    }) || [];
  const upcomingShifts = (schedule.data || []).filter(
    (item) => Date.parse(item.shift.start_at) > Date.now(),
  );
  const noMaternityType =
    category.leaveMode === "maternity" &&
    !!types.data &&
    availableTypes.length === 0;
  return (
    <Modal
      open
      title={category.title}
      description={
        category.leaveMode === "shift"
          ? "Chọn ca đã được phân công và loại nghỉ của cơ sở."
          : "Chọn loại nghỉ và khoảng ngày theo quy định của cơ sở."
      }
      onClose={onClose}
    >
      {types.isLoading ||
      (category.leaveMode === "shift" && schedule.isLoading) ? (
        <Loading label="Đang tải ca và loại nghỉ…" />
      ) : types.error ? (
        <ErrorBox error={types.error} retry={() => void types.refetch()} />
      ) : category.leaveMode === "shift" && schedule.error ? (
        <ErrorBox
          error={schedule.error}
          retry={() => void schedule.refetch()}
        />
      ) : !availableTypes.length ? (
        <Empty
          title={
            noMaternityType
              ? "Cơ sở chưa cấu hình loại nghỉ thai sản"
              : "Chưa có loại nghỉ đang áp dụng"
          }
          description="Liên hệ chủ cơ sở để kiểm tra danh mục loại nghỉ trước khi gửi."
        />
      ) : (
        <Form
          label="Gửi yêu cầu nghỉ"
          onSubmit={async (form) => {
            const typeId = String(form.get("type"));
            const reason = String(form.get("reason"));
            if (category.leaveMode === "shift") {
              const assignmentId = String(form.get("assignment"));
              const shift = upcomingShifts.find(
                (item) => item.assignment_id === assignmentId,
              );
              if (!shift) throw new Error("Chọn ca đã được phân công.");
              await api("/leave-requests", "POST", {
                type_id: typeId,
                start_at: shift.shift.start_at,
                end_at: shift.shift.end_at,
                reason,
              });
            } else {
              const intervals = JSON.parse(
                String(form.get("intervals") || "[]"),
              );
              if (!intervals.length)
                throw new Error("Chọn ngày nghỉ trên lịch trước khi gửi.");
              await api("/leave-requests/batch", "POST", {
                type_id: typeId,
                reason,
                intervals,
              });
            }
            await onCreated();
          }}
        >
          <Field label="Loại nghỉ">
            <select name="type" defaultValue="" required>
              <option value="" disabled>
                Chọn loại nghỉ
              </option>
              {availableTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </Field>
          {category.leaveMode === "shift" ? (
            <Field label="Ca đã được phân công">
              <select name="assignment" defaultValue="" required>
                <option value="" disabled>
                  Chọn ca làm việc
                </option>
                {upcomingShifts.map((item) => (
                  <option key={item.assignment_id} value={item.assignment_id}>
                    {item.shift.label} · {date(item.shift.start_at)} ·{" "}
                    {clock(item.shift.start_at)}–{clock(item.shift.end_at)}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <LeaveDayPicker />
          )}
          <Field label="Lý do">
            <textarea name="reason" required minLength={3} maxLength={500} />
          </Field>
          <p className="hrm-request-form-note">
            Yêu cầu chưa duyệt chưa thay đổi lịch chính thức. Quản lý cần kiểm
            tra trước khi chấp thuận.
          </p>
        </Form>
      )}
    </Modal>
  );
}

function categoryIcon(kind: string) {
  const Icon =
    kind === "attendance_correction"
      ? Fingerprint
      : kind === "swap"
        ? ArrowLeftRight
        : kind === "leave"
          ? CalendarDays
          : kind === "advance" || kind === "salary_review"
            ? WalletCards
            : kind === "feedback"
              ? FileClock
              : kind === "profile"
                ? UserRoundPen
                : kind === "late_arrival" || kind === "early_departure"
                  ? Clock3
                  : kind === "leave_workplace"
                    ? DoorOpen
                    : kind === "shift_cover"
                      ? HandHelping
                      : kind === "shift_rotation"
                        ? Repeat2
                        : FileClock;
  return <Icon size={22} />;
}

function categoryTone(kind: string) {
  const item = categories.find(
    (category) => category.id === kind || category.serviceKind === kind,
  );
  return item?.tone || "blue";
}

function serviceDescription(kind: string) {
  if (kind.startsWith("shift_"))
    return "Chủ cơ sở sẽ xem xét. Gửi yêu cầu chưa tự thay đổi ca đã công bố.";
  return "Chủ cơ sở sẽ xem xét. Gửi yêu cầu chưa tự thay đổi công đã ghi nhận.";
}
