import { CalendarField } from "../CalendarField";
import { BranchFilter } from "../BranchFilter";
import "./payroll-table.css";
import {
  Pencil,
  Trash2,
  MoreHorizontal,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PayrollActions } from "./PayrollActions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import type { Employee } from "../types";
import { useWorkspace } from "../workspace";
import {
  Badge,
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { currentMonth, localInput, toISO, hours, date, clock } from "../time";

type PaidDelta = {
  applied_vnd?: number;
  remaining_recovery_vnd?: number;
  partial?: boolean;
  paid_vnd?: number;
  remaining_vnd?: number;
  source_month: string;
  target?: string;
  day: string;
  seconds: number;
  rate: number;
  old_seconds: number;
  old_rate: number;
  delta_vnd: number;
  revised_vnd: number;
  reason: string;
};
type Payslip = {
  original_vnd?: number;
  paid_changes?: PaidDelta[];
  reopened?: boolean;
  department_name?: string | null;
  level_name?: string | null;
  employment_status?: string;
  id: string;
  employee_id: string;
  name: string;
  month: string;
  version: number;
  status: "draft" | "approved";
  delivery_status?: "sent" | "confirmed" | "cancelled" | null;
  total_vnd: number;
  paid_vnd: number;
  remaining_vnd: number;
  payment_note?: string;
  payment_due?: boolean;
  snapshot: {
    carry?: PaidDelta[];
    recovery_limit?: {
      personal?: boolean;
      mode: "percent" | "fixed";
      value: number;
      base_vnd: number;
      limit_vnd: number;
    };
    recovery_left_vnd?: number;
    recovery_vnd?: number;
    period_start?: string;
    period_end?: string;
    rounding_vnd?: number;
    night_tax_classification?: string;
    base_vnd?: number;
    credits_vnd?: number;
    deductions_vnd?: number;
    statutory_vnd?: number;
    work_sync_error?: string;
    statutory_confirmed?: boolean;
    employer_insurance_vnd?: number;
    employer_union_vnd?: number;
    formula?: string;
    adjustments?: {
      id: string;
      kind: string;
      reference: string;
      reason: string;
      amount_vnd: number;
      employer_vnd: number;
    }[];
    seconds: number;
    days: {
      day: string;
      seconds: number;
      sources?: string[];
      overtime_segments?: { seconds: number }[];
      hourly_vnd: number | null;
      monthly_vnd?: number;
      factor_policy?: { version: number; config: { multiplier: string } };
      standard_policy?: {
        version: number;
        config: { days: string; hours: string };
      };
      amount_vnd: number;
    }[];
  };
};
type Payment = {
  cancelled?: boolean;
  id: string;
  amount_vnd: number;
  method: string;
  reference: string;
  reason: string;
  paid_at: string;
};
type Rate = {
  locked?: boolean;
  id: string;
  effective_day: string;
  hourly_vnd: number | null;
  monthly_vnd?: number | null;
  reason: string;
};
const money = (n: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);

export function PayrollPage({
  outstanding = false,
}: {
  outstanding?: boolean;
}) {
  const { me } = useWorkspace();
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filters, setFilters] = useState({ name: "", status: "all" });
  const [advanced, setAdvanced] = useState(false);
  const advancedId = useId();
  const advancedFilter = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!advanced) return;
    function dismiss(event: PointerEvent) {
      if (!advancedFilter.current?.contains(event.target as Node))
        setAdvanced(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [advanced]);
  const [upgrade, setUpgrade] = useState(false);
  const access = useQuery({
    queryKey: ["payroll-access"],
    queryFn: () =>
      api<{ enabled: boolean; plan_name: string }>("/payroll/access"),
    enabled: me.role === "owner",
  });
  const startCalculation = () => {
    if (access.data?.enabled) setPicker(true);
    else if (access.data) setUpgrade(true);
  };
  const [displaySettings, setDisplaySettings] = useState(false);
  const [hiddenColumns, setHiddenColumns] = useState<number[]>([]);

  const [rateChange, setRateChange] = useState<{
    rate: Rate;
    action: "revise" | "remove";
  } | null>(null);
  const removing = rateChange?.action === "remove";
  function resetRateForm() {
    setRateChange(null);
    setBasis("hourly");
  }
  const [rateNotice, setRateNotice] = useState("");
  const [basis, setBasis] = useState("hourly");
  const client = useQueryClient();
  const [month, setMonth] = useState(
      new URLSearchParams(window.location.search).get("month") ||
        currentMonth(me.branch.demo && outstanding),
    ),
    [page, setPage] = useState(1);
  const calculationOpened = useRef(false);
  useEffect(() => {
    if (
      !access.data ||
      calculationOpened.current ||
      new URLSearchParams(window.location.search).get("calculate") !== "1"
    )
      return;
    calculationOpened.current = true;
    if (access.data.enabled) setPicker(true);
    else setUpgrade(true);
  }, [access.data]);
  const [picker, setPicker] = useState(false),
    [search, setSearch] = useState(""),
    [employeePage, setEmployeePage] = useState(1),
    [selected, setSelected] = useState<Pick<Employee, "name" | "id"> | null>(
      null,
    );
  const [adjusting, setAdjusting] = useState<Payslip | null>(null);
  const [reopening, setReopening] = useState<Payslip | null>(null);
  const [editingHours, setEditingHours] = useState<Payslip | null>(null);
  const [openedSlip, setDetail] = useState<Payslip | null>(null),
    [approving, setApproving] = useState<Payslip | null>(null),
    [regenerating, setRegenerating] = useState<Payslip | null>(null);
  const [payment, setPayment] = useState<{ item: Payslip; key: string } | null>(
    null,
  );
  const list = useQuery({
    queryKey: ["payroll", month, page, outstanding, filters],
    queryFn: () =>
      api<{ items: Payslip[]; total: number }>(
        `/payroll${outstanding ? "/outstanding" : ""}?month=${month}&page=${page}&q=${encodeURIComponent(filters.name)}${!outstanding ? `&status=${filters.status}` : ""}`,
      ),
    enabled: !!month,
    refetchInterval:
      me.role === "owner" &&
      !outstanding &&
      filters.status !== "approved" &&
      access.data?.enabled
        ? 15000
        : false,
  });
  const detail =
    openedSlip &&
    (list.data?.items.find((row) => row.id === openedSlip.id) ?? openedSlip);
  const staff = useQuery({
    queryKey: ["payroll-employees", search, employeePage],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?q=${encodeURIComponent(search)}&page=${employeePage}&page_size=30`,
      ),
    enabled: picker && me.role === "owner",
  });
  const rates = useQuery({
    queryKey: ["wage-rates", selected?.id],
    queryFn: () => api<Rate[]>(`/payroll/rates?employee_id=${selected!.id}`),
    enabled: !!selected,
  });
  const payments = useQuery({
    queryKey: ["payroll-payments", detail?.id],
    queryFn: () => api<Payment[]>(`/payroll/${detail!.id}/payments`),
    enabled: !!detail,
  });
  const reload = () =>
    client.invalidateQueries({
      predicate: (q) =>
        [
          "payroll",
          "wage-rates",
          "payroll-payments",
          "payroll-deliveries",
          "payroll-action-slips",
          "payroll-action-receipts",
        ].includes(String(q.queryKey[0])),
    });
  return (
    <>
      {me.role !== "owner" && (
        <div className="payroll-page-heading">
          <PageHeading eyebrow="" title="Phiếu lương của tôi" description="" />
        </div>
      )}
      {me.role === "owner" && access.error && (
        <ErrorBox error={access.error} retry={() => access.refetch()} />
      )}
      <Modal
        open={upgrade}
        title="Cần nâng cấp gói dịch vụ"
        onClose={() => setUpgrade(false)}
      >
        <p>Tính năng tính lương chưa có trong gói của bạn.</p>
        <div className="payroll-upgrade-card">
          <small>Thông tin gói hiện tại</small>
          <strong>{me.branch.name}</strong>
          <span>
            {access.data?.plan_name || "Gói miễn phí"} · Giới hạn tính năng
          </span>
        </div>
        <div className="payroll-upgrade-footer">
          <Button variant="secondary" onClick={() => setUpgrade(false)}>
            Để sau
          </Button>
          <Link
            className="button"
            to={`/branches/${me.branch.id}/subscription`}
          >
            Nâng cấp gói
          </Link>
        </div>
      </Modal>
      <section
        className={`payroll-workbench payroll-branch ${outstanding ? "payroll-outstanding" : ""}`}
        aria-label={
          !outstanding && me.role === "owner"
            ? "Bảng lương theo chi nhánh"
            : undefined
        }
      >
        <div className="payroll-toolbar">
          <div className="payroll-filters">
            <Field label="Chi nhánh">
              <BranchFilter label="Chi nhánh bảng lương" />
            </Field>
            <Field label="Tháng lương">
              <CalendarField
                aria-label="Tháng lương"
                type="month"
                value={month}
                required
                onChange={(e) => {
                  setMonth(e.target.value);
                  setPage(1);
                  setDetail(null);
                }}
              />
            </Field>
            <Field label="Tìm nhân viên">
              <input
                value={filterName}
                aria-label="Tìm nhân viên"
                maxLength={120}
                placeholder="Tìm nhân viên"
                onChange={(e) => setFilterName(e.target.value)}
              />
            </Field>
            {!outstanding && (
              <div
                className="payroll-advanced-filter"
                ref={advancedFilter}
                onKeyDown={(event) => {
                  if (
                    !advanced ||
                    event.key !== "Escape" ||
                    event.currentTarget.querySelector("select:open")
                  )
                    return;
                  event.stopPropagation();
                  setAdvanced(false);
                  event.currentTarget.querySelector("button")?.focus();
                }}
              >
                <Button
                  variant="secondary"
                  aria-label="Bộ lọc mở rộng"
                  aria-expanded={advanced}
                  aria-controls={advancedId}
                  onClick={() => setAdvanced(!advanced)}
                >
                  <MoreHorizontal size={18} />
                  {filterStatus !== "all" && <span>1</span>}
                </Button>
                <div
                  id={advancedId}
                  className="payroll-extra"
                  hidden={!advanced}
                >
                  <Field label="Trạng thái phiếu">
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="all">Tất cả trạng thái</option>
                      <option value="draft">Bản nháp</option>
                      <option value="approved">Đã chốt</option>
                    </select>
                  </Field>
                </div>
              </div>
            )}
            <Button
              onClick={() => {
                setAdvanced(false);
                setFilters({ name: filterName, status: filterStatus });
                setPage(1);
              }}
            >
              Lọc
            </Button>
            <Button
              variant="secondary"
              aria-label="Đặt lại bộ lọc"
              onClick={() => {
                setAdvanced(false);
                setFilterName("");
                setFilterStatus("all");
                setFilters({ name: "", status: "all" });
                setPage(1);
                void reload();
              }}
            >
              <RotateCcw size={17} />
            </Button>
          </div>
          {me.role === "owner" && (
            <div className="payroll-actions">
              {!outstanding && (
                <Button disabled={!access.data} onClick={startCalculation}>
                  <RefreshCw size={17} /> Tính lại lương
                </Button>
              )}
              <PayrollActions
                key={month}
                month={month}
                reload={reload}
                onDisplay={() => setDisplaySettings(true)}
                onPayment={async (id) => {
                  const rows = await api<{ items: Payslip[] }>(
                    `/payroll?month=${month}&status=approved&page=1`,
                  );
                  let item = rows.items.find((r) => r.id === id);
                  for (let p = 2; !item; p++) {
                    const more = await api<{ items: Payslip[] }>(
                      `/payroll?month=${month}&status=approved&page=${p}`,
                    );
                    item = more.items.find((r) => r.id === id);
                    if (!more.items.length)
                      throw new Error("Phiếu đã thay đổi. Vui lòng tải lại.");
                  }
                  setPayment({ item, key: crypto.randomUUID() });
                }}
              />
            </div>
          )}
        </div>
        {list.isLoading ? (
          <Loading variant="table" label="Đang tải các kỳ lương…" />
        ) : list.error ? (
          <ErrorBox error={list.error} retry={() => void list.refetch()} />
        ) : (
          <div
            className="payroll-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Bảng lương cuộn ngang"
          >
            <table className="payroll-grid">
              <thead>
                <tr>
                  {(outstanding
                    ? [
                        "#",
                        "Nhân viên",
                        "Tổng lương đã chốt",
                        "Đã trả",
                        "Còn phải trả",
                        "Thao tác",
                      ]
                    : [
                        "#",
                        "Nhân viên",
                        "Bộ phận",
                        "Level",
                        "Loại nhân viên",
                        "Lương cơ bản",
                        "Số ca",
                        "Tổng số giờ",
                        "Số giờ thường",
                        "Số giờ tăng ca",
                        "Khoản cộng",
                        "Khấu trừ",
                        "Tổng lương",
                        "Đã trả",
                        "Còn phải trả",
                        "Trạng thái",
                        "Thao tác",
                      ]
                  ).map((h) => (
                    <th
                      key={h}
                      title={
                        h === "Số ca"
                          ? "Số lượt công đã duyệt dùng để tính lương, gồm công bổ sung."
                          : undefined
                      }
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!list.data?.items.length ? (
                  <tr>
                    <td
                      colSpan={outstanding ? 6 : 17}
                      className="payroll-empty"
                    >
                      <span>Chưa có dữ liệu</span>
                    </td>
                  </tr>
                ) : (
                  list.data.items.map((item, index) => {
                    const { days, seconds } = item.snapshot;
                    const workCount = days.every((day) =>
                      Array.isArray(day.sources),
                    )
                      ? new Set(days.flatMap((day) => day.sources ?? [])).size
                      : null;
                    const overtimeSeconds = days.reduce(
                      (total, day) =>
                        total +
                        (day.overtime_segments ?? []).reduce(
                          (sum, segment) => sum + segment.seconds,
                          0,
                        ),
                      0,
                    );
                    return (
                      <tr key={item.id}>
                        <td>{(page - 1) * 30 + index + 1}</td>
                        <td>
                          <strong>{item.name}</strong>
                          {item.snapshot.work_sync_error && (
                            <p role="alert">
                              Đã ghi giờ công, chưa tính được tiền.{" "}
                              {item.snapshot.work_sync_error} Kiểm tra ngày hiệu
                              lực và cấu hình lương.
                            </p>
                          )}
                        </td>
                        {!outstanding && (
                          <>
                            <td>{item.department_name || "—"}</td>
                            <td>{item.level_name || "—"}</td>
                            <td>
                              {(
                                {
                                  probation: "Thử việc",
                                  permanent: "Chính thức",
                                  part_time: "Bán thời gian",
                                } as Record<string, string>
                              )[item.employment_status || ""] ||
                                "Chưa xác định"}
                            </td>
                            <td>
                              {item.snapshot.work_sync_error
                                ? "—"
                                : money(
                                    item.snapshot.base_vnd ??
                                      item.snapshot.days.reduce(
                                        (sum, d) => sum + d.amount_vnd,
                                        0,
                                      ),
                                  )}
                            </td>
                            <td>{workCount ?? "—"}</td>
                            <td>{hours(seconds / 60)}</td>
                            <td>{hours((seconds - overtimeSeconds) / 60)}</td>
                            <td>{hours(overtimeSeconds / 60)}</td>
                            <td>
                              {item.snapshot.work_sync_error
                                ? "—"
                                : money(
                                    (item.snapshot.credits_vnd ?? 0) +
                                      (item.snapshot.carry ?? []).reduce(
                                        (sum, x) =>
                                          sum +
                                          Math.max(
                                            0,
                                            x.applied_vnd ?? x.delta_vnd,
                                          ),
                                        0,
                                      ),
                                  )}
                            </td>
                            <td>
                              {item.snapshot.work_sync_error
                                ? "—"
                                : money(
                                    (item.snapshot.deductions_vnd ?? 0) +
                                      (item.snapshot.statutory_vnd ?? 0) +
                                      (item.snapshot.recovery_vnd ?? 0),
                                  )}
                            </td>
                          </>
                        )}
                        <td>
                          <strong>
                            {item.snapshot.work_sync_error
                              ? "—"
                              : money(item.total_vnd)}
                          </strong>
                          {!!item.snapshot.recovery_left_vnd && (
                            <small className="payroll-delivery-status">
                              Chuyển tiếp{" "}
                              {money(item.snapshot.recovery_left_vnd)}
                            </small>
                          )}
                        </td>
                        <td>
                          {item.snapshot.work_sync_error
                            ? "—"
                            : money(item.paid_vnd)}
                        </td>
                        <td>
                          {item.snapshot.work_sync_error
                            ? "—"
                            : money(item.remaining_vnd)}
                        </td>
                        {!outstanding && (
                          <td>
                            <Badge
                              tone={
                                item.status === "approved" ? "green" : "amber"
                              }
                            >
                              {item.status === "approved"
                                ? "Đã chốt"
                                : "Bản nháp"}
                            </Badge>
                            {item.payment_due && (
                              <small className="payroll-delivery-status">
                                Đến hạn thanh toán
                              </small>
                            )}
                            {item.delivery_status && (
                              <small className="payroll-delivery-status">
                                {
                                  {
                                    sent: "Đã gửi phiếu",
                                    confirmed: "Nhân viên đã xác nhận",
                                    cancelled: "Đã hủy gửi",
                                  }[item.delivery_status]
                                }
                              </small>
                            )}
                          </td>
                        )}
                        <td>
                          <div className="payroll-row-actions">
                            <Button
                              variant="secondary"
                              onClick={() => setDetail(item)}
                            >
                              Chi tiết và chứng từ
                            </Button>
                            {me.role === "owner" &&
                              (item.status === "draft" ? (
                                <>
                                  {item.reopened && (
                                    <>
                                      <Button
                                        variant="secondary"
                                        onClick={() =>
                                          setSelected({
                                            id: item.employee_id,
                                            name: item.name,
                                          })
                                        }
                                      >
                                        Sửa đơn giá
                                      </Button>
                                      <Button
                                        variant="secondary"
                                        onClick={() => setEditingHours(item)}
                                      >
                                        Sửa giờ công
                                      </Button>
                                    </>
                                  )}
                                  <Button
                                    variant="secondary"
                                    onClick={() => {
                                      if (access.data?.enabled)
                                        setRegenerating(item);
                                      else setUpgrade(true);
                                    }}
                                  >
                                    Tính lại bản nháp
                                  </Button>
                                  <Button
                                    disabled={!!item.snapshot.work_sync_error}
                                    onClick={() => setApproving(item)}
                                  >
                                    {item.reopened
                                      ? "Chốt lại kỳ"
                                      : "Kiểm tra và chốt kỳ"}
                                  </Button>
                                </>
                              ) : (
                                <>
                                  {(!outstanding || item.paid_vnd > 0) && (
                                    <Button
                                      variant="secondary"
                                      onClick={() =>
                                        item.paid_vnd > 0
                                          ? setAdjusting(item)
                                          : setReopening(item)
                                      }
                                    >
                                      {item.paid_vnd > 0
                                        ? "Điều chỉnh"
                                        : "Mở lại kỳ"}
                                    </Button>
                                  )}
                                  <Button
                                    disabled={item.remaining_vnd === 0}
                                    onClick={() =>
                                      setPayment({
                                        item,
                                        key: crypto.randomUUID(),
                                      })
                                    }
                                  >
                                    Ghi nhận đã trả
                                  </Button>
                                </>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
        {list.data && (
          <nav
            className="payroll-pagination"
            aria-label="Phân trang bảng lương"
          >
            <span>30 / trang</span>
            <span>Tổng {list.data.total}</span>
            <Button
              variant="secondary"
              aria-label="Trang đầu"
              disabled={page === 1}
              onClick={() => setPage(1)}
            >
              «
            </Button>
            <Button
              variant="secondary"
              aria-label="Trang trước"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              ‹
            </Button>
            <span>
              {page} / {Math.max(1, Math.ceil(list.data.total / 30))}
            </span>
            <Button
              variant="secondary"
              aria-label="Trang sau"
              disabled={page * 30 >= list.data.total}
              onClick={() => setPage(page + 1)}
            >
              ›
            </Button>
            <Button
              variant="secondary"
              aria-label="Trang cuối"
              disabled={page * 30 >= list.data.total}
              onClick={() =>
                setPage(Math.max(1, Math.ceil(list.data.total / 30)))
              }
            >
              »
            </Button>
          </nav>
        )}
      </section>
      <Modal
        open={displaySettings}
        title="Cài đặt hiển thị bảng lương"
        onClose={() => setDisplaySettings(false)}
      >
        <p>
          Giữ cột nhân viên và thao tác; chọn các cột bổ sung muốn hiển thị.
        </p>
        {[
          "#",
          "Nhân viên",
          "Bộ phận",
          "Level",
          "Loại nhân viên",
          "Lương cơ bản",
          "Số ca",
          "Tổng số giờ",
          "Số giờ thường",
          "Số giờ tăng ca",
          "Khoản cộng",
          "Khấu trừ",
          "Tổng lương",
          "Đã trả",
          "Còn phải trả",
          "Trạng thái",
          "Thao tác",
        ].map(
          (name, index) =>
            index !== 1 &&
            index !== 16 && (
              <label key={name} className="payroll-column-option">
                <input
                  type="checkbox"
                  checked={!hiddenColumns.includes(index)}
                  onChange={(e) =>
                    setHiddenColumns((old) =>
                      e.target.checked
                        ? old.filter((i) => i !== index)
                        : [...old, index],
                    )
                  }
                />
                {name}
              </label>
            ),
        )}
        <Button variant="secondary" onClick={() => setHiddenColumns([])}>
          Hiện tất cả cột
        </Button>
      </Modal>
      <style>
        {hiddenColumns
          .map(
            (i) =>
              `.payroll-grid tr:not(:has(.payroll-empty)) > :nth-child(${i + 1}){display:none}`,
          )
          .join("\n")}
      </style>
      {picker && (
        <Modal open title="Chọn nhân viên" onClose={() => setPicker(false)}>
          <Field label="Tìm nhân viên tính lương">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setEmployeePage(1);
              }}
              placeholder="Tên hoặc mã nhân viên…"
            />
          </Field>
          {staff.isLoading ? (
            <Loading variant="list" label="Đang tải nhân viên…" />
          ) : staff.error ? (
            <ErrorBox error={staff.error} />
          ) : (
            staff.data?.items.map((emp) => (
              <div className="section-heading" key={emp.id}>
                <span>
                  {emp.code} · {emp.name}
                </span>
                <Button
                  variant="secondary"
                  disabled={!emp.has_account}
                  onClick={() => {
                    setSelected(emp);
                    setPicker(false);
                  }}
                >
                  Đơn giá / lập kỳ
                </Button>
              </div>
            ))
          )}
          {staff.data && staff.data.total > 30 && (
            <div className="section-heading list-pagination">
              <Button
                variant="secondary"
                disabled={employeePage === 1}
                onClick={() => setEmployeePage(employeePage - 1)}
              >
                Trước
              </Button>
              <span>{employeePage}</span>
              <Button
                variant="secondary"
                disabled={employeePage * 30 >= staff.data.total}
                onClick={() => setEmployeePage(employeePage + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </Modal>
      )}
      {selected && (
        <Modal
          open
          key={rateChange?.rate.id ?? "list"}
          className={removing ? "rate-dialog rate-removal" : "rate-dialog"}
          description={null}
          title={`${removing ? "Xóa đơn giá" : rateChange ? "Sửa đơn giá" : "Đơn giá"} · ${selected.name}`}
          onClose={() => {
            resetRateForm();
            setRateNotice("");
            if (!rateChange) setSelected(null);
          }}
        >
          {rateChange ? (
            <div className="rate-summary">
              <strong>
                {rateChange.rate.effective_day.split("-").reverse().join("/")} ·{" "}
                {rateChange.rate.monthly_vnd
                  ? money(rateChange.rate.monthly_vnd) + "/tháng"
                  : money(rateChange.rate.hourly_vnd ?? 0) + "/giờ"}
              </strong>
              <p>
                {removing
                  ? "Các bản nháp sẽ dùng đơn giá trước đó nếu có. Nếu thiếu giá, giờ công vẫn được giữ và chưa thể chốt lương."
                  : "Các bản nháp liên quan sẽ tự tính lại theo ngày hiệu lực. Lịch sử đơn giá cũ được giữ lại."}
              </p>
            </div>
          ) : (
            <>
              {rateNotice && (
                <p className="rate-summary" role="status">
                  {rateNotice}
                </p>
              )}
              <p>
                Bản nháp tự tính lại theo ngày hiệu lực. Kỳ đã chốt được giữ
                nguyên.
              </p>
              {rates.isLoading ? (
                <Loading variant="table" label="Đang tải đơn giá lương…" />
              ) : rates.error ? (
                <ErrorBox error={rates.error} />
              ) : (
                rates.data?.map((r) => (
                  <div key={r.id} className="rate-entry">
                    <div>
                      <small>
                        Từ {r.effective_day.split("-").reverse().join("/")}
                      </small>
                      <strong>
                        {r.monthly_vnd
                          ? money(r.monthly_vnd) + "/tháng"
                          : money(r.hourly_vnd ?? 0) + "/giờ"}
                      </strong>
                      <span>{r.reason}</span>
                    </div>
                    {r.locked ? (
                      <small>Đã chốt</small>
                    ) : (
                      <div className="rate-actions">
                        {(["revise", "remove"] as const).map((action) => {
                          const label =
                            (action === "revise" ? "Sửa" : "Xóa") +
                            " đơn giá " +
                            r.effective_day;
                          return (
                            <button
                              type="button"
                              key={action}
                              title={label}
                              aria-label={label}
                              onClick={() => {
                                setRateNotice("");
                                setBasis(r.monthly_vnd ? "monthly" : "hourly");
                                setRateChange({ rate: r, action });
                              }}
                            >
                              {action === "revise" ? (
                                <Pencil size={16} />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))
              )}
            </>
          )}
          <Form
            key={rateChange?.rate.id ?? rates.data?.length ?? 0}
            label={
              removing
                ? "Xác nhận xóa"
                : rateChange
                  ? "Lưu thay đổi"
                  : "Lưu đơn giá mới"
            }
            footer={
              rateChange ? (
                <Button variant="secondary" onClick={resetRateForm}>
                  Quay lại
                </Button>
              ) : undefined
            }
            onSubmit={async (f) => {
              setRateNotice("");
              const result = await api<{
                updated_drafts: number;
                incomplete_drafts: number;
              }>(
                rateChange
                  ? `/payroll/rates/${rateChange.rate.id}/${rateChange.action}`
                  : "/payroll/rates",
                "POST",
                removing
                  ? { reason: f.get("reason") }
                  : {
                      employee_id: selected.id,
                      effective_day: f.get("effective_day"),
                      ...(basis === "monthly"
                        ? { monthly_vnd: Number(f.get("hourly_vnd")) }
                        : { hourly_vnd: Number(f.get("hourly_vnd")) }),
                      reason: f.get("reason"),
                    },
              );
              await reload();
              resetRateForm();
              setRateNotice(
                [
                  removing
                    ? "Đã xóa đơn giá."
                    : rateChange
                      ? "Đã sửa đơn giá."
                      : "Đã lưu đơn giá.",
                  result.updated_drafts
                    ? `Đã tính lại ${result.updated_drafts} bản nháp.`
                    : "",
                  result.incomplete_drafts
                    ? `Còn ${result.incomplete_drafts} bản nháp thiếu đơn giá hoặc cấu hình.`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" "),
              );
            }}
          >
            {!removing && (
              <>
                <Field label="Ngày hiệu lực đơn giá">
                  <CalendarField
                    type="date"
                    name="effective_day"
                    defaultValue={rateChange?.rate.effective_day}
                    required
                  />
                </Field>
                <Field label="Hình thức lương">
                  <select
                    value={basis}
                    onChange={(e) => setBasis(e.target.value)}
                  >
                    <option value="hourly">Theo giờ thực</option>
                    <option value="monthly">
                      Lương tháng theo công thực / công chuẩn
                    </option>
                  </select>
                </Field>
                <Field
                  label={
                    basis === "monthly"
                      ? "Lương tháng thỏa thuận VND"
                      : "Đơn giá VND mỗi giờ"
                  }
                >
                  <input
                    name="hourly_vnd"
                    key={basis}
                    defaultValue={
                      rateChange
                        ? ((basis === "monthly"
                            ? rateChange.rate.monthly_vnd
                            : rateChange.rate.hourly_vnd) ?? "")
                        : undefined
                    }
                    type="number"
                    min={1}
                    max={basis === "monthly" ? 1000000000000 : 100000000}
                    step={1}
                    required
                  />
                </Field>
              </>
            )}
            <Field
              label={
                removing
                  ? "Lý do xóa (ít nhất 10 ký tự)"
                  : rateChange
                    ? "Lý do sửa (ít nhất 10 ký tự)"
                    : "Căn cứ đơn giá"
              }
            >
              <textarea name="reason" minLength={10} maxLength={500} required />
            </Field>
          </Form>
          {!rateChange && (
            <PayrollDraftForm
              employeeId={selected.id}
              month={month}
              version={0}
              saved={async (target) => {
                setMonth(target);
                setPage(1);
                setSelected(null);
                await reload();
              }}
            />
          )}
        </Modal>
      )}
      {regenerating && (
        <Modal
          open
          title="Tính lại bản nháp"
          description="Lấy công và đơn giá mới nhất; bản nháp cũ được cập nhật trước khi chốt."
          onClose={() => setRegenerating(null)}
        >
          <PayrollDraftForm
            employeeId={regenerating.employee_id}
            month={regenerating.month}
            version={regenerating.version}
            saved={async () => {
              setRegenerating(null);
              await reload();
            }}
          />
        </Modal>
      )}
      {adjusting && (
        <PaidCorrection
          item={adjusting}
          close={() => setAdjusting(null)}
          go={(target) => {
            setAdjusting(null);
            if (outstanding && target !== adjusting.month) {
              window.location.assign("/payroll?month=" + target);
              return;
            }
            setMonth(target);
            setFilterName("");
            setFilterStatus("all");
            setPage(1);
            setFilters({ name: "", status: "all" });
          }}
        />
      )}
      {reopening && (
        <Modal
          open
          title={`Mở lại kỳ ${reopening.month}`}
          description={null}
          onClose={() => setReopening(null)}
          className="rate-dialog"
        >
          <div className="rate-summary">
            <strong>
              {reopening.name} · {money(reopening.total_vnd)}
            </strong>
            <p>
              Chỉ mở lại bảng lương của nhân viên này. Bản đã chốt được lưu vào
              lịch sử.
            </p>
          </div>
          {reopening.paid_vnd > 0 ? (
            <>
              <p role="alert">
                Đã ghi nhận {money(reopening.paid_vnd)}. Hãy đối soát chứng từ
                thanh toán trước khi mở lại kỳ.
              </p>
              <Button variant="secondary" onClick={() => setReopening(null)}>
                Đóng
              </Button>
            </>
          ) : (
            <Form
              label="Xác nhận mở lại"
              footer={
                <Button variant="secondary" onClick={() => setReopening(null)}>
                  Quay lại
                </Button>
              }
              onSubmit={async (f) => {
                await api(`/payroll/${reopening.id}/reopen`, "POST", {
                  version: reopening.version,
                  reason: f.get("reason"),
                });
                setFilterStatus("all");
                setFilters((prev) => ({ ...prev, status: "all" }));
                setReopening(null);
                await client.invalidateQueries();
              }}
            >
              <p>
                Phiếu đã gửi sẽ bị thu hồi. Sau khi sửa, hãy chốt lại và kiểm
                tra việc gửi phiếu mới.
              </p>
              <Field label="Lý do mở lại (ít nhất 10 ký tự)">
                <textarea
                  name="reason"
                  rows={3}
                  required
                  minLength={10}
                  maxLength={500}
                />
              </Field>
            </Form>
          )}
        </Modal>
      )}
      {editingHours && (
        <PayrollHours
          item={editingHours}
          onClose={() => setEditingHours(null)}
        />
      )}
      {approving && (
        <Modal
          open
          title="Kiểm tra và chốt kỳ lương"
          description="Chỉ chốt tháng đã kết thúc và không còn yêu cầu công chờ duyệt. Kỳ đã chốt sẽ không sửa trực tiếp."
          onClose={() => setApproving(null)}
        >
          <p>
            {approving.name} · {approving.month} ·{" "}
            <strong>{money(approving.total_vnd)}</strong>
          </p>
          <RecoverySummary snapshot={approving.snapshot} />
          <Form
            label="Xác nhận chốt kỳ"
            onSubmit={async () => {
              await api(`/payroll/${approving.id}/approve`, "POST", {
                version: approving.version,
              });
              setApproving(null);
              await reload();
            }}
          >
            <p>
              Đối soát chi tiết công, đơn giá và xác nhận số tiền lương cơ bản
              trước khi chốt.
            </p>
          </Form>
        </Modal>
      )}
      {payment && (
        <Modal
          open
          title="Ghi nhận thanh toán lương"
          description="Chỉ ghi tiền đã trả thật. Thao tác này không thực hiện chuyển khoản."
          onClose={() => setPayment(null)}
        >
          <p>
            {payment.item.name} · còn {money(payment.item.remaining_vnd)}
          </p>
          <Form
            label="Lưu chứng từ thanh toán"
            onSubmit={async (f) => {
              await api(
                `/payroll/${payment.item.id}/payments`,
                "POST",
                {
                  amount_vnd: Number(f.get("amount_vnd")),
                  method: f.get("method"),
                  reference: f.get("reference"),
                  reason: f.get("reason"),
                  paid_at: toISO(String(f.get("paid_at"))),
                },
                true,
                payment.key,
              );
              setPayment(null);
              await reload();
            }}
          >
            <Field label="Số tiền đã trả VND">
              <input
                name="amount_vnd"
                type="number"
                min={1}
                max={payment.item.remaining_vnd}
                step={1}
                required
              />
            </Field>
            <Field label="Phương thức trả">
              <select name="method">
                <option value="bank_transfer">Chuyển khoản</option>
                <option value="cash">Tiền mặt</option>
              </select>
            </Field>
            <Field label="Thời điểm đã trả">
              <CalendarField
                name="paid_at"
                type="datetime-local"
                max={localInput(new Date().toISOString())}
                defaultValue={localInput(new Date().toISOString())}
                required
              />
            </Field>
            <Field label="Mã giao dịch hoặc chứng từ">
              <input name="reference" minLength={3} maxLength={120} required />
            </Field>
            <Field label="Ghi chú đối soát">
              <textarea
                name="reason"
                defaultValue={payment.item.payment_note}
                minLength={10}
                maxLength={500}
                required
              />
            </Field>
          </Form>
        </Modal>
      )}
      {detail && (
        <Modal
          open
          wide
          title={`Phiếu lương · ${detail.name}`}
          description={`${detail.month} · ${detail.snapshot.work_sync_error ? "—" : money(detail.total_vnd)} · ${detail.status === "draft" ? "Bản nháp" : "Đã chốt"}`}
          onClose={() => setDetail(null)}
        >
          <p>
            Làm tròn đến VND gần nhất cho từng ngày, từ giây công thực đã duyệt
            × đơn giá /3600. Tổng tháng là tổng các ngày; không cộng tiền ngày
            thêm lần nữa.
          </p>
          <RecoverySummary snapshot={detail.snapshot} />
          {detail.snapshot.carry?.map((x, i) => (
            <div className="rate-summary" key={i}>
              <strong>
                Điều chỉnh từ kỳ {x.source_month} ·{" "}
                {signedDelta(x.applied_vnd ?? x.delta_vnd)}
              </strong>
              <p>
                {x.day} · {x.reason}
                {!!x.remaining_recovery_vnd && (
                  <> · Còn {money(x.remaining_recovery_vnd)}</>
                )}
              </p>
            </div>
          ))}
          {detail.paid_changes?.some((x) => x.partial) && (
            <div className="rate-summary">
              <strong>
                Chốt ban đầu {money(detail.original_vnd ?? detail.total_vnd)}
              </strong>
              <p>
                Đã trả {money(detail.paid_vnd)} · Còn phải trả{" "}
                {money(detail.remaining_vnd)}
              </p>
            </div>
          )}
          {detail.paid_changes?.map((x, i) => (
            <div className="rate-summary" key={i}>
              <strong>
                {x.delta_vnd ? (
                  <>
                    Áp dụng từ kỳ {x.target} · {signedDelta(x.delta_vnd)}
                  </>
                ) : (
                  <>Điều chỉnh trong kỳ {x.source_month}</>
                )}
              </strong>
              {x.partial && (
                <p>
                  Lương sau điều chỉnh {money(x.revised_vnd)} · Còn phải trả lúc
                  điều chỉnh {money(x.remaining_vnd ?? 0)}
                </p>
              )}
              <p>
                {x.day} · {durationText(x.old_seconds)} →{" "}
                {durationText(x.seconds)} · {money(x.old_rate)} →{" "}
                {money(x.rate)}
              </p>
              <p>{x.reason}</p>
            </div>
          ))}
          {me.role === "owner" && <RevisionHistory item={detail} />}
          {detail.snapshot.work_sync_error && (
            <p role="alert">
              {detail.snapshot.work_sync_error} Kiểm tra ngày hiệu lực và cấu
              hình lương.
            </p>
          )}
          {detail.snapshot.period_start && detail.snapshot.period_end && (
            <p>
              Kỳ công từ {detail.snapshot.period_start.slice(0, 10)} đến trước{" "}
              {detail.snapshot.period_end.slice(0, 10)}.
            </p>
          )}
          {detail.snapshot.rounding_vnd !== undefined && (
            <p>Chênh lệch làm tròn: {money(detail.snapshot.rounding_vnd)}</p>
          )}
          {detail.snapshot.night_tax_classification && (
            <p>
              Giờ đêm được loại khỏi thu nhập chịu thuế khi đối soát. Số thuế
              thực tế theo chứng từ đã duyệt.
            </p>
          )}
          {detail.snapshot.formula && (
            <p className="muted">Công thức: {detail.snapshot.formula}</p>
          )}
          {detail.snapshot.employer_union_vnd !== undefined && (
            <p>
              Chi phí công đoàn doanh nghiệp:{" "}
              {money(detail.snapshot.employer_union_vnd)} (không trừ vào tiền
              nhân viên).
            </p>
          )}
          {detail.snapshot.adjustments && (
            <section className="panel padded">
              <h3>Đối chiếu khoản tiền</h3>
              <p>
                Lương giờ: {money(detail.snapshot.base_vnd || 0)} · Cộng/thưởng:{" "}
                {money(detail.snapshot.credits_vnd || 0)}
              </p>
              <p>
                Bảo hiểm/thuế đã đối chiếu:{" "}
                {money(detail.snapshot.statutory_vnd || 0)} · Bồi thường đã
                duyệt: {money(detail.snapshot.deductions_vnd || 0)}
              </p>
              <p>
                Phần bảo hiểm doanh nghiệp:{" "}
                {money(detail.snapshot.employer_insurance_vnd || 0)} (không trừ
                vào lương nhân viên).
              </p>
              {!detail.snapshot.statutory_confirmed && (
                <p>Chưa có số liệu bảo hiểm/thuế được xác nhận cho kỳ này.</p>
              )}
              {detail.snapshot.adjustments.map((source) => (
                <p key={source.id}>
                  {source.reference} · {money(source.amount_vnd)} ·{" "}
                  {source.reason}
                </p>
              ))}
            </section>
          )}
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Bảng dữ liệu, có thể cuộn ngang để xem đầy đủ"
          >
            <p className="mobile-table-hint">Vuốt ngang để xem đầy đủ bảng →</p>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Giờ</th>
                  <th>Đơn giá/giờ</th>
                  <th>Tiền</th>
                </tr>
              </thead>
              <tbody>
                {detail.snapshot.days.map((d) => (
                  <tr key={d.day}>
                    <td>{d.day}</td>
                    <td>{hours(d.seconds / 60)}</td>
                    <td>
                      {detail.snapshot.work_sync_error
                        ? "—"
                        : d.monthly_vnd
                          ? `${money(d.monthly_vnd)}/tháng`
                          : money(d.hourly_vnd || 0)}
                      {d.factor_policy && (
                        <small> × {d.factor_policy.config.multiplier}</small>
                      )}
                      {d.standard_policy && (
                        <small>
                          {" "}
                          / ({d.standard_policy.config.days} ngày ×{" "}
                          {d.standard_policy.config.hours} giờ)
                        </small>
                      )}
                    </td>
                    <td>
                      {detail.snapshot.work_sync_error
                        ? "—"
                        : money(d.amount_vnd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Chứng từ đã trả</h3>
          {payments.isLoading ? (
            <Loading variant="list" label="Đang tải lịch sử thanh toán…" />
          ) : payments.error ? (
            <ErrorBox error={payments.error} />
          ) : !payments.data?.length ? (
            <p>Chưa ghi nhận thanh toán.</p>
          ) : (
            payments.data.map((p) => (
              <article className="panel padded" key={p.id}>
                <strong>
                  {money(p.amount_vnd)} {p.cancelled ? "· Đã hủy chứng từ" : ""}{" "}
                  · {p.method === "cash" ? "Tiền mặt" : "Chuyển khoản"}
                </strong>
                <p>
                  {date(p.paid_at)} {clock(p.paid_at)} · {p.reference}
                </p>
                <p>{p.reason}</p>
              </article>
            ))
          )}
        </Modal>
      )}
    </>
  );
}

function PayrollDraftForm({
  employeeId,
  month,
  version,
  saved,
}: {
  employeeId: string;
  month: string;
  version: number;
  saved: (month: string) => Promise<void>;
}) {
  const [target, setTarget] = useState(month),
    [preview, setPreview] = useState<{
      fingerprint: string;
      snapshot: Payslip["snapshot"] & { total_vnd: number };
    } | null>(null);
  return (
    <Form
      label={preview ? "Xác nhận ghi bản nháp" : "Xem trước bảng lương"}
      onSubmit={async () => {
        const data = { employee_id: employeeId, month: target, version };
        if (!preview) {
          setPreview(await api("/payroll/preview", "POST", data));
          return;
        }
        try {
          await api("/payroll/generate", "POST", {
            ...data,
            fingerprint: preview.fingerprint,
          });
          await saved(target);
        } catch (error) {
          setPreview(null);
          throw error;
        }
      }}
    >
      <Field label="Tháng lập bảng lương">
        <CalendarField
          type="month"
          value={target}
          required
          disabled={version > 0}
          onChange={(e) => {
            setTarget(e.target.value);
            setPreview(null);
          }}
        />
      </Field>
      {preview && (
        <>
          <h3>Xem trước · {money(preview.snapshot.total_vnd)}</h3>
          <RecoverySummary snapshot={preview.snapshot} />
          <p>
            {preview.snapshot.seconds / 3600} giờ công thực đã duyệt. Kiểm tra
            nguồn và công thức trước khi ghi.
          </p>
          {preview.snapshot.period_start && preview.snapshot.period_end && (
            <p>
              Kỳ công từ {preview.snapshot.period_start.slice(0, 10)} đến trước{" "}
              {preview.snapshot.period_end.slice(0, 10)}.
            </p>
          )}
          {preview.snapshot.rounding_vnd !== undefined && (
            <p>Chênh lệch làm tròn: {money(preview.snapshot.rounding_vnd)}</p>
          )}
          <p className="muted">{preview.snapshot.formula}</p>
          {preview.snapshot.employer_union_vnd !== undefined && (
            <p>
              Chi phí công đoàn doanh nghiệp:{" "}
              {money(preview.snapshot.employer_union_vnd)}, không trừ nhân viên.
            </p>
          )}
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Giờ thực</th>
                  <th>Tiền</th>
                </tr>
              </thead>
              <tbody>
                {preview.snapshot.days.map((day) => (
                  <tr key={day.day}>
                    <td>{day.day}</td>
                    <td>{day.seconds / 3600}</td>
                    <td>{money(day.amount_vnd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button variant="secondary" onClick={() => setPreview(null)}>
            Xem trước lại
          </Button>
        </>
      )}
    </Form>
  );
}

type WorkLine = {
  id: string;
  start_at: string;
  end_at: string;
  break_start: string | null;
  break_end: string | null;
};
type RevisionData = {
  work: WorkLine[];
  history: {
    version: number;
    actor: string;
    created_at: string;
    reason: string;
    total_vnd: number;
    seconds: number;
  }[];
};
function useRevisions(item: Payslip) {
  return useQuery({
    queryKey: ["payroll-revisions", item.id, item.version],
    queryFn: () => api<RevisionData>(`/payroll/${item.id}/revisions`),
  });
}

function RevisionHistory({ item }: { item: Payslip }) {
  const revisions = useRevisions(item);
  if (revisions.error) return <ErrorBox error={revisions.error} />;
  if (!revisions.data?.history.length) return null;
  return (
    <details className="payroll-revisions">
      <summary>Lịch sử mở lại kỳ ({revisions.data.history.length})</summary>
      {revisions.data.history.map((r) => (
        <div key={r.version} className="rate-entry">
          <div>
            <strong>
              Bản chốt v{r.version} · {hours(r.seconds / 60)} giờ ·{" "}
              {money(r.total_vnd)}
            </strong>
            <small>
              {r.actor} mở lại lúc{" "}
              {new Date(r.created_at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </small>
            <span>{r.reason}</span>
          </div>
        </div>
      ))}
    </details>
  );
}

function PayrollHours({
  item,
  onClose,
}: {
  item: Payslip;
  onClose: () => void;
}) {
  const revisions = useRevisions(item),
    client = useQueryClient();
  const [id, setId] = useState(""),
    [pending, setPending] = useState("");
  const line =
    revisions.data?.work.find((w) => w.id === id) ?? revisions.data?.work[0];
  return (
    <Modal
      open
      title="Sửa giờ công"
      description={null}
      className="rate-dialog"
      onClose={onClose}
    >
      <div className="rate-summary">
        <strong>
          {item.name} · {item.month}
        </strong>
        <p>
          Giờ cũ vẫn tính lương cho đến khi giờ sửa được duyệt. Kỳ lương chỉ
          chốt lại được sau khi xử lý yêu cầu.
        </p>
      </div>
      {pending ? (
        <>
          <p role="status">Đã gửi yêu cầu sửa giờ công.</p>
          <Link
            className="button"
            to={`/approvals?category=attendance&work=${pending}`}
          >
            Mở duyệt công
          </Link>
        </>
      ) : revisions.error ? (
        <ErrorBox error={revisions.error} />
      ) : revisions.isLoading ? (
        <Loading />
      ) : !line ? (
        <p>Chưa có giờ công đã duyệt trong kỳ.</p>
      ) : (
        <Form
          key={line.id}
          label="Gửi duyệt giờ sửa"
          footer={
            <Button variant="secondary" onClick={onClose}>
              Quay lại
            </Button>
          }
          onSubmit={async (f) => {
            const result = await api<{ id: string }>(
              `/payroll/${item.id}/work/${line.id}`,
              "POST",
              {
                version: item.version,
                start_at: toISO(String(f.get("start"))),
                end_at: toISO(String(f.get("end"))),
                break_start: line.break_start,
                break_end: line.break_end,
                reason: f.get("reason"),
              },
            );
            setPending(result.id);
            await client.invalidateQueries();
          }}
        >
          <Field label="Giờ công cần sửa">
            <select value={line.id} onChange={(e) => setId(e.target.value)}>
              {revisions.data?.work.map((w) => (
                <option key={w.id} value={w.id}>
                  {date(w.start_at)} · {clock(w.start_at)} – {clock(w.end_at)}{" "}
                  {localInput(w.start_at).slice(0, 10) !==
                  localInput(w.end_at).slice(0, 10)
                    ? "(hôm sau)"
                    : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Bắt đầu (giờ Việt Nam)">
            <CalendarField
              type="datetime-local"
              name="start"
              required
              defaultValue={localInput(line.start_at)}
            />
          </Field>
          <Field label="Kết thúc">
            <CalendarField
              type="datetime-local"
              name="end"
              required
              defaultValue={localInput(line.end_at)}
            />
          </Field>
          {line.break_start && line.break_end && (
            <p>
              Giữ giờ nghỉ {clock(line.break_start)} – {clock(line.break_end)}.
            </p>
          )}
          <Field label="Lý do sửa (ít nhất 10 ký tự)">
            <textarea
              name="reason"
              rows={3}
              required
              minLength={10}
              maxLength={500}
            />
          </Field>
        </Form>
      )}
    </Modal>
  );
}

const durationText = (s: number) =>
  [Math.floor(s / 3600), Math.floor(s / 60) % 60, ...(s % 60 ? [s % 60] : [])]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
const signedDelta = (n: number) => (n > 0 ? "+" : "") + money(n);
function PaidCorrection({
  item,
  close,
  go,
}: {
  item: Payslip;
  close: () => void;
  go: (month: string) => void;
}) {
  const client = useQueryClient();
  const [index, selectDay] = useState(0);
  const row = item.snapshot.days[index];
  const [back, setBack] = useState<PaidDelta | null>(null);
  const previous =
    back?.day === row?.day
      ? back
      : item.paid_changes?.filter((x) => x.day === row?.day).at(-1);
  const seconds = previous?.seconds ?? row?.seconds ?? 0;
  const rate = previous?.rate ?? row?.monthly_vnd ?? row?.hourly_vnd ?? 0;
  type Estimate = PaidDelta & {
    target: string;
    token: string;
    warning?: string;
  };
  const [review, setReview] = useState<Estimate | null>(null);
  const [done, setDone] = useState(false);
  const endpoint = `/payroll/${item.id}/adjust-paid`;
  return (
    <Modal
      open
      title="Điều chỉnh lương đã trả"
      description={null}
      onClose={close}
      className="rate-dialog"
    >
      <div className="rate-summary">
        <strong>
          {item.name} · Kỳ {item.month}
        </strong>
        <p>
          Đã trả {money(item.paid_vnd)} · Còn phải trả{" "}
          {money(item.remaining_vnd)}. Chứng từ gốc được giữ nguyên.
        </p>
      </div>
      {!row ? (
        <p>Phiếu này không có ngày công để điều chỉnh.</p>
      ) : review ? (
        <Form
          key="review"
          label={
            done
              ? review.delta_vnd
                ? "Xem kỳ nhận"
                : "Xem bảng lương"
              : "Duyệt điều chỉnh"
          }
          footer={
            <Button
              variant="secondary"
              onClick={() => {
                if (done) close();
                else {
                  setBack(review);
                  setReview(null);
                }
              }}
            >
              {done ? "Đóng" : "Quay lại"}
            </Button>
          }
          onSubmit={async (f) => {
            if (done) {
              go(review.target);
              return;
            }
            const result = await api<Estimate>(endpoint, "POST", {
              day: review.day,
              reason: review.reason,
              rate: review.rate,
              seconds: review.seconds,
              token: review.token,
              agreement: f.get("agreement") || "",
              approve_hours: f.has("approve_hours"),
            });
            setReview(result);
            setDone(true);
            await client.invalidateQueries();
          }}
        >
          <div className="rate-summary">
            <strong>
              {done ? "Đã ghi nhận · " : ""}
              {review.partial ? (
                <>
                  Còn phải trả kỳ {item.month} ·{" "}
                  {money(review.remaining_vnd ?? 0)}
                </>
              ) : (
                <>
                  {" "}
                  {review.delta_vnd > 0
                    ? "Trả thêm"
                    : review.delta_vnd < 0
                      ? "Khấu trừ"
                      : "Không đổi sau làm tròn"}{" "}
                  kỳ {review.target} · {money(Math.abs(review.delta_vnd))}
                </>
              )}
            </strong>
            {review.partial && (
              <p>
                {review.delta_vnd < 0 ? (
                  <>
                    Đã trả dư {money(-review.delta_vnd)} · Khấu trừ từ kỳ{" "}
                    {review.target}
                  </>
                ) : review.remaining_vnd ? (
                  "Thanh toán phần còn lại trong kỳ này."
                ) : (
                  "Đã trả đủ. Không chuyển chênh lệch sang kỳ sau."
                )}
              </p>
            )}
            <p>
              Ngày {review.day} · {durationText(review.old_seconds)} →{" "}
              {durationText(review.seconds)}
            </p>
            <p>
              Đơn giá {money(review.old_rate)} → {money(review.rate)}
            </p>
            <p>Lương kỳ gốc sau điều chỉnh {money(review.revised_vnd)}</p>
            <p>{review.reason}</p>
            {review.delta_vnd < 0 && (
              <p>
                Hệ thống áp dụng hạn mức khấu trừ trong cài đặt lương. Phần còn
                lại tự chuyển sang các kỳ sau cho đến khi hết.
              </p>
            )}
          </div>
          {review.warning && <p role="alert">{review.warning}</p>}
          {!done && review.seconds !== review.old_seconds && (
            <label>
              <input name="approve_hours" type="checkbox" required /> Tôi đã đối
              chiếu và duyệt số giờ thực tế để điều chỉnh lương.
            </label>
          )}
          {!done && review.delta_vnd < 0 && (
            <Field label="Căn cứ thỏa thuận bù trừ với nhân viên">
              <input
                required
                name="agreement"
                minLength={5}
                maxLength={200}
                placeholder="Số biên bản, ngày xác nhận"
              />
            </Field>
          )}
        </Form>
      ) : (
        <Form
          key="edit"
          label="Xem chênh lệch"
          footer={
            <Button variant="secondary" onClick={close}>
              Hủy
            </Button>
          }
          onSubmit={async (f) => {
            const pieces = String(f.get("duration")).split(":").map(Number);
            setReview(
              await api<Estimate>(endpoint, "POST", {
                day: row.day,
                rate: Number(f.get("rate")),
                seconds: pieces[0] * 3600 + pieces[1] * 60 + (pieces[2] || 0),
                reason: f.get("reason"),
              }),
            );
          }}
        >
          <Field label="Ngày công">
            <select
              value={index}
              onChange={(e) => selectDay(Number(e.target.value))}
            >
              {item.snapshot.days.map((d, i) => (
                <option key={d.day} value={i}>
                  {d.day.split("-").reverse().join("/")} · {money(d.amount_vnd)}{" "}
                  gốc
                </option>
              ))}
            </select>
          </Field>
          <Field
            label={
              row.monthly_vnd ? "Lương tháng đúng (₫)" : "Đơn giá đúng (₫/giờ)"
            }
          >
            <input
              key={"rate" + index}
              type="number"
              name="rate"
              min={1}
              required
              defaultValue={rate}
            />
          </Field>
          <Field label="Tổng giờ thực tế sau khi trừ nghỉ (giờ:phút)">
            <input
              key={"time" + index}
              name="duration"
              required
              pattern="([01]?[0-9]|2[0-4]):[0-5][0-9](:[0-5][0-9])?"
              defaultValue={durationText(seconds)}
            />
          </Field>
          <p>
            Chỉ điều chỉnh tiền công ngày đã chọn. Giữ nguyên giờ tăng ca, hệ số
            và dữ liệu chấm công gốc.
            {previous ? " Đang dùng số liệu điều chỉnh gần nhất." : ""}
          </p>
          <Field label="Lý do và căn cứ điều chỉnh">
            <textarea
              defaultValue={back?.reason}
              name="reason"
              minLength={10}
              maxLength={500}
              required
            />
          </Field>
        </Form>
      )}
    </Modal>
  );
}

function RecoverySummary({ snapshot }: { snapshot: Payslip["snapshot"] }) {
  if (!snapshot.recovery_vnd && !snapshot.recovery_left_vnd) return null;
  const limit = snapshot.recovery_limit;
  return (
    <div className="rate-summary">
      <strong>
        Khấu trừ lương trả dư kỳ này · {money(snapshot.recovery_vnd ?? 0)}
      </strong>
      {limit && (
        <p>
          Hạn mức mỗi kỳ ·{" "}
          {limit.personal ? "Mức riêng" : "Mức chung của cơ sở"} ·{" "}
          {limit.mode === "percent"
            ? `${limit.value}% của ${money(limit.base_vnd)} = ${money(limit.limit_vnd)}`
            : money(limit.value)}
        </p>
      )}
      <p>
        {snapshot.recovery_left_vnd
          ? `Còn chuyển sang các kỳ sau · ${money(snapshot.recovery_left_vnd)}`
          : "Đã bù trừ hết trong kỳ này."}
      </p>
    </div>
  );
}
