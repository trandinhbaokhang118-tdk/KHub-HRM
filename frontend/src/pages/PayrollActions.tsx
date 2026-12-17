import { CalendarField } from "../CalendarField";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Send,
  Banknote,
  Ban,
  FileSpreadsheet,
  Settings2,
  Info,
  ImagePlus,
} from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { localInput, toISO } from "../time";

type Slip = {
  payment_note?: string;
  id: string;
  name: string;
  status: string;
  remaining_vnd: number;
};
type Receipt = {
  id: string;
  amount_vnd: number;
  reference: string;
  cancelled: boolean;
};
export function PayrollActions({
  month,
  onDisplay,
  reload,
}: {
  month: string;
  onDisplay: () => void;
  onPayment: (id: string) => Promise<void>;
  reload: () => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [selected, setSelected] = useState("");
  const paymentBatch = useRef<
    | {
        id: string;
        key: string;
        amount: number;
        paidAt: string;
        method: string;
        note: string;
      }[]
    | null
  >(null);
  const paidIds = useRef(new Set<string>());
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!region.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        region.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const slips = useQuery({
    queryKey: ["payroll-action-slips", month],
    queryFn: async () => {
      const rows: Slip[] = [];
      for (let page = 1; ; page++) {
        const batch = await api<{ items: Slip[]; total: number }>(
          `/payroll?month=${month}&status=approved&page=${page}`,
        );
        rows.push(...batch.items);
        if (rows.length >= batch.total || !batch.items.length) return rows;
      }
    },
    enabled: mode === "pay" || mode === "reverse",
    staleTime: 0,
  });
  const receipts = useQuery({
    queryKey: ["payroll-action-receipts", selected],
    queryFn: () => api<Receipt[]>(`/payroll/${selected}/payments`),
    enabled: mode === "reverse" && !!selected,
  });
  const choose = (value: string) => {
    paymentBatch.current = null;
    paidIds.current.clear();
    setMode(value);
    setSelected("");
    setOpen(false);
    setResult("");
    setError(null);
  };
  const titles: Record<string, string> = {
    send: "Gửi phiếu lương",
    cancel: "Hủy gửi phiếu lương",
    pay: "Thanh toán lương",
    reverse: "Hủy thanh toán lương",
    export: "Xuất Excel",
  };
  return (
    <div className="payroll-bulk-controls" ref={region}>
      <Button
        variant="secondary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ChevronDown size={17} /> Thao tác
      </Button>
      {open && (
        <div className="payroll-action-list" aria-label="Thao tác bảng lương">
          {[
            ["send", Send],
            ["pay", Banknote],
            ["cancel", Send],
            ["reverse", Ban],
            ["export", FileSpreadsheet],
          ].map(([key, Icon]) => {
            const ActionIcon = Icon as typeof Send;
            return (
              <Button
                key={String(key)}
                variant="secondary"
                onClick={() => choose(String(key))}
              >
                <ActionIcon size={17} />
                {titles[String(key)]?.replace(" cho nhân viên chi nhánh", "")}
              </Button>
            );
          })}
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(false);
              onDisplay();
            }}
          >
            <Settings2 size={17} />
            Cài đặt hiển thị
          </Button>
        </div>
      )}
      <Modal
        key={month + mode}
        open={!!mode}
        className="payroll-reference-modal"
        title={
          mode === "send"
            ? "Gửi phiếu lương cho tất cả nhân viên của chi nhánh"
            : mode === "pay"
              ? "Thanh toán lương cho tất cả nhân viên của chi nhánh"
              : titles[mode] || "Thao tác"
        }
        onClose={() => setMode("")}
      >
        {result ? (
          <>
            <p role="status">{result}</p>
            <Button onClick={() => setMode("")}>Đóng</Button>
          </>
        ) : (
          <>
            {mode !== "send" && mode !== "pay" && (
              <p>
                Kỳ lương: <strong>{month}</strong>
              </p>
            )}
            {!!error && <ErrorBox error={error} />}
            {mode === "send" && (
              <Form
                label="Gửi"
                footer={
                  <Button variant="secondary" onClick={() => setMode("")}>
                    Quay lại
                  </Button>
                }
                onSubmit={async (data) => {
                  const response = await api<{ sent: number }>(
                    "/payroll/deliveries/send",
                    "POST",
                    {
                      month,
                      deadline: toISO(
                        `${data.get("deadline_date")}T${data.get("deadline_time")}`,
                      ),
                      reminder_minutes: Number(data.get("reminder")),
                      note: data.get("note"),
                    },
                  );
                  setResult(
                    response.sent
                      ? `Đã gửi ${response.sent} phiếu lương vào thông báo nhân viên.`
                      : "Không có phiếu đã chốt mới để gửi. Phiếu đang gửi hoặc đã xác nhận được giữ nguyên.",
                  );
                  await reload();
                }}
              >
                <p className="payroll-info">
                  <Info size={20} /> Hệ thống sẽ gửi thông báo tới những nhân
                  viên có quyền xem lương cá nhân
                </p>
                <fieldset className="payroll-deadline">
                  <legend>
                    Thời hạn xác nhận phiếu lương <span>*</span>
                  </legend>
                  <div>
                    <CalendarField
                      aria-label="Ngày hết hạn xác nhận"
                      type="date"
                      name="deadline_date"
                      required
                      defaultValue={localInput(
                        new Date(Date.now() + 86400000).toISOString(),
                      ).slice(0, 10)}
                    />
                    <CalendarField
                      aria-label="Giờ hết hạn xác nhận"
                      type="time"
                      name="deadline_time"
                      required
                      defaultValue="10:00"
                    />
                  </div>
                </fieldset>
                <div className="field">
                  <label htmlFor="payroll-reminder">
                    Nhắc nhở 1 lần nữa trước khi hết hạn xác nhận phiếu lương
                  </label>
                  <div className="payroll-input-unit">
                    <input
                      id="payroll-reminder"
                      type="number"
                      name="reminder"
                      min="0"
                      max="10080"
                      placeholder="0"
                    />
                    <span>phút</span>
                  </div>
                </div>
                <Field label="Ghi chú">
                  <textarea
                    name="note"
                    placeholder="Ghi chú"
                    maxLength={500}
                    rows={3}
                  />
                </Field>
              </Form>
            )}
            {mode === "cancel" && (
              <Form
                label="Xác nhận hủy gửi"
                onSubmit={async (data) => {
                  const r = await api<{ cancelled: number }>(
                    "/payroll/deliveries/cancel",
                    "POST",
                    { month, reason: data.get("reason") },
                  );
                  setResult(
                    `Đã hủy gửi ${r.cancelled} phiếu. Lịch sử xác nhận được giữ lại.`,
                  );
                  await reload();
                }}
              >
                <p>
                  Hủy các lần gửi đang hiệu lực trong tháng, kể cả phiếu đã xác
                  nhận. Không đổi số tiền hoặc chứng từ thanh toán.
                </p>
                <Field label="Lý do hủy">
                  <textarea
                    name="reason"
                    minLength={10}
                    maxLength={500}
                    required
                  />
                </Field>
              </Form>
            )}
            {mode === "pay" && (
              <Form
                label="Thanh toán"
                disabled={
                  slips.isLoading ||
                  !!slips.error ||
                  !slips.data?.some((s) => s.remaining_vnd > 0)
                }
                footer={
                  <Button variant="secondary" onClick={() => setMode("")}>
                    Quay lại
                  </Button>
                }
                onSubmit={async (data) => {
                  if (!paymentBatch.current)
                    paymentBatch.current = (slips.data || [])
                      .filter((s) => s.remaining_vnd > 0)
                      .map((s) => ({
                        id: s.id,
                        key: crypto.randomUUID(),
                        amount: s.remaining_vnd,
                        paidAt: new Date().toISOString(),
                        method: String(data.get("method")),
                        note: String(
                          data.get("note") ||
                            (data.get("method") === "bank_transfer" &&
                              s.payment_note &&
                              (s.payment_note.length >= 10
                                ? s.payment_note
                                : "Thanh toan luong " + s.payment_note)) ||
                            "Ghi nhận thanh toán lương chi nhánh",
                        ),
                      }));
                  for (const item of paymentBatch.current) {
                    if (paidIds.current.has(item.id)) continue;
                    try {
                      await api(
                        `/payroll/${item.id}/payments`,
                        "POST",
                        {
                          amount_vnd: item.amount,
                          method: item.method,
                          reference: `PAY-${item.key}`,
                          reason: item.note,
                          paid_at: item.paidAt,
                        },
                        true,
                        item.key,
                      );
                      paidIds.current.add(item.id);
                    } catch (error) {
                      await reload();
                      throw new Error(
                        `Đã ghi nhận ${paidIds.current.size}/${paymentBatch.current.length} phiếu. Bấm Thanh toán để tiếp tục các phiếu còn lại. ${error instanceof Error ? error.message : "Vui lòng thử lại."}`,
                      );
                    }
                  }
                  setResult(
                    `Đã ghi nhận thanh toán ${paidIds.current.size} phiếu lương.`,
                  );
                  await reload();
                }}
              >
                <p className="payroll-info">
                  <Info size={20} />
                  <span>
                    Ghi nhận đã thanh toán lương cho các phiếu đã chốt còn phải
                    trả, kỳ lương{" "}
                    <strong>
                      {month.slice(5)}/{month.slice(0, 4)}
                    </strong>
                  </span>
                </p>
                {slips.isLoading ? (
                  <Loading />
                ) : slips.error ? (
                  <ErrorBox error={slips.error} retry={() => slips.refetch()} />
                ) : (
                  !slips.data?.some((s) => s.remaining_vnd > 0) && (
                    <p role="status">
                      Không có phiếu lương đã chốt còn phải trả.
                    </p>
                  )
                )}
                <Field label="Phương thức thanh toán *">
                  <select name="method">
                    <option value="bank_transfer">Ngân hàng</option>
                    <option value="cash">Tiền mặt</option>
                  </select>
                </Field>
                <Field label="Ghi chú chuyển khoản">
                  <textarea
                    name="note"
                    placeholder="Để trống để dùng ghi chú mặc định của từng nhân viên"
                    minLength={10}
                    maxLength={500}
                    rows={3}
                  />
                </Field>
                <div className="field">
                  <label>Ảnh</label>
                  <div
                    className="payroll-image-unavailable"
                    title="Chứng từ thanh toán hiện chưa hỗ trợ đính kèm ảnh"
                  >
                    <ImagePlus size={32} />
                  </div>
                  <small>Chưa hỗ trợ đính kèm ảnh.</small>
                </div>
              </Form>
            )}
            {mode === "reverse" && (
              <>
                <p>
                  Chọn chứng từ cần hủy. Hệ thống lưu lịch sử hủy và cộng lại số
                  còn phải trả; không hoàn tiền qua ngân hàng.
                </p>
                {slips.isLoading ? (
                  <Loading />
                ) : slips.error ? (
                  <ErrorBox error={slips.error} retry={() => slips.refetch()} />
                ) : (
                  <Field label="Nhân viên">
                    <select
                      value={selected}
                      onChange={(e) => setSelected(e.target.value)}
                    >
                      <option value="">Chọn nhân viên</option>
                      {slips.data
                        ?.filter(
                          (s) => mode === "reverse" || s.remaining_vnd > 0,
                        )
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </Field>
                )}
                {mode === "reverse" &&
                  selected &&
                  (receipts.isLoading ? (
                    <Loading />
                  ) : receipts.error ? (
                    <ErrorBox
                      error={receipts.error}
                      retry={() => receipts.refetch()}
                    />
                  ) : !receipts.data?.some((r) => !r.cancelled) ? (
                    <p>Không có chứng từ đang hiệu lực.</p>
                  ) : (
                    <Form
                      key={selected}
                      label="Hủy chứng từ đã chọn"
                      onSubmit={async (data) => {
                        await api(
                          `/payroll/payments/${data.get("receipt")}/cancel`,
                          "POST",
                          { reason: data.get("reason") },
                        );
                        setResult(
                          "Đã hủy chứng từ và cập nhật số còn phải trả.",
                        );
                        await reload();
                      }}
                    >
                      <Field label="Chứng từ">
                        <select name="receipt" required>
                          {receipts.data
                            .filter((r) => !r.cancelled)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.reference} ·{" "}
                                {r.amount_vnd.toLocaleString("vi-VN")}đ
                              </option>
                            ))}
                        </select>
                      </Field>
                      <Field label="Lý do hủy">
                        <textarea
                          name="reason"
                          minLength={10}
                          maxLength={500}
                          required
                        />
                      </Field>
                    </Form>
                  ))}
              </>
            )}
            {mode === "export" && (
              <Form
                label="Tải Excel"
                onSubmit={async () => {
                  const file = await api<{
                    filename: string;
                    content_base64: string;
                  }>(`/payroll/export?month=${month}`);
                  const url = URL.createObjectURL(
                    new Blob(
                      [
                        Uint8Array.from(atob(file.content_base64), (c) =>
                          c.charCodeAt(0),
                        ),
                      ],
                      {
                        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                      },
                    ),
                  );
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = file.filename;
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                  setResult(
                    "Đã tạo file Excel cho toàn bộ bảng lương tháng của chi nhánh.",
                  );
                }}
              >
                <p>
                  Xuất toàn bộ nhân viên của kỳ đã chọn, gồm công đã duyệt, tổng
                  lương, đã trả, còn phải trả và trạng thái.
                </p>
              </Form>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}

type Delivery = {
  id: string;
  status: string;
  deadline: string;
  note: string;
  cancel_reason?: string;
  confirmed_at: string | null;
  payroll: {
    name: string;
    month: string;
    total_vnd: number;
    paid_vnd: number;
    remaining_vnd: number;
    snapshot: { seconds: number };
  };
};
export function PayrollConfirmations() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["payroll-deliveries"],
    queryFn: () => api<Delivery[]>("/payroll/deliveries"),
  });
  return (
    <section aria-label="Phiếu lương cần xác nhận">
      {query.isLoading ? (
        <Loading label="Đang tải phiếu lương…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data?.map((d) => (
          <article className="employee-notice" key={d.id}>
            <h2>Phiếu lương tháng {d.payroll.month}</h2>
            <p>
              Tổng lương:{" "}
              <strong>{d.payroll.total_vnd.toLocaleString("vi-VN")}đ</strong> ·
              Công đã duyệt:{" "}
              {(d.payroll.snapshot.seconds / 3600).toLocaleString("vi-VN")} giờ
            </p>
            <p>
              Đã trả: {d.payroll.paid_vnd.toLocaleString("vi-VN")}đ · Còn phải
              trả: {d.payroll.remaining_vnd.toLocaleString("vi-VN")}đ
            </p>
            {d.note && <p>{d.note}</p>}
            {d.cancel_reason && <p>Lý do hủy gửi: {d.cancel_reason}</p>}
            <p>
              Hạn xác nhận:{" "}
              {new Intl.DateTimeFormat("vi-VN", {
                dateStyle: "short",
                timeStyle: "short",
                timeZone: "Asia/Ho_Chi_Minh",
              }).format(new Date(d.deadline))}
            </p>
            <a href={`/payroll?month=${d.payroll.month}`}>
              Xem chi tiết bảng lương
            </a>
            {d.status === "sent" && Date.parse(d.deadline) > Date.now() ? (
              <Form
                label="Xác nhận đã kiểm tra phiếu lương"
                onSubmit={async () => {
                  await api(`/payroll/deliveries/${d.id}/confirm`, "POST");
                  await query.refetch();
                  await client.invalidateQueries({
                    queryKey: ["notifications"],
                  });
                }}
              >
                <p>
                  Xác nhận nội dung phiếu lương, không có nghĩa là đã nhận tiền.
                </p>
              </Form>
            ) : (
              <p role="status">
                {d.status === "confirmed"
                  ? "Đã xác nhận"
                  : d.status === "cancelled"
                    ? "Đã hủy gửi"
                    : "Đã hết hạn xác nhận"}
              </p>
            )}
          </article>
        ))
      )}
    </section>
  );
}
