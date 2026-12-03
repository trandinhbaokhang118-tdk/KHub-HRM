import { createPortal } from "react-dom";
import { Check, Printer } from "lucide-react";
import { Button } from "../components";
import { formatPrice } from "./subscription-plans";
import "./subscription-receipt.css";

type ReceiptOrder = {
  id: string;
  environment: "sandbox" | "production";
  amount_vnd: number;
  plan_name: string;
  months: number;
  method: "BANK_TRANSFER" | "CARD";
  paid_at: string | null;
  service_expires_at: string | null;
};

const date = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));

export function SubscriptionReceipt({
  order,
  branchName,
  onDone,
}: {
  order: ReceiptOrder;
  branchName: string;
  onDone: () => void;
}) {
  const sandbox = order.environment === "sandbox";
  const rows = [
    ["Mã đơn", order.id],
    ["Chi nhánh", branchName],
    ["Gói dịch vụ", `${order.plan_name} · ${order.months} tháng`],
    [
      "Phương thức",
      order.method === "CARD" ? "Thẻ qua SePay" : "Chuyển khoản qua SePay",
    ],
    ...(order.paid_at ? [["Thời điểm thanh toán", date(order.paid_at)]] : []),
    ...(order.service_expires_at
      ? [["Hạn sử dụng", date(order.service_expires_at)]]
      : []),
  ];
  const details = (
    <>
      <dl className="khub-receipt-rows">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="khub-receipt-total">
        <span>{sandbox ? "Số tiền mô phỏng" : "Đã thanh toán"}</span>
        <strong>{formatPrice(order.amount_vnd)}</strong>
      </div>
      <p className="khub-receipt-note">
        Biên nhận thanh toán dịch vụ KHub. Không thay thế hóa đơn điện tử.
      </p>
    </>
  );
  return (
    <article className="khub-receipt">
      <header className="khub-receipt-hero">
        <div className="khub-receipt-sparkles" aria-hidden="true">
          {Array.from({ length: 18 }, (_, index) => (
            <i
              key={index}
              style={{
                rotate: `${index * 20}deg`,
                color: ["#ff8c54", "#198759", "#5a92cd"][index % 3],
              }}
            />
          ))}
        </div>
        <span className="khub-receipt-check" aria-hidden="true">
          <Check size={34} strokeWidth={3} />
        </span>
        <h1 role="status">
          {sandbox
            ? "Thanh toán thử nghiệm thành công"
            : "Thanh toán thành công"}
        </h1>
        <p>
          {sandbox
            ? "SePay đã xác nhận giao dịch mô phỏng."
            : "SePay đã xác nhận giao dịch. Gói dịch vụ của chi nhánh đã được cập nhật."}
        </p>
      </header>
      <section className="khub-receipt-body">
        <h2>Biên nhận thanh toán</h2>
        {details}
        <div className="khub-receipt-actions">
          <Button onClick={() => window.print()}>
            <Printer size={18} /> In / lưu PDF
          </Button>
          <Button variant="secondary" onClick={onDone}>
            Về bảng giá
          </Button>
        </div>
      </section>
      {createPortal(
        <article className="khub-receipt-print">
          <p>
            <strong>KHub HRM</strong>
          </p>
          <h1>{sandbox ? "Biên nhận thử nghiệm" : "Biên nhận thanh toán"}</h1>
          {details}
        </article>,
        document.body,
      )}
    </article>
  );
}
