import { CalendarField } from "../CalendarField";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  TrendingUp,
  RotateCcw,
  Wallet,
  Clock3,
} from "lucide-react";
import "./admin-revenue.css";
import { AdminPagination } from "./AdminPagination";
import "./admin-accounts.css";
const currentMonth = () =>
  new Date()
    .toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" })
    .slice(0, 7);
const money = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    value,
  );
type Receipt = {
  id: string;
  organization_name: string;
  amount_vnd: number;
  reference: string;
  note: string;
  received_at: string;
  reversal_of: string | null;
  reversed: boolean;
};
type Report = {
  month: string;
  net_vnd: number;
  gross_vnd: number;
  reversed_vnd: number;
  total: number;
  page_size: number;
  items: Receipt[];
};
export function AdminRevenue({ compact = false }: { compact?: boolean }) {
  const client = useQueryClient();
  const [month, setMonth] = useState(currentMonth);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [reversing, setReversing] = useState<Receipt | null>(null);
  const [notice, setNotice] = useState("");
  const [orgPage, setOrgPage] = useState(1);
  const [orgSearch, setOrgSearch] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [receivedTime, setReceivedTime] = useState("");
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const monthTitle = `Tháng ${String(monthNumber).padStart(2, "0")} / ${year}`;
  function moveMonth(delta: number) {
    const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    setMonth(date.toISOString().slice(0, 7));
    setPage(1);
  }
  const q = useQuery({
    queryKey: ["admin-revenue", month, page],
    queryFn: () => api<Report>(`/admin/revenue?month=${month}&page=${page}`),
  });
  const orgs = useQuery({
    queryKey: ["admin-revenue-organizations", orgPage, orgSearch],
    queryFn: () =>
      api<{ items: { id: string; name: string }[]; total: number }>(
        `/organizations?page=${orgPage}&search=${encodeURIComponent(orgSearch)}`,
      ),
    enabled: creating,
  });
  async function refresh() {
    await client.invalidateQueries({ queryKey: ["admin-revenue"] });
  }
  return (
    <section className={`ac-panel acr-revenue ${compact ? "is-compact" : ""}`}>
      <div className="ac-panel-title">
        <div>
          <span className="acr-eyebrow">SỔ THU NỀN TẢNG</span>
          <h2>Thu nhập phí dịch vụ KHub</h2>
          <p>
            Chỉ tổng hợp sổ thu nền tảng; không phải lương quản lý hoặc doanh
            thu bán hàng cơ sở.
          </p>
        </div>
        {
          <button
            className="ac-button acr-primary"
            onClick={() => {
              setReceivedDate("");
              setReceivedTime("");
              setCreating(true);
            }}
          >
            <Plus size={18} /> Ghi nhận khoản thu
          </button>
        }
      </div>
      <div className="acr-period">
        <div className="acr-period-heading">
          <CalendarDays size={21} />
          <div>
            <strong>{monthTitle}</strong>
            <small>Giờ Việt Nam · Asia/Ho_Chi_Minh (UTC+07:00)</small>
          </div>
        </div>
        <div className="acr-period-controls">
          <button
            className="acr-icon-button"
            aria-label="Tháng trước"
            disabled={month === "2000-01"}
            onClick={() => moveMonth(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <label>
            Kỳ báo cáo{" "}
            <CalendarField
              type="month"
              aria-label="Kỳ thu nhập"
              value={month}
              min="2000-01"
              max="2100-12"
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setPage(1);
                }
              }}
            />
          </label>
          <button
            className="acr-icon-button"
            aria-label="Tháng sau"
            disabled={month === "2100-12"}
            onClick={() => moveMonth(1)}
          >
            <ChevronRight size={18} />
          </button>
          <button
            className="acr-current"
            onClick={() => {
              setMonth(currentMonth());
              setPage(1);
            }}
          >
            Tháng hiện tại
          </button>
        </div>
        <p className="acr-period-range">
          Từ{" "}
          <b>
            00:00 ngày 01/{String(monthNumber).padStart(2, "0")}/{year}
          </b>{" "}
          đến hết{" "}
          <b>
            23:59:59 ngày {lastDay}/{String(monthNumber).padStart(2, "0")}/
            {year}
          </b>
          . Chứng từ lúc 00:00 ngày đầu tháng tiếp theo thuộc kỳ sau.
        </p>
      </div>
      {q.isLoading ? (
        <Loading />
      ) : q.error ? (
        <ErrorBox error={q.error} retry={() => void q.refetch()} />
      ) : (
        <>
          <div className="acr-metrics">
            {[
              {
                label: "Tổng thu đã ghi nhận",
                value: q.data?.gross_vnd || 0,
                tone: "green",
                icon: TrendingUp,
                detail: "Các khoản thu dương trong kỳ",
              },
              {
                label: "Khoản đảo trong kỳ",
                value: q.data?.reversed_vnd || 0,
                tone: "amber",
                icon: RotateCcw,
                detail: "Điều chỉnh giảm theo ngày đảo",
              },
              {
                label: "Thu nhập ròng trong kỳ",
                value: q.data?.net_vnd || 0,
                tone: "blue",
                icon: Wallet,
                detail: "Tổng thu trừ khoản đảo trong kỳ",
              },
            ].map((x) => (
              <div className={`acr-metric ${x.tone}`} key={x.label}>
                <div>
                  <span>{x.label}</span>
                  <x.icon size={22} />
                </div>
                <strong>{money(x.value)}</strong>
                <small>{x.detail}</small>
              </div>
            ))}
          </div>
          <div className="acr-ledger-note">
            <Clock3 size={19} />
            <p>
              {q.data?.total || 0} bút toán trong kỳ. Chưa có kết nối cổng thanh
              toán; ghi nhận chứng từ không thu tiền tự động. Khoản đảo được
              tính vào ngày điều chỉnh, không sửa kỳ cũ.
            </p>
          </div>
          <div className="acr-actions">
            <span>
              {q.data?.total || 0} bút toán · {monthTitle}
            </span>
            <div>
              <button
                className="ac-button acr-refresh"
                disabled={q.isFetching}
                onClick={() => void q.refetch()}
              >
                <RefreshCw size={16} />
                {q.isFetching ? "Đang cập nhật…" : "Làm mới"}
              </button>
            </div>
          </div>
          {!compact && (
            <>
              <div className="ac-table-scroll">
                <table className="ac-table">
                  <thead>
                    <tr>
                      <th>Thời điểm thu (UTC+7)</th>
                      <th>Doanh nghiệp</th>
                      <th>Chứng từ</th>
                      <th>Số tiền</th>
                      <th>Ghi chú</th>
                      <th>Điều chỉnh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {q.data?.items.map((r) => (
                      <tr key={r.id}>
                        <td>
                          {new Date(r.received_at).toLocaleString("vi-VN", {
                            timeZone: "Asia/Ho_Chi_Minh",
                            hour12: false,
                          })}
                        </td>
                        <td>{r.organization_name}</td>
                        <td>{r.reference}</td>
                        <td>{money(r.amount_vnd)}</td>
                        <td>{r.note}</td>
                        <td>
                          {r.reversal_of ? (
                            "Bút toán đảo"
                          ) : r.reversed ? (
                            "Đã đảo"
                          ) : (
                            <button
                              className="ac-button acr-reverse"
                              onClick={() => setReversing(r)}
                            >
                              Đảo chứng từ
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!q.data?.items.length && (
                <p className="ac-empty">
                  Chưa có chứng từ trong {monthTitle.toLowerCase()}. Chọn kỳ
                  khác hoặc ghi nhận khoản thu đã xác nhận.
                </p>
              )}
              <AdminPagination
                page={page}
                pageSize={30}
                total={q.data?.total || 0}
                onPage={setPage}
                label="chứng từ"
              />
            </>
          )}
        </>
      )}
      {notice && (
        <p role="status" className="ac-notice">
          {notice}
        </p>
      )}
      {creating && (
        <Modal
          open
          className="acr-receipt-modal"
          title="Ghi nhận khoản thu phí KHub"
          onClose={() => setCreating(false)}
        >
          <Form
            label="Xác nhận ghi nhận"
            disabled={!orgs.data?.items.length}
            onSubmit={async (f) => {
              const timestamp = new Date(
                `${receivedDate}T${receivedTime}:00+07:00`,
              );
              if (
                !receivedDate ||
                !receivedTime ||
                !Number.isFinite(timestamp.getTime()) ||
                timestamp.getTime() > Date.now()
              )
                throw new Error(
                  "Chọn đúng ngày, giờ đã thu theo giờ Việt Nam; không nhập thời điểm tương lai.",
                );
              await api("/admin/revenue", "POST", {
                organization_id: f.get("organization"),
                amount_vnd: Number(f.get("amount")),
                reference: f.get("reference"),
                note: f.get("note"),
                received_at: timestamp.toISOString(),
                password: f.get("password"),
              });
              setCreating(false);
              setNotice("Đã ghi nhận chứng từ vào sổ thu nền tảng.");
              await refresh();
            }}
          >
            <Field label="Tìm doanh nghiệp">
              <input
                value={orgSearch}
                maxLength={120}
                onChange={(e) => {
                  setOrgSearch(e.target.value);
                  setOrgPage(1);
                }}
              />
            </Field>
            {orgs.isLoading ? (
              <Loading />
            ) : orgs.error ? (
              <ErrorBox error={orgs.error} retry={() => void orgs.refetch()} />
            ) : (
              <Field label="Doanh nghiệp">
                <select name="organization" required>
                  <option value="">Chọn doanh nghiệp</option>
                  {orgs.data?.items.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <div className="list-pagination">
              <Button
                disabled={orgPage === 1}
                onClick={() => setOrgPage((p) => p - 1)}
              >
                Doanh nghiệp trước
              </Button>
              <span>Trang {orgPage}</span>
              <Button
                disabled={orgPage * 30 >= (orgs.data?.total || 0)}
                onClick={() => setOrgPage((p) => p + 1)}
              >
                Doanh nghiệp sau
              </Button>
            </div>
            <Field label="Số tiền VND">
              <input
                name="amount"
                type="number"
                min={1}
                max={2000000000}
                step={1}
                required
              />
            </Field>
            <Field label="Ngày đã thu">
              <CalendarField
                name="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                type="date"
                required
                min="2000-01-01"
                max={new Date().toLocaleDateString("sv-SE", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
              />
            </Field>
            <Field label="Giờ đã thu (giờ Việt Nam)">
              <CalendarField
                name="time"
                type="time"
                required
                value={receivedTime}
                onChange={(e) => setReceivedTime(e.target.value)}
              />
            </Field>
            <div className="acr-time-confirm">
              <Clock3 size={18} />
              <p>
                {receivedDate && receivedTime
                  ? `Sẽ ghi nhận: ${receivedTime} ngày ${receivedDate.split("-").reverse().join("/")} · UTC+07:00. Kỳ báo cáo: tháng ${receivedDate.slice(5, 7)}/${receivedDate.slice(0, 4)}.`
                  : "Chọn đầy đủ ngày và giờ thực tế đã thu. Thời gian luôn được hiểu theo giờ Việt Nam."}
              </p>
            </div>
            <Field label="Mã chứng từ duy nhất">
              <input
                name="reference"
                pattern="[A-Za-z0-9._-]+"
                minLength={3}
                maxLength={100}
                required
              />
            </Field>
            <Field label="Nội dung / lý do">
              <textarea name="note" minLength={10} maxLength={300} required />
            </Field>
            <Field label="Mật khẩu quản trị">
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </Field>
          </Form>
        </Modal>
      )}
      {reversing && (
        <Modal open title="Đảo chứng từ thu" onClose={() => setReversing(null)}>
          <p>
            {reversing.reference} · {money(reversing.amount_vnd)}. Tạo bút toán
            điều chỉnh trong kỳ hiện tại; giữ nguyên chứng từ gốc.
          </p>
          <Form
            label="Xác nhận đảo chứng từ"
            onSubmit={async (f) => {
              await api(`/admin/revenue/${reversing.id}/reverse`, "POST", {
                reason: f.get("reason"),
                password: f.get("password"),
              });
              setReversing(null);
              setNotice("Đã ghi bút toán đảo. Chứng từ gốc vẫn được giữ.");
              await refresh();
            }}
          >
            <Field label="Lý do điều chỉnh">
              <textarea name="reason" required minLength={10} maxLength={300} />
            </Field>
            <Field label="Mật khẩu quản trị">
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
              />
            </Field>
          </Form>
        </Modal>
      )}
    </section>
  );
}
