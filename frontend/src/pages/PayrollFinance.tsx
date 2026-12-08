import { BranchFilter } from "../BranchFilter";
import { PageNavigation } from "../PageNavigation";
import { ChevronDown, RotateCw } from "lucide-react";
import { CalendarField } from "../CalendarField";
import "./payroll-finance.css";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import type {
  Employee,
  PayrollVoucher,
  PayrollVoucherKind,
  KpiAssessment,
  KpiCriterion,
  CompanyPayroll,
} from "../types";
import { localInput } from "../time";

const money = (n: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
const titles = {
  credit: "Phiếu cộng tiền",
  debit: "Phiếu trừ tiền",
  performance: "Thưởng hiệu suất",
  insurance: "Chi phí bảo hiểm",
};
const statuses: Record<string, string> = {
  draft: "Nháp",
  pending_employee: "Chờ nhân viên xác nhận",
  acknowledged: "Nhân viên đã xác nhận",
  approved: "Đã duyệt",
  rejected: "Đã phản đối",
  void: "Đã hủy",
};
type List<T> = { items: T[]; total: number };
const currentMonth = () => localInput(new Date().toISOString()).slice(0, 7);

function exportRows(filename: string, rows: (string | number)[][]) {
  const csv =
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map(
            (value) =>
              '"' +
              String(value)
                .replace(/^[\t\r\n ]*[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function ListFilters({
  search,
  setSearch,
  status,
  setStatus,
  kpi = false,
  reset,
  exportData,
  disabled,
  apply,
}: {
  search: string;
  setSearch: (s: string) => void;
  status: string;
  setStatus: (s: string) => void;
  kpi?: boolean;
  reset: () => void;
  exportData: () => void;
  disabled: boolean;
  apply: () => void;
}) {
  return (
    <div className="pf-toolbar">
      <Field label="Tìm nhân viên / mã chứng từ">
        <input
          placeholder="Nhân viên hoặc mã chứng từ…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Field>
      <Field label="Trạng thái">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Tất cả trạng thái</option>
          {Object.entries(statuses)
            .filter(
              ([key]) => !kpi || ["draft", "approved", "void"].includes(key),
            )
            .map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
        </select>
      </Field>
      <Button onClick={apply}>Lọc</Button>
      <Button variant="secondary" onClick={reset}>
        Đặt lại bộ lọc
      </Button>
      <Button variant="secondary" onClick={exportData} disabled={disabled}>
        Xuất CSV trang hiện tại
      </Button>
    </div>
  );
}

function EmployeePicker({
  value,
  onChange,
}: {
  value: Employee | null;
  onChange: (e: Employee) => void;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["finance-employees", search, page],
    queryFn: () =>
      api<List<Employee>>(
        `/employees?has_account=true&page_size=30&page=${page}&q=${encodeURIComponent(search)}`,
      ),
  });
  return (
    <>
      <Field label="Tìm nhân viên">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </Field>
      {query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <Field label="Nhân viên">
          <select
            required
            value={value?.id || ""}
            disabled={!query.data}
            onChange={(e) => {
              const found = query.data?.items.find(
                (item) => item.id === e.target.value,
              );
              if (found) onChange(found);
            }}
          >
            <option value="">Chọn nhân viên</option>
            {value && !query.data?.items.some((e) => e.id === value.id) && (
              <option value={value.id}>{value.name}</option>
            )}
            {query.data?.items.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      {query.data && query.data.total > 30 && (
        <div className="branch-card-actions list-pagination">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            disabled={page * 30 >= query.data.total}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
    </>
  );
}

function VoucherEditor({
  kind,
  month,
  busy,
  saved,
}: {
  kind: PayrollVoucherKind;
  month: string;
  busy: (b: boolean) => void;
  saved: () => Promise<void>;
}) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [assessmentMonth, setAssessmentMonth] = useState(month);
  const [key] = useState(() => crypto.randomUUID());
  const incidents = useQuery({
    queryKey: ["finance-incidents", employee?.id],
    queryFn: () =>
      api<{ id: string; title: string; remaining_vnd: number }[]>(
        `/payroll/eligible-incidents?employee_id=${employee!.id}`,
      ),
    enabled: kind === "debit" && !!employee,
  });
  const assessments = useQuery({
    queryKey: ["finance-kpi-picker", employee?.id, assessmentMonth],
    queryFn: () =>
      api<List<KpiAssessment>>(
        `/payroll/kpi?month=${assessmentMonth}&employee_id=${employee!.id}`,
      ),
    enabled:
      kind === "performance" &&
      !!employee &&
      /^\d{4}-\d{2}$/.test(assessmentMonth),
  });
  return (
    <Form
      label="Lưu phiếu"
      disabled={
        !employee ||
        (kind === "debit" && !incidents.data?.length) ||
        (kind === "performance" &&
          !assessments.data?.items.some((i) => i.status === "approved"))
      }
      onSubmit={async (data) => {
        busy(true);
        try {
          await api(
            "/payroll/vouchers",
            "POST",
            {
              employee_id: employee!.id,
              month,
              kind,
              reference: data.get("reference"),
              reason: data.get("reason"),
              ...(kind === "insurance"
                ? Object.fromEntries(
                    [
                      "social_employee_vnd",
                      "health_employee_vnd",
                      "unemployment_employee_vnd",
                      "pit_vnd",
                      "employer_vnd",
                    ].map((k) => [k, Number(data.get(k))]),
                  )
                : { amount_vnd: Number(data.get("amount")) }),
              ...(kind === "debit"
                ? { incident_id: data.get("incident") }
                : {}),
              ...(kind === "performance"
                ? { assessment_id: data.get("assessment") }
                : {}),
            },
            true,
            key,
          );
          await saved();
        } finally {
          busy(false);
        }
      }}
    >
      <p>
        Kỳ {month}. Phiếu được lưu trước, chỉ đưa vào bảng lương sau khi duyệt.
      </p>
      <EmployeePicker value={employee} onChange={setEmployee} />
      <Field label="Mã chứng từ">
        <input name="reference" required minLength={3} maxLength={120} />
      </Field>
      {kind === "insurance" ? (
        <>
          {[
            ["social_employee_vnd", "BHXH nhân viên"],
            ["health_employee_vnd", "BHYT nhân viên"],
            ["unemployment_employee_vnd", "BHTN nhân viên"],
            ["pit_vnd", "Thuế TNCN đã đối chiếu"],
            ["employer_vnd", "Phần doanh nghiệp chi trả (không trừ nhân viên)"],
          ].map(([name, label]) => (
            <Field label={`${label} · VND`} key={name}>
              <input
                name={name}
                type="number"
                min={0}
                max={1000000000000}
                step={1}
                placeholder="0"
              />
            </Field>
          ))}
          <p>
            Nhập số đã đối chiếu; hệ thống không tự suy ra mức đóng hoặc thuế.
          </p>
        </>
      ) : (
        <Field label="Số tiền · VND">
          <input
            name="amount"
            type="number"
            min={1}
            max={1000000000000}
            step={1}
            required
          />
        </Field>
      )}
      {kind === "debit" && (
        <>
          {incidents.error ? (
            <ErrorBox
              error={incidents.error}
              retry={() => incidents.refetch()}
            />
          ) : (
            <Field label="Hồ sơ bồi thường đã xác nhận">
              <select name="incident" required defaultValue="">
                <option value="">Chọn hồ sơ</option>
                {incidents.data?.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title} · còn {money(i.remaining_vnd)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <p>
            Không dùng phiếu trừ để phạt kỷ luật. Nhân viên phải xác nhận phiếu;
            trần thu hồi được kiểm tra khi duyệt.
          </p>
        </>
      )}
      {kind === "performance" && (
        <>
          <Field label="Tháng đánh giá">
            <CalendarField
              type="month"
              max={month}
              value={assessmentMonth}
              onChange={(e) => setAssessmentMonth(e.target.value)}
              required
            />
          </Field>
          {assessments.error ? (
            <ErrorBox
              error={assessments.error}
              retry={() => assessments.refetch()}
            />
          ) : (
            <Field label="Đánh giá KPI đã duyệt">
              <select
                key={`${employee?.id}-${assessmentMonth}`}
                name="assessment"
                required
                defaultValue=""
              >
                <option value="">Chọn đánh giá</option>
                {assessments.data?.items
                  .filter((i) => i.status === "approved")
                  .map((i) => (
                    <option value={i.id} key={i.id}>
                      {i.reference} · {i.score_bps / 100}%
                    </option>
                  ))}
              </select>
            </Field>
          )}
        </>
      )}
      <Field label="Căn cứ và lý do">
        <textarea name="reason" required minLength={10} maxLength={1000} />
      </Field>
    </Form>
  );
}

export function PayrollVouchersPage({ kind }: { kind: PayrollVoucherKind }) {
  const { me } = useWorkspace();
  const credit = kind === "credit";
  const owner = me.role === "owner";
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [applied, setApplied] = useState({ search: "", status: "all" });
  const [month, setMonth] = useState(currentMonth);
  const [draftMonth, setDraftMonth] = useState(currentMonth);
  const [pageSize, setPageSize] = useState(credit ? 20 : 30);
  const [page, setPage] = useState(1);
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<PayrollVoucher | null>(null);
  const [decision, setDecision] = useState<{
    item: PayrollVoucher;
    action: string;
  } | null>(null);
  const query = useQuery({
    queryKey: ["payroll-vouchers", kind, month, page, pageSize, applied],
    queryFn: () =>
      api<List<PayrollVoucher>>(
        `/payroll/vouchers?kind=${kind}&month=${month}&page=${page}&page_size=${pageSize}&q=${encodeURIComponent(applied.search)}&status=${applied.status}`,
      ),
  });
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["payroll-vouchers"] }),
      client.invalidateQueries({ queryKey: ["payroll"] }),
      client.invalidateQueries({ queryKey: ["payroll-company"] }),
      client.invalidateQueries({ queryKey: ["incidents"] }),
    ]);
  };
  const visible = query.data?.items || [];
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / pageSize));
  function exportVisible() {
    exportRows(`${kind}-${month}-trang-${page}.csv`, [
      [
        "Nhân viên",
        "Mã chứng từ",
        "Số tiền",
        "Doanh nghiệp chi trả",
        "Trạng thái",
        "Kỳ đã chốt",
        "Lý do",
      ],
      ...visible.map((item) => [
        item.name,
        item.reference,
        item.amount_vnd,
        item.employer_vnd,
        statuses[item.status],
        item.period_closed ? "Có" : "Không",
        item.reason,
      ]),
    ]);
  }
  return (
    <div className={credit ? "credit-vouchers" : undefined}>
      {credit ? (
        <div className="credit-toolbar">
          <form
            className="credit-filters"
            onSubmit={(event) => {
              event.preventDefault();
              setApplied({ search: search.trim(), status });
              setMonth(draftMonth);
              setPage(1);
            }}
          >
            <BranchFilter />
            <select
              aria-label="Trạng thái"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">Tất cả</option>
              <option value="draft">Nháp</option>
              <option value="approved">Đã duyệt</option>
              <option value="void">Đã hủy</option>
            </select>
            <CalendarField
              aria-label="Tháng chứng từ"
              type="month"
              value={draftMonth}
              required
              onChange={(event) => setDraftMonth(event.target.value)}
            />
            <Button type="submit">Lọc</Button>
            <Button
              variant="secondary"
              aria-label="Đặt lại bộ lọc"
              onClick={() => {
                const now = currentMonth();
                setSearch("");
                setStatus("all");
                setApplied({ search: "", status: "all" });
                setDraftMonth(now);
                setMonth(now);
                setPage(1);
                void client.invalidateQueries({
                  queryKey: ["payroll-vouchers", kind],
                });
              }}
            >
              <RotateCw size={16} />
            </Button>
            <details className="credit-options">
              <summary aria-label="Tìm kiếm và xuất phiếu">
                <ChevronDown size={16} />
              </summary>
              <div>
                <input
                  aria-label="Tìm nhân viên hoặc mã phiếu"
                  value={search}
                  maxLength={120}
                  placeholder="Nhân viên hoặc mã phiếu"
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Button
                  variant="secondary"
                  onClick={exportVisible}
                  disabled={!visible.length}
                >
                  Xuất CSV
                </Button>
              </div>
            </details>
          </form>
          {owner && <Button onClick={() => setCreate(true)}>Thêm mới</Button>}
        </div>
      ) : (
        <>
          <PageHeading
            eyebrow="LƯƠNG"
            title={titles[kind]}
            description={
              owner
                ? "Chứng từ có phiên bản và lịch sử; kỳ đã chốt giữ nguyên nguồn tiền."
                : "Chỉ hiển thị chứng từ của bạn trong cơ sở đang chọn."
            }
            action={
              owner && (
                <Button onClick={() => setCreate(true)}>Tạo phiếu</Button>
              )
            }
          />
          <Field label="Tháng chứng từ">
            <CalendarField
              type="month"
              value={month}
              required
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setPage(1);
                }
              }}
            />
          </Field>
          <ListFilters
            apply={() => {
              setApplied({ search: search.trim(), status });
              setPage(1);
            }}
            search={search}
            setSearch={setSearch}
            status={status}
            setStatus={setStatus}
            reset={() => {
              setSearch("");
              setStatus("all");
              setApplied({ search: "", status: "all" });
              setPage(1);
              void query.refetch();
            }}
            disabled={!visible.length}
            exportData={exportVisible}
          />
          <p className="pf-note">
            Lọc và xuất trên trang đang tải; dùng phân trang để xem các chứng từ
            còn lại. Chỉ phiếu đã duyệt mới được tính vào bảng lương.
          </p>
        </>
      )}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="pf-table-scroll"
          role="region"
          aria-label={titles[kind]}
          tabIndex={0}
        >
          <table className="pf-table">
            <thead>
              {credit ? (
                <tr>
                  <th>#</th>
                  <th>Ngày / Chu kỳ</th>
                  <th>Chi nhánh</th>
                  <th>Loại phiếu</th>
                  <th>Nhân viên</th>
                  <th>Hình thức cộng</th>
                  <th>Giá trị cộng</th>
                  <th>Thao tác</th>
                </tr>
              ) : (
                <tr>
                  <th>Nhân viên / chứng từ</th>
                  <th>Trạng thái</th>
                  <th>Số tiền</th>
                  <th>Lý do</th>
                  <th>Thao tác</th>
                </tr>
              )}
            </thead>
            <tbody>
              {!visible.length && (
                <tr>
                  <td colSpan={credit ? 8 : 5} className="sidebar-list-empty">
                    {credit ? "Chưa có dữ liệu" : "Chưa có chứng từ phù hợp"}
                  </td>
                </tr>
              )}
              {visible.map((item, index) => (
                <tr key={item.id}>
                  {credit ? (
                    <>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>
                        {localInput(item.created_at)
                          .slice(0, 10)
                          .split("-")
                          .reverse()
                          .join("/")}
                        <p>{item.month}</p>
                      </td>
                      <td>{me.branch.name}</td>
                      <td>
                        {item.reference}
                        <p>
                          <Badge>{statuses[item.status]}</Badge>
                        </p>
                      </td>
                      <td>{item.name}</td>
                      <td>Số tiền cố định</td>
                      <td>{money(item.amount_vnd)}</td>
                    </>
                  ) : (
                    <>
                      <td>
                        <h3>
                          {item.name} · {item.reference}
                        </h3>
                      </td>
                      <td>
                        <Badge>{statuses[item.status]}</Badge>
                      </td>
                      <td>
                        <p>
                          {money(item.amount_vnd)}
                          {kind === "insurance" &&
                            ` · doanh nghiệp ${money(item.employer_vnd)}`}
                        </p>
                      </td>
                      <td>
                        <p>{item.reason}</p>
                        {item.period_closed && <p>Kỳ đã chốt</p>}
                      </td>
                    </>
                  )}
                  <td>
                    <div className="branch-card-actions">
                      <Button
                        variant="secondary"
                        onClick={() => setSelected(item)}
                      >
                        {credit ? "Xem" : "Chi tiết & lịch sử"}
                      </Button>
                      {owner && !item.period_closed && (
                        <>
                          {((kind === "debit" &&
                            item.status === "acknowledged") ||
                            (kind !== "debit" && item.status === "draft")) && (
                            <Button
                              onClick={() =>
                                setDecision({ item, action: "approve" })
                              }
                            >
                              Duyệt phiếu
                            </Button>
                          )}
                          {!["void", "rejected"].includes(item.status) && (
                            <Button
                              variant="secondary"
                              onClick={() =>
                                setDecision({ item, action: "void" })
                              }
                            >
                              Hủy phiếu
                            </Button>
                          )}
                        </>
                      )}
                      {!owner &&
                        kind === "debit" &&
                        item.status === "pending_employee" && (
                          <>
                            <Button
                              onClick={() =>
                                setDecision({ item, action: "accept" })
                              }
                            >
                              Xác nhận khoản thu hồi
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                setDecision({ item, action: "dispute" })
                              }
                            >
                              Phản đối phiếu
                            </Button>
                          </>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {credit ? (
        <div className="credit-pagination">
          <select
            aria-label="Số phiếu mỗi trang"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {[20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / trang
              </option>
            ))}
          </select>
          <span>Tổng {query.data?.total ?? 0}</span>
          <PageNavigation
            page={page}
            pages={pages}
            onChange={setPage}
            busy={query.isFetching}
          />
        </div>
      ) : (
        query.data &&
        query.data.total > 30 && (
          <div className="branch-card-actions list-pagination">
            <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Trước
            </Button>
            <span>Trang {page}</span>
            <Button
              disabled={page * 30 >= query.data.total}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </Button>
          </div>
        )
      )}
      <Modal
        open={create}
        onClose={() => {
          if (!busy) setCreate(false);
        }}
        title={`Tạo ${titles[kind].toLowerCase()}`}
      >
        <VoucherEditor
          key={`${create}-${kind}-${month}`}
          kind={kind}
          month={month}
          busy={setBusy}
          saved={async () => {
            await refresh();
            setCreate(false);
          }}
        />
      </Modal>
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Chi tiết chứng từ"
      >
        {selected && (
          <>
            <p>
              {selected.name} · {selected.month} · {selected.reference}
            </p>
            <p>{selected.reason}</p>
            <p>
              Số tiền: {money(selected.amount_vnd)} · doanh nghiệp:{" "}
              {money(selected.employer_vnd)}
            </p>
            {selected.incident_title && <p>Hồ sơ: {selected.incident_title}</p>}
            {selected.assessment_score_bps !== null && (
              <p>KPI: {selected.assessment_score_bps / 100}%</p>
            )}
            {kind === "insurance" && (
              <p>
                BHXH {money(selected.details.social_employee_vnd || 0)} · BHYT{" "}
                {money(selected.details.health_employee_vnd || 0)} · BHTN{" "}
                {money(selected.details.unemployment_employee_vnd || 0)} · TNCN{" "}
                {money(selected.details.pit_vnd || 0)}
              </p>
            )}
            <ul>
              {selected.history.map((h, i) => (
                <li key={i}>
                  {h.created_at} · {h.action} · {h.reason}
                </li>
              ))}
            </ul>
          </>
        )}
      </Modal>
      <Modal
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title="Xác nhận quyết định"
      >
        {decision && (
          <Form
            key={`${decision.item.id}-${decision.action}`}
            label="Ghi nhận quyết định"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/payroll/vouchers/${decision.item.id}/${decision.action}`,
                  "POST",
                  {
                    version: decision.item.version,
                    reason: data.get("reason"),
                    legal_basis_checked: data.get("legal") === "on",
                    statutory_checked: data.get("statutory") === "on",
                  },
                );
                await refresh();
                setDecision(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {decision.item.name} · {decision.item.reference} ·{" "}
              {money(decision.item.amount_vnd)}
            </p>
            {decision.action === "approve" && kind === "debit" && (
              <label>
                <input type="checkbox" name="legal" required /> Tôi đã kiểm tra
                căn cứ bồi thường và sự xác nhận của nhân viên.
              </label>
            )}
            {decision.action === "approve" && kind === "insurance" && (
              <label>
                <input type="checkbox" name="statutory" required /> Tôi đã đối
                chiếu đầy đủ số bảo hiểm/thuế, kể cả khoản bằng 0.
              </label>
            )}
            <Field label="Lý do quyết định">
              <textarea name="reason" required minLength={10} maxLength={500} />
            </Field>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={async () => {
                await refresh();
                setDecision(null);
              }}
            >
              Tải lại danh sách
            </Button>
          </Form>
        )}
      </Modal>
    </div>
  );
}

function KpiEditor({
  month,
  busy,
  saved,
}: {
  month: string;
  busy: (b: boolean) => void;
  saved: () => Promise<void>;
}) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [key] = useState(() => crypto.randomUUID());
  const [criteria, setCriteria] = useState<KpiCriterion[]>([
    { name: "", target: "", actual: "", weight: "100" },
  ]);
  return (
    <Form
      label="Lưu đánh giá nháp"
      disabled={!employee}
      onSubmit={async (data) => {
        busy(true);
        try {
          await api(
            "/payroll/kpi",
            "POST",
            {
              employee_id: employee!.id,
              month,
              reference: data.get("reference"),
              note: data.get("note"),
              criteria,
            },
            true,
            key,
          );
          await saved();
        } finally {
          busy(false);
        }
      }}
    >
      <EmployeePicker value={employee} onChange={setEmployee} />
      <Field label="Mã đánh giá">
        <input name="reference" required minLength={3} maxLength={120} />
      </Field>
      <p>
        Trọng số cộng đủ 100%. Mỗi tiêu chí đạt tối đa 100%; điểm không tự tạo
        thưởng.
      </p>
      {criteria.map((criterion, index) => (
        <fieldset key={index}>
          <legend>Tiêu chí {index + 1}</legend>
          {(
            [
              ["name", "Tên tiêu chí"],
              ["target", "Mục tiêu"],
              ["actual", "Kết quả thực tế"],
              ["weight", "Trọng số %"],
            ] as const
          ).map(([name, label]) => (
            <Field label={label} key={name}>
              <input
                value={criterion[name]}
                type={name === "name" ? "text" : "number"}
                required
                minLength={name === "name" ? 2 : undefined}
                maxLength={name === "name" ? 120 : undefined}
                min={name === "actual" ? 0 : 0.0001}
                max={name === "weight" ? 100 : 1000000000}
                step="0.0001"
                onChange={(e) =>
                  setCriteria(
                    criteria.map((c, i) =>
                      i === index ? { ...c, [name]: e.target.value } : c,
                    ),
                  )
                }
              />
            </Field>
          ))}
          {criteria.length > 1 && (
            <Button
              variant="secondary"
              onClick={() =>
                setCriteria(criteria.filter((_, i) => i !== index))
              }
            >
              Bỏ tiêu chí {index + 1}
            </Button>
          )}
        </fieldset>
      ))}
      <Button
        variant="secondary"
        disabled={criteria.length >= 20}
        onClick={() =>
          setCriteria([
            ...criteria,
            { name: "", target: "", actual: "", weight: "" },
          ])
        }
      >
        Thêm tiêu chí
      </Button>
      <Field label="Ghi chú">
        <textarea name="note" maxLength={3000} />
      </Field>
    </Form>
  );
}

export function KpiPage() {
  const { me } = useWorkspace();
  const owner = me.role === "owner";
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [applied, setApplied] = useState({ search: "", status: "all" });
  const [month, setMonth] = useState(currentMonth);
  const [page, setPage] = useState(1);
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState<{
    item: KpiAssessment;
    action: string;
  } | null>(null);
  const query = useQuery({
    queryKey: ["payroll-kpi", month, page, applied],
    queryFn: () =>
      api<List<KpiAssessment>>(
        `/payroll/kpi?month=${month}&page=${page}&q=${encodeURIComponent(applied.search)}&status=${applied.status}`,
      ),
  });
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["payroll-kpi"] }),
      client.invalidateQueries({ queryKey: ["finance-kpi-picker"] }),
    ]);
  };
  const visible = query.data?.items || [];
  return (
    <>
      <PageHeading
        eyebrow="LƯƠNG"
        title="Đánh giá KPI"
        description="Tiêu chí và kết quả được nhập rõ ràng, duyệt riêng với khoản thưởng."
        action={
          owner && <Button onClick={() => setCreate(true)}>Tạo đánh giá</Button>
        }
      />
      <Field label="Tháng đánh giá">
        <CalendarField
          type="month"
          value={month}
          required
          onChange={(e) => {
            if (e.target.value) {
              setMonth(e.target.value);
              setPage(1);
            }
          }}
        />
      </Field>
      <ListFilters
        kpi
        apply={() => {
          setApplied({ search: search.trim(), status });
          setPage(1);
        }}
        search={search}
        setSearch={setSearch}
        status={status}
        setStatus={setStatus}
        reset={() => {
          setSearch("");
          setStatus("all");
          setApplied({ search: "", status: "all" });
          setPage(1);
          void query.refetch();
        }}
        disabled={!visible.length}
        exportData={() =>
          exportRows(`kpi-${month}-trang-${page}.csv`, [
            [
              "Nhân viên",
              "Mã đánh giá",
              "Điểm phần trăm",
              "Trạng thái",
              "Ghi chú",
            ],
            ...visible.map((item) => [
              item.name,
              item.reference,
              item.score_bps / 100,
              statuses[item.status],
              item.note,
            ]),
          ])
        }
      />
      <p className="pf-note">
        Bộ lọc áp dụng toàn bộ đánh giá trong tháng; CSV xuất trang đang xem.
        Điểm KPI không tự phát sinh thưởng; phiếu thưởng cần được lập và duyệt
        riêng.
      </p>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="pf-table-scroll"
          role="region"
          aria-label="Danh sách đánh giá KPI"
          tabIndex={0}
        >
          <table className="pf-table">
            <thead>
              <tr>
                <th>Nhân viên / đánh giá</th>
                <th>Trạng thái</th>
                <th>Điểm</th>
                <th>Tiêu chí và lịch sử</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!visible.length && (
                <tr>
                  <td colSpan={5} className="sidebar-list-empty">
                    Chưa có đánh giá trong tháng
                  </td>
                </tr>
              )}
              {visible.map((item) => (
                <tr key={item.id}>
                  <td>
                    <h3>
                      {item.name} · {item.reference}
                    </h3>
                  </td>
                  <td>
                    <Badge>{statuses[item.status]}</Badge>
                  </td>
                  <td>
                    <p>Điểm: {item.score_bps / 100}%</p>
                  </td>
                  <td>
                    <ul>
                      {item.criteria.map((c, i) => (
                        <li key={i}>
                          {c.name}: {c.actual}/{c.target} · trọng số {c.weight}%
                        </li>
                      ))}
                    </ul>
                    <p>{item.note}</p>
                    <details>
                      <summary>Lịch sử đánh giá</summary>
                      <ul>
                        {item.history.map((h, i) => (
                          <li key={i}>
                            {h.created_at} · {h.action} · {h.reason}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                  <td>
                    {owner && item.status !== "void" && (
                      <div className="branch-card-actions">
                        {item.status === "draft" && (
                          <Button
                            onClick={() =>
                              setDecision({ item, action: "approve" })
                            }
                          >
                            Duyệt đánh giá
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          onClick={() => setDecision({ item, action: "void" })}
                        >
                          Hủy đánh giá
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.data && query.data.total > 30 && (
        <div className="branch-card-actions list-pagination">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            disabled={page * 30 >= query.data.total}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      <Modal
        open={create}
        onClose={() => {
          if (!busy) setCreate(false);
        }}
        title="Tạo đánh giá KPI"
      >
        <KpiEditor
          key={`${create}-${month}`}
          month={month}
          busy={setBusy}
          saved={async () => {
            await refresh();
            setCreate(false);
          }}
        />
      </Modal>
      <Modal
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title="Quyết định đánh giá"
      >
        {decision && (
          <Form
            key={`${decision.item.id}-${decision.action}`}
            label="Ghi nhận quyết định"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/payroll/kpi/${decision.item.id}/${decision.action}`,
                  "POST",
                  {
                    version: decision.item.version,
                    reason: data.get("reason"),
                  },
                );
                await refresh();
                setDecision(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {decision.item.name} · {decision.item.reference}
            </p>
            <Field label="Lý do quyết định">
              <textarea name="reason" required minLength={10} maxLength={500} />
            </Field>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={async () => {
                await refresh();
                setDecision(null);
              }}
            >
              Tải lại danh sách
            </Button>
          </Form>
        )}
      </Modal>
    </>
  );
}

export function CompanyPayrollPage() {
  const [month, setMonth] = useState(currentMonth);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState("");
  const [detail, setDetail] = useState<CompanyPayroll["items"][number] | null>(
    null,
  );
  const query = useQuery({
    queryKey: ["payroll-company", month],
    queryFn: () => api<CompanyPayroll>(`/payroll/company?month=${month}`),
  });
  const visible =
    query.data?.items.filter(
      (b) =>
        (!branchId || b.id === branchId) &&
        b.name
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi")),
    ) || [];
  const totals = visible.reduce(
    (sum, b) => ({
      draft: sum.draft + b.draft_vnd,
      approved: sum.approved + b.approved_vnd,
      paid: sum.paid + b.paid_vnd,
      remaining: sum.remaining + b.remaining_vnd,
      slips: sum.slips + b.slips,
    }),
    { draft: 0, approved: 0, paid: 0, remaining: 0, slips: 0 },
  );
  return (
    <>
      <PageHeading
        eyebrow="LƯƠNG"
        title="Bảng lương theo công ty"
        description="Tổng hợp cơ sở thuộc quyền sở hữu trong doanh nghiệp đang chọn. Tiền nháp tách khỏi tiền đã chốt."
      />
      <section className="pf-toolbar">
        <Field label="Tháng tổng hợp">
          <CalendarField
            type="month"
            value={month}
            required
            onChange={(e) => {
              if (e.target.value) {
                setMonth(e.target.value);
                setDetail(null);
              }
            }}
          />
        </Field>
        <Field label="Chi nhánh">
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
          >
            <option value="">Tất cả chi nhánh</option>
            {query.data?.items.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tìm chi nhánh">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tên chi nhánh…"
          />
        </Field>
        <Button
          variant="secondary"
          onClick={() => {
            setSearch("");
            setBranchId("");
            void query.refetch();
          }}
        >
          Đặt lại / tải lại
        </Button>
        <Button
          disabled={!visible.length}
          onClick={() =>
            exportRows(`luong-cong-ty-${month}.csv`, [
              [
                "Chi nhánh",
                "Số phiếu",
                "Tiền nháp",
                "Đã chốt",
                "Đã trả",
                "Còn phải trả",
              ],
              ...visible.map((b) => [
                b.name,
                b.slips,
                b.draft_vnd,
                b.approved_vnd,
                b.paid_vnd,
                b.remaining_vnd,
              ]),
            ])
          }
        >
          Xuất CSV theo bộ lọc
        </Button>
      </section>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <h2>{query.data.organization_name}</h2>
            <div className="pf-summary">
              {[
                ["Tiền nháp", totals.draft],
                ["Đã chốt", totals.approved],
                ["Đã trả", totals.paid],
                ["Còn phải trả", totals.remaining],
              ].map(([label, value]) => (
                <article className="panel padded" key={label}>
                  <span>{label}</span>
                  <strong>{money(Number(value))}</strong>
                </article>
              ))}
            </div>
            <p className="pf-note">
              Tổng của {visible.length} chi nhánh theo bộ lọc · {totals.slips}{" "}
              phiếu. Bảng này tổng hợp theo cơ sở, không tự tính lại tiền hoặc
              thay đổi kỳ đã chốt.
            </p>
            <div
              className="pf-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Tổng hợp lương công ty"
            >
              <table className="pf-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Chi nhánh</th>
                    <th>Số phiếu</th>
                    <th>Tiền nháp</th>
                    <th>Đã chốt</th>
                    <th>Đã trả</th>
                    <th>Còn phải trả</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.length ? (
                    visible.map((b, i) => (
                      <tr key={b.id}>
                        <td>{i + 1}</td>
                        <td>
                          <strong>{b.name}</strong>
                        </td>
                        <td>{b.slips}</td>
                        <td>{money(b.draft_vnd)}</td>
                        <td>{money(b.approved_vnd)}</td>
                        <td>{money(b.paid_vnd)}</td>
                        <td>{money(b.remaining_vnd)}</td>
                        <td>
                          <Button
                            variant="secondary"
                            onClick={() => setDetail(b)}
                          >
                            Chi tiết tổng hợp
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8}>
                        <Empty
                          title="Chưa có chi nhánh phù hợp"
                          description="Đổi tháng hoặc đặt lại bộ lọc."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )
      )}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title="Chi tiết tổng hợp chi nhánh"
      >
        {detail && (
          <>
            <h3>{detail.name}</h3>
            <p>
              Kỳ {month} · {detail.slips} phiếu
            </p>
            <p>
              Nháp {money(detail.draft_vnd)} · đã chốt{" "}
              {money(detail.approved_vnd)}
            </p>
            <p>
              Đã trả {money(detail.paid_vnd)} · còn phải trả{" "}
              {money(detail.remaining_vnd)}
            </p>
            <p>
              Để xử lý từng phiếu, chọn chi nhánh tương ứng trong bộ chọn cơ sở
              của ứng dụng rồi mở Bảng lương theo chi nhánh.
            </p>
          </>
        )}
      </Modal>
    </>
  );
}
