import { CalendarField } from "../CalendarField";
import "./payroll-policy.css";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Eye, Pencil } from "lucide-react";
import { api } from "../api";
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
  PayrollPolicy,
  PayrollPolicyKind,
  PayrollPolicyPreview,
} from "../types";
import { payrollPolicyLinks } from "../payroll-policy-links";
import { localInput, date } from "../time";
import { useWorkspace } from "../workspace";

const standardMonths = Array.from({ length: 12 }, (_, index) => index + 1);

const money = (n: number) => n.toLocaleString("vi-VN") + " VND";
function policyValue(row: PayrollPolicy) {
  const c = row.config;
  if (c.amount_vnd !== undefined) return money(c.amount_vnd);
  if (c.percent) return `${c.percent}%`;
  if (c.multiplier) return `Hệ số ${c.multiplier}`;
  if (c.days) return `${c.days} công × ${c.hours} giờ`;
  if (c.targets)
    return `${c.targets.length} chức vụ · ${c.targets.reduce((sum, target) => sum + target.headcount, 0)} người mục tiêu`;
  return c.handling === "incident_only"
    ? "Theo hồ sơ sự cố"
    : "Theo dõi khoản còn phải trả";
}

function Editor({
  kind,
  latest,
  busy,
  saved,
}: {
  kind: PayrollPolicyKind;
  latest?: PayrollPolicy;
  busy: (b: boolean) => void;
  saved: () => Promise<void>;
}) {
  const [key] = useState(() => crypto.randomUUID());
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{ id: string; name: string }[]>(
    latest?.recipients || [],
  );
  const [targets, setTargets] = useState(
    latest?.config.targets || [{ position: "", headcount: 1 }],
  );
  const employeeMode =
    kind === "allowance" || kind === "raises" || kind === "union";
  const employees = useQuery({
    queryKey: ["policy-employees", search, page],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?active=true&has_account=true&page_size=30&page=${page}&q=${encodeURIComponent(search)}`,
      ),
    enabled: employeeMode,
  });
  const today = localInput(new Date().toISOString()).slice(0, 10);
  return (
    <Form
      label="Lưu phiên bản cấu hình"
      disabled={employeeMode && !selected.length}
      onSubmit={async (d) => {
        const amount = Number(d.get("amount"));
        let config: PayrollPolicy["config"] = {};
        if (kind === "fines") config = { handling: "incident_only" };
        if (kind === "hold") config = { handling: "outstanding_only" };
        if (kind === "allowance")
          config = {
            amount_vnd: amount,
            employee_ids: selected.map((e) => e.id),
          };
        if (kind === "raises")
          config = {
            percent: String(d.get("percent")),
            employee_ids: selected.map((e) => e.id),
          };
        if (kind === "union")
          config = {
            employee_ids: selected.map((e) => e.id),
            amount_vnd: amount,
            agreement_reference: String(d.get("agreement")),
            apply_on_payroll: d.get("apply_on_payroll") === "on",
          };
        if (kind === "standard")
          config = {
            days: String(d.get("days")),
            hours: String(d.get("hours")),
            monthly_days: standardMonths.map(
              (month) => String(d.get(`standard-month-${month}`) || "") || null,
            ),
          };
        if (kind === "factor")
          config = {
            multiplier: String(d.get("multiplier")),
            agreement_reference: String(d.get("agreement")),
            apply_on_payroll: d.get("apply_on_payroll") === "on",
          };
        if (kind === "budget") config = { amount_vnd: amount };
        if (kind === "staffing") config = { targets };
        busy(true);
        try {
          await api(
            "/payroll-policies",
            "POST",
            {
              kind,
              expected_version: latest?.version || 0,
              effective_day: d.get("effective"),
              active: d.get("active") === "on",
              config,
              reference: d.get("reference"),
              reason: d.get("reason"),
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
      <Field label="Ngày hiệu lực">
        <CalendarField
          name="effective"
          type="date"
          min={
            latest && latest.effective_day > today
              ? latest.effective_day
              : today
          }
          defaultValue={
            latest && latest.effective_day > today
              ? latest.effective_day
              : today
          }
          required
        />
      </Field>
      <label>
        <input
          name="active"
          type="checkbox"
          defaultChecked={latest?.active ?? false}
        />{" "}
        Bật cấu hình từ ngày hiệu lực
      </label>
      {["allowance", "union", "budget"].includes(kind) && (
        <Field label="Số tiền VND">
          <input
            name="amount"
            type="number"
            step={1}
            min={kind === "allowance" ? 1 : 0}
            max={1000000000000}
            defaultValue={latest?.config.amount_vnd}
            required
          />
        </Field>
      )}
      {kind === "raises" && (
        <Field label="Tỷ lệ tăng %">
          <input
            name="percent"
            type="number"
            step="0.0001"
            min="0.0001"
            max={100}
            defaultValue={latest?.config.percent}
            required
          />
        </Field>
      )}
      {kind === "standard" && (
        <>
          <Field label="Số công mặc định mỗi tháng">
            <input
              name="days"
              type="number"
              step="0.01"
              min="0.01"
              max={31}
              defaultValue={latest?.config.days}
              required
            />
          </Field>
          <Field label="Giờ tham chiếu mỗi công">
            <input
              name="hours"
              type="number"
              step="0.01"
              min="0.01"
              max={24}
              defaultValue={latest?.config.hours}
              required
            />
          </Field>
          <fieldset className="standard-workdays-months">
            <legend>Số công chuẩn từng tháng</legend>
            <p className="muted">Để trống tháng dùng số công mặc định.</p>
            <div>
              {standardMonths.map((month) => (
                <Field key={month} label={`Tháng ${month}`}>
                  <input
                    type="number"
                    name={`standard-month-${month}`}
                    step="0.01"
                    min="0.01"
                    max={31}
                    defaultValue={
                      latest?.config.monthly_days?.[month - 1] ?? ""
                    }
                  />
                </Field>
              ))}
            </div>
          </fieldset>
        </>
      )}
      {kind === "factor" && (
        <Field label="Hệ số tham chiếu">
          <input
            name="multiplier"
            type="number"
            step="0.0001"
            min="0.0001"
            max={10}
            defaultValue={latest?.config.multiplier}
            required
          />
        </Field>
      )}
      {["factor", "union"].includes(kind) && (
        <Field label="Tham chiếu thỏa thuận">
          <input
            name="agreement"
            minLength={3}
            maxLength={120}
            defaultValue={latest?.config.agreement_reference}
            required
          />
        </Field>
      )}
      {employeeMode && (
        <>
          <Field label="Tìm người nhận cấu hình">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </Field>
          {employees.error ? (
            <ErrorBox
              error={employees.error}
              retry={() => employees.refetch()}
            />
          ) : employees.isLoading ? (
            <Loading />
          ) : (
            <Field label="Thêm người nhận">
              <select
                value=""
                onChange={(e) => {
                  const employee = employees.data?.items.find(
                    (item) => item.id === e.target.value,
                  );
                  if (
                    employee &&
                    selected.length < 200 &&
                    !selected.some((item) => item.id === employee.id)
                  )
                    setSelected([...selected, employee]);
                }}
              >
                <option value="">Chọn để thêm vào danh sách</option>
                {employees.data?.items.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code} · {e.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {employees.data && employees.data.total > 30 && (
            <div className="branch-card-actions list-pagination">
              <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
                Trước
              </Button>
              <span>Trang {page}</span>
              <Button
                disabled={page * 30 >= employees.data.total}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </div>
          )}
          <p>Đã chọn {selected.length}/200</p>
          {selected.map((e) => (
            <div key={e.id} className="branch-card-actions">
              <span>
                {employees.data?.items.find((item) => item.id === e.id)?.name ||
                  e.name}
              </span>
              <Button
                variant="secondary"
                onClick={() =>
                  setSelected(selected.filter((item) => item.id !== e.id))
                }
              >
                Bỏ người nhận
              </Button>
            </div>
          ))}
        </>
      )}
      {kind === "staffing" && (
        <>
          {targets.map((target, i) => (
            <fieldset key={i}>
              <legend>Mục tiêu {i + 1}</legend>
              <Field label="Chức vụ định biên">
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={target.position}
                  onChange={(e) =>
                    setTargets(
                      targets.map((t, n) =>
                        n === i ? { ...t, position: e.target.value } : t,
                      ),
                    )
                  }
                />
              </Field>
              <Field label="Số người mục tiêu">
                <input
                  type="number"
                  required
                  min={0}
                  max={10000}
                  step={1}
                  value={target.headcount}
                  onChange={(e) =>
                    setTargets(
                      targets.map((t, n) =>
                        n === i
                          ? { ...t, headcount: Number(e.target.value) }
                          : t,
                      ),
                    )
                  }
                />
              </Field>
              {targets.length > 1 && (
                <Button
                  variant="secondary"
                  onClick={() => setTargets(targets.filter((_, n) => n !== i))}
                >
                  Bỏ mục tiêu {i + 1}
                </Button>
              )}
            </fieldset>
          ))}
          <Button
            disabled={targets.length >= 50}
            variant="secondary"
            onClick={() =>
              setTargets([...targets, { position: "", headcount: 1 }])
            }
          >
            Thêm mục tiêu
          </Button>
        </>
      )}
      {["union", "factor"].includes(kind) && (
        <label>
          <input
            name="apply_on_payroll"
            type="checkbox"
            defaultChecked={latest?.config.apply_on_payroll || false}
          />{" "}
          Áp dụng trong công thức lương{" "}
          {kind === "union"
            ? "(chi phí công đoàn doanh nghiệp, không trừ nhân viên)"
            : "từ ngày hiệu lực"}
        </label>
      )}
      <Field label="Mã căn cứ cấu hình">
        <input
          name="reference"
          required
          minLength={3}
          maxLength={120}
          defaultValue={latest?.reference}
        />
      </Field>
      <Field label="Lý do cấu hình">
        <textarea name="reason" required minLength={10} maxLength={1000} />
      </Field>
    </Form>
  );
}

import { PayrollFundPage } from "./PayrollFund";
export function PayrollPolicyPage({ kind }: { kind: PayrollPolicyKind }) {
  return kind === "budget" ? (
    <PayrollFundPage />
  ) : (
    <PolicyDirectory kind={kind} />
  );
}
function PolicyDirectory({ kind }: { kind: PayrollPolicyKind }) {
  const { me } = useWorkspace();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [filters, setFilters] = useState({ search: "", status: "all" });
  const [detail, setDetail] = useState<string | null>(null);
  const client = useQueryClient();
  const info = payrollPolicyLinks.find((i) => i.kind === kind)!;
  const [page, setPage] = useState(1);
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState(() =>
    localInput(new Date().toISOString()).slice(0, 7),
  );
  const [preview, setPreview] = useState<PayrollPolicyPreview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["payroll-policy", me.branch.id, kind, page, filters],
    enabled: me.role === "owner",
    queryFn: () => {
      const params = new URLSearchParams({ kind, page: String(page) });
      if (filters.search) params.set("q", filters.search);
      if (filters.status !== "all")
        params.set("active", String(filters.status === "active"));
      return api<{
        items: PayrollPolicy[];
        has_more: boolean;
        latest: PayrollPolicy | null;
      }>(`/payroll-policies?${params}`);
    },
  });
  const standard = kind === "standard";
  const latest = query.data?.latest ?? undefined;
  const rows = query.data?.items || [];
  if (me.role !== "owner")
    return (
      <Empty
        title="Chỉ chủ cơ sở được cấu hình tính lương"
        description="Quản lý được ủy quyền không được thay đổi cấu hình tài chính của cơ sở."
      />
    );

  return (
    <div
      className={
        standard
          ? "payroll-policy-page standard-workdays"
          : "payroll-policy-page"
      }
    >
      <PageHeading
        eyebrow="CẤU HÌNH TÍNH LƯƠNG"
        title={info.label}
        description={info.description}
        action={
          <Button
            disabled={!query.data || !!query.error || page !== 1}
            onClick={() => setCreate(true)}
          >
            {standard
              ? "Thêm cấu hình"
              : latest
                ? "Tạo phiên bản mới"
                : "Tạo cấu hình"}
          </Button>
        }
      />
      {!standard && (
        <section className="panel padded policy-context">
          <div>
            <span>Cơ sở áp dụng</span>
            <strong>{me.branch.name}</strong>
          </div>
          <div>
            <span>Phiên bản mới nhất</span>
            <strong>
              {latest
                ? `v${latest.version}`
                : query.data
                  ? "Chưa có cấu hình"
                  : "—"}
            </strong>
          </div>
          <div>
            <span>Quy trình</span>
            <strong>Lưu phiên bản → kiểm tra hiệu lực</strong>
          </div>
        </section>
      )}
      <section
        className="panel padded policy-filter"
        aria-label="Lọc lịch sử cấu hình"
      >
        {standard ? (
          <div className="standard-workdays-scope">
            <span>Phạm vi áp dụng</span>
            <strong>{me.branch.name}</strong>
          </div>
        ) : (
          <Field label="Tìm mã căn cứ, lý do hoặc người nhận">
            <input
              value={search}
              maxLength={120}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nhập nội dung cần tìm…"
            />
          </Field>
        )}
        <Field label="Trạng thái cấu hình">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Bật từ ngày hiệu lực</option>
            <option value="inactive">Tắt từ ngày hiệu lực</option>
          </select>
        </Field>
        <Button
          onClick={() => {
            setFilters({ search: search.trim(), status });
            setPage(1);
          }}
        >
          Lọc
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setSearch("");
            setStatus("all");
            if (page === 1 && !filters.search && filters.status === "all")
              void query.refetch();
            setFilters({ search: "", status: "all" });
            setPage(1);
          }}
        >
          Đặt lại và tải lại
        </Button>
        {!standard && (
          <p>Bộ lọc áp dụng cho toàn bộ lịch sử cấu hình của cơ sở.</p>
        )}
      </section>
      {message && (
        <p className="success-note" role="status">
          {message}
        </p>
      )}
      {!!error && (
        <ErrorBox
          error={error}
          retry={() => {
            setError(null);
            setPreview(null);
            void query.refetch();
          }}
        />
      )}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <>
          <div
            className="policy-table-wrap"
            role="region"
            aria-label="Lịch sử cấu hình tính lương"
            tabIndex={0}
          >
            {standard ? (
              <table className="standard-workdays-table">
                <thead>
                  <tr>
                    <th rowSpan={2} scope="col">
                      Phiên bản
                    </th>
                    <th rowSpan={2} scope="col">
                      Phạm vi áp dụng
                    </th>
                    <th rowSpan={2} scope="col">
                      Hiệu lực từ
                    </th>
                    <th rowSpan={2} scope="col">
                      Giờ / công
                    </th>
                    <th colSpan={12} scope="colgroup">
                      Số công chuẩn từng tháng
                    </th>
                    <th rowSpan={2} scope="col">
                      Thao tác
                    </th>
                  </tr>
                  <tr>
                    {standardMonths.map((month) => (
                      <th key={month} scope="col">
                        T{month}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!rows.length && (
                    <tr>
                      <td colSpan={17}>
                        {latest
                          ? "Không có phiên bản phù hợp bộ lọc"
                          : "Chưa có cấu hình số công chuẩn"}
                      </td>
                    </tr>
                  )}
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <th scope="row">v{row.version}</th>
                      <td>{me.branch.name}</td>
                      <td>
                        {date(row.effective_day + "T00:00:00+07:00", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                        <small>
                          {row.active
                            ? "Bật từ ngày hiệu lực"
                            : "Tắt từ ngày hiệu lực"}
                        </small>
                      </td>
                      <td>{row.config.hours ?? "—"}</td>
                      {standardMonths.map((month) => (
                        <td key={month}>
                          {row.config.monthly_days?.[month - 1] ??
                            row.config.days ??
                            "—"}
                        </td>
                      ))}
                      <td>
                        <Button
                          variant="secondary"
                          aria-label="Chi tiết"
                          title="Chi tiết"
                          onClick={() => setDetail(row.id)}
                        >
                          <Eye size={15} aria-hidden="true" />
                        </Button>
                        {row.id === latest?.id && !query.error && (
                          <Button
                            variant="secondary"
                            aria-label="Sửa"
                            title="Sửa"
                            onClick={() => setCreate(true)}
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="policy-table">
                <thead>
                  <tr>
                    {[
                      "Phiên bản",
                      "Mã căn cứ",
                      "Ngày hiệu lực",
                      "Trạng thái",
                      "Giá trị cấu hình",
                      "Phạm vi áp dụng",
                      "Thao tác",
                    ].map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!rows.length && (
                    <tr>
                      <td colSpan={7} className="sidebar-list-empty">
                        {latest
                          ? "Không có phiên bản phù hợp bộ lọc"
                          : "Chưa cấu hình"}
                      </td>
                    </tr>
                  )}
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>v{row.version}</td>
                      <td>{row.reference}</td>
                      <td>{date(row.effective_day + "T00:00:00+07:00")}</td>
                      <td>
                        <Badge>
                          {row.active
                            ? "Bật từ ngày hiệu lực"
                            : "Tắt từ ngày hiệu lực"}
                        </Badge>
                      </td>
                      <td>{policyValue(row)}</td>
                      <td>
                        {row.config.employee_ids
                          ? `${row.recipients.length} người nhận`
                          : "Toàn cơ sở"}
                      </td>
                      <td>
                        <Button
                          variant="secondary"
                          onClick={() => setDetail(row.id)}
                        >
                          Chi tiết phiên bản {row.version}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {rows
            .filter((row) => row.id === detail)
            .map((row) => (
              <Modal
                open
                key={row.id}
                title={`Chi tiết cấu hình · phiên bản ${row.version}`}
                onClose={() => {
                  if (!busy) setDetail(null);
                }}
              >
                <article className="policy-detail">
                  {!!error && <ErrorBox error={error} />}
                  <h2>
                    Phiên bản {row.version} · {row.reference}
                  </h2>
                  <Badge>
                    {row.active
                      ? "Bật từ ngày hiệu lực"
                      : "Tắt từ ngày hiệu lực"}
                  </Badge>
                  <p>
                    Hiệu lực {row.effective_day} · {row.reason}
                  </p>
                  {row.config.amount_vnd !== undefined && (
                    <p>Số tiền: {money(row.config.amount_vnd)}</p>
                  )}
                  {row.config.apply_on_payroll !== undefined && (
                    <p>
                      {row.config.apply_on_payroll
                        ? "Áp dụng công thức lương"
                        : "Chỉ tham chiếu, chưa áp dụng"}
                    </p>
                  )}
                  {row.config.percent && <p>Tỷ lệ: {row.config.percent}%</p>}
                  {row.config.multiplier && (
                    <p>Hệ số lương: {row.config.multiplier}</p>
                  )}
                  {row.config.days && (
                    <p>
                      Công chuẩn lương tháng: {row.config.days} ngày ×{" "}
                      {row.config.hours} giờ
                    </p>
                  )}
                  {row.config.agreement_reference && (
                    <p>Thỏa thuận: {row.config.agreement_reference}</p>
                  )}
                  {row.config.employee_ids && (
                    <p>
                      Số người nhận được lưu: {row.config.employee_ids.length}
                    </p>
                  )}
                  {row.config.targets?.map((t) => (
                    <p key={t.position}>
                      {t.position}: {t.headcount} người
                    </p>
                  ))}
                  {latest?.id === row.id &&
                    row.active &&
                    ["allowance", "raises"].includes(kind) && (
                      <>
                        <Field label="Tháng xem trước">
                          <CalendarField
                            type="month"
                            value={month}
                            required
                            onChange={(e) => {
                              if (e.target.value) {
                                setMonth(e.target.value);
                                setPreview(null);
                              }
                            }}
                          />
                        </Field>
                        <Button
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            setError(null);
                            setMessage("");
                            try {
                              setPreview(
                                await api<PayrollPolicyPreview>(
                                  `/payroll-policies/${row.id}/preview?month=${month}`,
                                ),
                              );
                              setDetail(null);
                            } catch (e) {
                              setError(e);
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          Xem trước đề xuất
                        </Button>
                      </>
                    )}
                </article>
              </Modal>
            ))}
        </>
      )}
      <div className="branch-card-actions policy-pagination list-pagination">
        <Button
          variant="secondary"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Trước
        </Button>
        <span>Trang {page}</span>
        <Button
          variant="secondary"
          disabled={!query.data?.has_more}
          onClick={() => setPage(page + 1)}
        >
          Sau
        </Button>
      </div>
      {kind === "fines" && (
        <Link to="/incidents">Mở hồ sơ sự cố và bồi thường</Link>
      )}
      {kind === "hold" && (
        <Link to="/payroll/outstanding">Xem số lương còn phải trả</Link>
      )}
      {kind === "budget" && (
        <Link to="/reports/fund">Đối chiếu báo cáo quỹ lương</Link>
      )}
      {kind === "staffing" && (
        <Link to="/reports/staffing">Đối chiếu báo cáo định biên</Link>
      )}
      <Modal
        open={create}
        onClose={() => {
          if (!busy) setCreate(false);
        }}
        title={latest ? "Tạo phiên bản cấu hình mới" : "Tạo cấu hình"}
      >
        <p>{info.description}</p>
        <Editor
          key={`${create}-${latest?.id}-${kind}`}
          kind={kind}
          latest={latest}
          busy={setBusy}
          saved={async () => {
            await client.invalidateQueries({ queryKey: ["payroll-policy"] });
            setCreate(false);
          }}
        />
      </Modal>
      <Modal
        open={!!preview}
        onClose={() => {
          if (!busy) setPreview(null);
        }}
        title="Xem trước thay đổi"
      >
        <p>
          {kind === "allowance"
            ? "Xác nhận chỉ tạo phiếu cộng nháp, chưa cộng vào lương."
            : "Xác nhận tạo đơn giá có hiệu lực mới; kỳ đã chốt được giữ nguyên."}
        </p>
        {preview && (
          <Form
            key={preview.fingerprint}
            label="Xác nhận thực hiện đề xuất"
            onSubmit={async () => {
              setBusy(true);
              try {
                const response = await api<{
                  results: unknown[];
                  replayed: boolean;
                }>(`/payroll-policies/${preview.policy_id}/apply`, "POST", {
                  version: preview.version,
                  month: preview.month,
                  fingerprint: preview.fingerprint,
                });
                setMessage(
                  `Đã ghi nhận ${response.results.length} ${kind === "allowance" ? "phiếu cộng nháp" : "đơn giá"}${response.replayed ? " (kết quả lần trước)" : ""}.`,
                );
                await client.invalidateQueries({ queryKey: ["payroll"] });
                await client.invalidateQueries({
                  queryKey: ["payroll-vouchers"],
                });
                setPreview(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              Kỳ {preview.month} · phiên bản {preview.version}
            </p>
            {preview.items.map((item) => (
              <p key={item.employee_id}>
                {item.name}: {kind === "raises" && `${money(item.before)} → `}
                {money(item.amount_vnd)}
                {item.basis === "monthly"
                  ? "/tháng"
                  : item.basis === "hourly"
                    ? "/giờ"
                    : ""}
              </p>
            ))}
            <label>
              <input type="checkbox" required /> Tôi đã kiểm tra căn cứ và danh
              sách đề xuất.
            </label>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setPreview(null)}
            >
              Đóng để xem trước lại
            </Button>
          </Form>
        )}
      </Modal>
    </div>
  );
}
