import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import type { Employee } from "../types";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { toISO } from "../time";

type Incident = {
  id: string;
  employee_id: string;
  name: string;
  title: string;
  description: string;
  status: string;
  version: number;
  estimated_vnd: number;
  verified_vnd: number;
  agreed_vnd: number;
  collected_vnd: number;
  payroll_reserved_vnd?: number;
  history: { action: string; reason: string; version: number }[];
  receipts: { id: string; amount_vnd: number; reference: string }[];
};
const labels: Record<string, string> = {
  reported: "Đã ghi nhận",
  awaiting_response: "Chờ giải trình",
  responded: "Đã giải trình",
  proposed: "Chờ xác nhận đề xuất",
  resolved: "Đã xác nhận",
  no_liability: "Không có trách nhiệm",
  disputed: "Đang tranh chấp",
};
const actions: Record<string, string> = {
  request_response: "Yêu cầu giải trình",
  respond: "Gửi giải trình",
  propose: "Đề xuất giải quyết",
  accept: "Đồng ý đề xuất",
  dispute: "Không đồng ý",
  no_liability: "Kết thúc không có trách nhiệm",
};
const money = (n: number) => new Intl.NumberFormat("vi-VN").format(n) + " ₫";

export function IncidentsPage() {
  const { me, refresh } = useWorkspace();
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<{
    item: Incident;
    action: string;
  } | null>(null);
  const [receiptKey, setReceiptKey] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeePage, setEmployeePage] = useState(1);
  const query = useQuery({
    queryKey: ["incidents", page],
    queryFn: () =>
      api<{ items: Incident[]; total: number }>(`/incidents?page=${page}`),
  });
  const employees = useQuery({
    queryKey: ["incident-employees", employeeSearch, employeePage],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?q=${encodeURIComponent(employeeSearch)}&page=${employeePage}&page_size=30`,
      ),
    enabled: creating && me.role === "owner",
  });
  const reload = async () => {
    await query.refetch();
    refresh();
  };
  return (
    <>
      <PageHeading
        eyebrow="HỒ SƠ SỰ CỐ"
        title="Sự cố và giải trình"
        description="Hồ sơ và khoản đã thu được ghi riêng; không tự khấu trừ lương hoặc chuyển tiền."
        action={
          me.role === "owner" ? (
            <Button onClick={() => setCreating(true)}>Ghi nhận sự cố</Button>
          ) : undefined
        }
      />
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} />
      ) : !query.data.items.length ? (
        <Empty title="Chưa có hồ sơ sự cố" />
      ) : (
        <div className="card-grid">
          {query.data.items.map((item) => (
            <section className="panel" key={item.id}>
              <h2>{item.title}</h2>
              <p>
                {item.name} · {labels[item.status]}
              </p>
              <p>{item.description}</p>
              <p>
                Ước tính: {money(item.estimated_vnd)} · Xác minh:{" "}
                {money(item.verified_vnd)}
              </p>
              <p>
                {item.status === "proposed" ? "Đề xuất" : "Số xác nhận"}:{" "}
                {money(item.agreed_vnd)} · Đã thu: {money(item.collected_vnd)}
              </p>
              {!!item.payroll_reserved_vnd && (
                <p className="muted">
                  Đã phân bổ vào phiếu khấu trừ lương:{" "}
                  {money(item.payroll_reserved_vnd)}. Số này không được thu thêm
                  lần nữa.
                </p>
              )}
              <div className="actions">
                {(me.role === "owner"
                  ? item.status === "reported"
                    ? ["request_response", "no_liability"]
                    : item.status === "responded"
                      ? ["propose", "no_liability"]
                      : ["awaiting_response", "proposed", "disputed"].includes(
                            item.status,
                          )
                        ? ["no_liability"]
                        : []
                  : item.status === "awaiting_response"
                    ? ["respond"]
                    : item.status === "proposed"
                      ? ["accept", "dispute"]
                      : []
                ).map((action) => (
                  <Button
                    key={action}
                    onClick={() => setSelected({ item, action })}
                  >
                    {actions[action]}
                  </Button>
                ))}
                {me.role === "owner" &&
                  item.status === "resolved" &&
                  item.collected_vnd + (item.payroll_reserved_vnd || 0) <
                    item.agreed_vnd && (
                    <Button
                      onClick={() => {
                        setReceiptKey(crypto.randomUUID());
                        setSelected({ item, action: "collect" });
                      }}
                    >
                      Ghi nhận đã thu
                    </Button>
                  )}
              </div>
              <details>
                <summary>Lịch sử và chứng từ</summary>
                {item.history.map((e) => (
                  <p key={e.version}>
                    {e.version}. {actions[e.action] || e.action}: {e.reason}
                  </p>
                ))}
                {item.receipts.map((r) => (
                  <p key={r.id}>
                    {r.reference}: {money(r.amount_vnd)}
                  </p>
                ))}
              </details>
            </section>
          ))}
        </div>
      )}
      <div className="actions list-pagination">
        <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Trước
        </Button>
        <span>Trang {page}</span>
        <Button
          disabled={!query.data || page * 20 >= query.data.total}
          onClick={() => setPage(page + 1)}
        >
          Tiếp
        </Button>
      </div>
      {creating && (
        <Modal open title="Ghi nhận sự cố" onClose={() => setCreating(false)}>
          <Form
            label="Lưu hồ sơ"
            onSubmit={async (f) => {
              await api("/incidents", "POST", {
                employee_id: f.get("employee_id"),
                title: f.get("title"),
                description: f.get("description"),
                occurred_at: toISO(String(f.get("occurred_at"))),
                estimated_vnd: Number(f.get("estimated_vnd")),
              });
              setCreating(false);
              await reload();
            }}
          >
            <Field label="Tìm nhân viên theo tên hoặc mã">
              <input
                value={employeeSearch}
                onChange={(e) => {
                  setEmployeeSearch(e.target.value);
                  setEmployeePage(1);
                }}
                maxLength={120}
              />
            </Field>
            <div className="actions list-pagination">
              <Button
                type="button"
                disabled={employeePage === 1}
                onClick={() => setEmployeePage(employeePage - 1)}
              >
                Nhóm trước
              </Button>
              <span>Nhóm {employeePage}</span>
              <Button
                type="button"
                disabled={
                  !employees.data || employeePage * 30 >= employees.data.total
                }
                onClick={() => setEmployeePage(employeePage + 1)}
              >
                Nhóm tiếp
              </Button>
            </div>
            {employees.error ? (
              <ErrorBox error={employees.error} />
            ) : (
              <Field label="Nhân viên">
                <select name="employee_id" required>
                  <option value="">Chọn nhân viên</option>
                  {employees.data?.items
                    .filter(
                      (e) =>
                        e.active && e.has_account && e.account_id !== me.id,
                    )
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            <Field label="Tiêu đề">
              <input name="title" required minLength={3} maxLength={160} />
            </Field>
            <Field label="Mô tả và căn cứ ban đầu">
              <textarea
                name="description"
                required
                minLength={10}
                maxLength={4000}
              />
            </Field>
            <Field label="Thời điểm xảy ra">
              <input name="occurred_at" type="datetime-local" required />
            </Field>
            <Field label="Ước tính thiệt hại (VND)">
              <input
                name="estimated_vnd"
                type="number"
                min={0}
                max={1000000000000}
                required
              />
            </Field>
          </Form>
        </Modal>
      )}
      {selected && (
        <Modal
          open
          title={
            selected.action === "collect"
              ? "Ghi nhận tiền đã thu"
              : actions[selected.action]
          }
          onClose={() => setSelected(null)}
        >
          <Form
            label="Xác nhận"
            onSubmit={async (f) => {
              if (selected.action === "collect")
                await api(
                  `/incidents/${selected.item.id}/collections`,
                  "POST",
                  {
                    amount_vnd: Number(f.get("amount_vnd")),
                    reference: f.get("reference"),
                  },
                  false,
                  receiptKey,
                );
              else
                await api(
                  `/incidents/${selected.item.id}/actions/${selected.action}`,
                  "POST",
                  {
                    version: selected.item.version,
                    reason: f.get("reason"),
                    verified_vnd: Number(f.get("verified_vnd") || 0),
                    proposed_vnd: Number(f.get("proposed_vnd") || 0),
                  },
                );
              setSelected(null);
              await reload();
            }}
          >
            {selected.action === "collect" ? (
              <>
                <Field label="Số đã thu (VND)">
                  <input
                    name="amount_vnd"
                    type="number"
                    min={1}
                    max={
                      selected.item.agreed_vnd -
                      selected.item.collected_vnd -
                      (selected.item.payroll_reserved_vnd || 0)
                    }
                    required
                  />
                </Field>
                <Field label="Mã chứng từ">
                  <input
                    name="reference"
                    minLength={3}
                    maxLength={120}
                    required
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Giải trình / lý do / căn cứ">
                  <textarea
                    name="reason"
                    minLength={10}
                    maxLength={4000}
                    required
                  />
                </Field>
                {selected.action === "propose" && (
                  <>
                    <Field label="Thiệt hại xác minh (VND)">
                      <input
                        name="verified_vnd"
                        type="number"
                        min={0}
                        max={1000000000000}
                        required
                      />
                    </Field>
                    <Field label="Đề xuất bồi thường (VND)">
                      <input
                        name="proposed_vnd"
                        type="number"
                        min={0}
                        max={1000000000000}
                        required
                      />
                    </Field>
                  </>
                )}
              </>
            )}
          </Form>
        </Modal>
      )}
    </>
  );
}
