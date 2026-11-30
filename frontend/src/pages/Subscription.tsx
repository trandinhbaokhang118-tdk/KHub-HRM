import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, Download, Users } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Field, Loading, Modal } from "../components";
import type { BranchOption } from "./Branches";
import {
  formatPrice,
  subscriptionPlans,
  type SubscriptionPlan,
} from "./subscription-plans";
import "./subscription.css";

export function SubscriptionPage() {
  const { branchId } = useParams();
  const nav = useNavigate();
  const query = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const [selected, setSelected] = useState<SubscriptionPlan | null>(null);
  const [months, setMonths] = useState(1);
  const branch = query.data?.find((b) => b.id === branchId);
  if (query.isLoading) return <Loading label="Đang tải thông tin chi nhánh…" />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => query.refetch()} />;
  if (!branch)
    return (
      <ErrorBox
        error={
          new Error(
            "Không tìm thấy chi nhánh hoặc bạn không có quyền truy cập.",
          )
        }
      />
    );
  function downloadQuote() {
    if (!branch || !selected) return;
    const content = [
      "KHUB — DỰ TOÁN GÓI DỊCH VỤ",
      "Bảng giá dự kiến, chưa phải hóa đơn hoặc xác nhận thanh toán.",
      `Chi nhánh: ${branch.name}`,
      `ID: ${branch.id}`,
      `Gói: ${selected.name}`,
      `Giới hạn: ${selected.employeeLimit ?? "Không giới hạn"} nhân viên`,
      `Chu kỳ: ${months} tháng`,
      `Đơn giá dự kiến: ${formatPrice(selected.monthlyPrice)}/tháng`,
      `Tổng dự kiến: ${formatPrice(selected.monthlyPrice * months)}`,
      "Chưa kích hoạt gói. Thanh toán và chính sách thuế/phí chưa được cấu hình.",
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob(["\ufeff", content], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `KHub-du-toan-${selected.code}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="subscription-page">
      <div className="subscription-heading">
        <Link to="/catalog/branches">
          <ArrowLeft size={16} /> Danh sách chi nhánh
        </Link>
        <h1>Gói dịch vụ KHub</h1>
      </div>
      <section
        className="subscription-banner"
        aria-label="Thông tin gói chi nhánh"
      >
        <div className="subscription-illustration" aria-hidden="true">
          <Building2 size={56} />
          <Users size={32} />
        </div>
        <div className="subscription-branch">
          <Building2 size={24} />
          <div>
            <span>Chi nhánh</span>
            <select
              aria-label="Chi nhánh gia hạn"
              value={branch.id}
              onChange={(e) => {
                setSelected(null);
                nav(
                  `/branches/${encodeURIComponent(e.target.value)}/subscription`,
                );
              }}
            >
              {query.data?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="subscription-current">
            <strong>Gói đang dùng: Chưa đăng ký gói</strong>
            <span>
              Chưa có hạn sử dụng · {branch.employee_count ?? "—"} nhân viên
              đang hoạt động
            </span>
          </div>
        </div>
      </section>
      <p className="subscription-notice">
        Bảng giá dự kiến theo mẫu tham khảo. Bạn có thể chọn gói và tải dự toán;
        thanh toán và kích hoạt gia hạn chưa được kết nối.
      </p>
      <div className="subscription-grid">
        {subscriptionPlans.map((plan) => {
          const tooSmall =
            plan.employeeLimit !== null &&
            (branch.employee_count ?? 0) > plan.employeeLimit;
          return (
            <article
              className={`subscription-card ${tooSmall ? "is-unavailable" : ""}`}
              key={plan.code}
            >
              <h2>{plan.name}</h2>
              <p>
                {plan.employeeLimit === null ? (
                  <strong>Không giới hạn nhân viên</strong>
                ) : (
                  <>
                    Tối đa <strong>{plan.employeeLimit} nhân viên</strong>
                  </>
                )}
              </p>
              <div className="subscription-price">
                {formatPrice(plan.monthlyPrice)} / tháng
              </div>
              <Button
                variant="secondary"
                disabled={tooSmall || !branch.active}
                onClick={() => {
                  setSelected(plan);
                  setMonths(1);
                }}
              >
                Nâng cấp
              </Button>
              <div className="subscription-card-notices">
                {tooSmall && (
                  <small>
                    Chi nhánh có {branch.employee_count} nhân viên, vượt giới
                    hạn gói.
                  </small>
                )}
                {!branch.active && <small>Chi nhánh đang tạm khóa.</small>}
              </div>
            </article>
          );
        })}
      </div>
      {selected && (
        <Modal
          open
          title={`Nâng cấp ${selected.name} · ${branch.name}`}
          onClose={() => setSelected(null)}
        >
          <p>Kiểm tra dự toán cho đúng chi nhánh trước khi chọn thời hạn.</p>
          <Field label="Thời hạn gói">
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
            >
              {[1, 3, 6, 12].map((n) => (
                <option key={n} value={n}>
                  {n} tháng
                </option>
              ))}
            </select>
          </Field>
          <div className="subscription-quote">
            <span>Đơn giá dự kiến</span>
            <strong>{formatPrice(selected.monthlyPrice)} / tháng</strong>
            <span>Tổng dự kiến ({months} tháng)</span>
            <strong>{formatPrice(selected.monthlyPrice * months)}</strong>
          </div>
          <p className="muted">
            Chưa có cổng thanh toán. Tải dự toán không ghi nhận thanh toán,
            không kích hoạt gói và không thay đổi quyền sử dụng.
          </p>
          <Button onClick={downloadQuote}>
            <Download size={16} /> Tải dự toán
          </Button>
        </Modal>
      )}
    </div>
  );
}
