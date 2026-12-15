import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock3,
  Package,
  ShieldCheck,
} from "lucide-react";
import { api, ApiError } from "../api";
import { Button, ErrorBox, Field, Loading } from "../components";
import type { BranchOption } from "./Branches";
import {
  formatPrice,
  subscriptionPlans,
  type SubscriptionPlan,
} from "./subscription-plans";
import "./subscription.css";
import { SubscriptionReceipt } from "./SubscriptionReceipt";

type Billing = {
  ready: boolean;
  environment: "sandbox" | "production";
  methods: ("BANK_TRANSFER" | "CARD")[];
  current: { plan_code: string; plan_name: string; expires_at: string } | null;
};
type PaymentOrder = {
  id: string;
  status: "cancelled" | "pending" | "paid" | "review_required";
  amount_vnd: number;
  plan_name: string;
  months: number;
  method: "BANK_TRANSFER" | "CARD";
  paid_at: string | null;
  environment: "sandbox" | "production";
  service_expires_at: string | null;
  expires_at: string;
  bank_transfer?: {
    bank: string;
    account: string;
    reference: string;
    qr_url: string;
  } | null;
};
type CheckoutResult = {
  order: PaymentOrder;
  checkout_url: string | null;
  checkout_fields: Record<string, string> | null;
};

export function SubscriptionPage() {
  const { branchId } = useParams();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const paymentId = params.get("payment");
  const query = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const [selected, setSelected] = useState<SubscriptionPlan | null>(null);
  const [months, setMonths] = useState(1);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(paymentId ? 3 : 0);
  const [accepted, setAccepted] = useState(false);
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (paymentId) setStep(3);
  }, [paymentId]);
  const [method, setMethod] = useState<"BANK_TRANSFER" | "CARD">(
    "BANK_TRANSFER",
  );
  const [paying, setPaying] = useState(false);
  const creatingOrder = useRef(false);
  const sendingInvoice = useRef<string | null>(null);
  const [paymentError, setPaymentError] = useState<Error | null>(null);
  const [failedQrUrl, setFailedQrUrl] = useState<string | null>(null);
  const billing = useQuery({
    queryKey: ["subscription-billing", branchId],
    queryFn: () =>
      api<Billing>(
        `/branches/${branchId}/subscription`,
        "GET",
        undefined,
        true,
        undefined,
        branchId,
      ),
    enabled: !!branchId,
  });
  const refetchBilling = billing.refetch;
  const payment = useQuery({
    queryKey: ["subscription-order", branchId, paymentId],
    queryFn: () =>
      api<PaymentOrder>(
        `/branches/${branchId}/subscription/orders/${encodeURIComponent(paymentId!)}`,
        "GET",
        undefined,
        true,
        undefined,
        branchId,
      ),
    enabled: !!branchId && !!paymentId,
    refetchInterval: (q) => (q.state.data?.status === "pending" ? 4000 : false),
  });
  useEffect(() => {
    if (payment.data?.status === "paid") {
      void refetchBilling();
      // Release only this completed order's retry key, so a later renewal is possible.
      for (const key of Object.keys(sessionStorage)) {
        if (
          key.startsWith(`khub-checkout:${branchId}:`) &&
          sessionStorage.getItem(`${key}:order`) === payment.data.id
        ) {
          sessionStorage.removeItem(key);
          sessionStorage.removeItem(`${key}:order`);
        }
      }
    }
  }, [payment.data?.status, payment.data?.id, branchId, refetchBilling]);
  async function pay() {
    if (!selected || !branchId || creatingOrder.current) return;
    creatingOrder.current = true;
    setPaying(true);
    setPaymentError(null);
    try {
      const storageKey = `khub-checkout:${branchId}:${selected.code}:${months}:${method}`;
      let key = sessionStorage.getItem(storageKey);
      if (!key) {
        key = crypto.randomUUID();
        sessionStorage.setItem(storageKey, key);
      }
      const result = await api<CheckoutResult>(
        `/branches/${branchId}/subscription/orders`,
        "POST",
        { plan_code: selected.code, months, method },
        true,
        key,
        branchId,
      );
      sessionStorage.setItem(`${storageKey}:order`, result.order.id);
      // Persist the order URL before leaving: reload/cancel can always read server status.
      nav(
        `/branches/${branchId}/subscription?payment=${encodeURIComponent(result.order.id)}`,
        { replace: true },
      );
      setCheckout(result);
      setStep(3);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409)
        sessionStorage.removeItem(
          `khub-checkout:${branchId}:${selected.code}:${months}:${method}`,
        );
      setPaymentError(
        error instanceof Error
          ? error
          : new Error("Không tạo được thanh toán."),
      );
    } finally {
      creatingOrder.current = false;
      setPaying(false);
    }
  }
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
  function openCheckout() {
    if (
      !checkout?.checkout_url ||
      !checkout.checkout_fields ||
      sendingInvoice.current === checkout.order.id
    )
      return;
    if (
      ![
        "https://pay.sepay.vn/v1/checkout/init",
        "https://pay-sandbox.sepay.vn/v1/checkout/init",
      ].includes(checkout.checkout_url)
    ) {
      setPaymentError(new Error("Địa chỉ thanh toán không hợp lệ."));
      return;
    }
    const form = document.createElement("form");
    form.method = "POST";
    form.action = checkout.checkout_url;
    for (const [name, value] of Object.entries(checkout.checkout_fields)) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    document.body.append(form);
    sendingInvoice.current = checkout.order.id;
    form.submit();
    form.remove();
  }
  const order =
    payment.data || (checkout?.order.id === paymentId ? checkout?.order : null);
  if (step === 3 && order?.status === "paid") {
    return (
      <SubscriptionReceipt
        order={order}
        branchName={branch.name}
        onDone={() => {
          setStep(0);
          nav(`/branches/${branch.id}/subscription`, { replace: true });
        }}
      />
    );
  }
  const amount =
    order?.amount_vnd ?? (selected ? selected.monthlyPrice * months : 0);
  const seconds = order
    ? Math.max(
        0,
        Math.floor((new Date(order.expires_at).getTime() - now) / 1000),
      )
    : 0;
  const canPay = order?.status === "pending" && seconds > 0;
  const bankTransfer = canPay ? order.bank_transfer : null;
  const isCard = order?.method === "CARD";
  const remaining = [
    Math.floor(seconds / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60,
  ];
  return (
    <div className="subscription-page subscription-wizard">
      {step > 0 && (
        <nav className="subscription-steps" aria-label="Các bước đăng ký gói">
          <button
            type="button"
            className="subscription-back"
            disabled={paying}
            onClick={() => {
              if (step === 2) {
                setStep(1);
                setAccepted(false);
              } else if (step === 3) {
                setStep(0);
                setSelected(null);
                setCheckout(null);
                nav(`/branches/${branchId}/subscription`);
              } else {
                setStep(0);
                setSelected(null);
              }
            }}
          >
            <ArrowLeft size={16} /> Quay lại
          </button>
          <ol>
            {["Gói thuê bao", "Thông tin đơn hàng", "Thanh toán"].map(
              (label, i) => (
                <li
                  key={label}
                  aria-current={step === i + 1 ? "step" : undefined}
                  className={step === i + 1 ? "is-current" : ""}
                >
                  <span className={step > i + 1 ? "is-done" : ""}>
                    {step > i + 1 ? <Check size={18} /> : i + 1}
                  </span>
                  {label}
                  {i < 2 && (
                    <ChevronRight
                      className="subscription-step-arrow"
                      size={18}
                    />
                  )}
                </li>
              ),
            )}
          </ol>
        </nav>
      )}
      {billing.error && (
        <ErrorBox error={billing.error} retry={() => billing.refetch()} />
      )}
      {step === 0 && (
        <>
          <div className="subscription-context">
            <h1>Bảng giá KHub</h1>
            <label>
              Chi nhánh{" "}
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
            </label>
            {billing.data?.current && (
              <p>
                Đang dùng {billing.data.current.plan_name} · Đến{" "}
                {new Date(billing.data.current.expires_at).toLocaleDateString(
                  "vi-VN",
                )}
              </p>
            )}
          </div>
          <div className="subscription-grid">
            {subscriptionPlans.map((plan) => {
              const tooSmall =
                plan.employeeLimit !== null &&
                (branch.employee_count ?? 0) > plan.employeeLimit;
              return (
                <article
                  className="subscription-card subscription-overview-card"
                  key={plan.code}
                >
                  <h2>{plan.name}</h2>
                  <p>
                    {plan.employeeLimit === null ? (
                      "Không giới hạn nhân viên"
                    ) : (
                      <>
                        Tối đa <strong>{plan.employeeLimit} nhân viên</strong>
                      </>
                    )}
                  </p>
                  <div className="subscription-price">
                    {formatPrice(plan.monthlyPrice)}
                    <small> / tháng</small>
                  </div>
                  <Button
                    variant="secondary"
                    disabled={tooSmall || !branch.active}
                    onClick={() => {
                      setSelected(plan);
                      setMonths(1);
                      setAccepted(false);
                      setPaymentError(null);
                      setStep(1);
                    }}
                  >
                    Nâng cấp
                  </Button>
                  {tooSmall && (
                    <small className="subscription-unavailable">
                      Số nhân viên hiện tại vượt giới hạn gói.
                    </small>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
      {step === 1 && selected && (
        <section
          className="subscription-term-selection"
          aria-label="Gói thuê bao"
        >
          <h1>Gói thuê bao {selected.name}</h1>
          <div className="subscription-grid">
            {[1, 3, 6, 12].map((duration) => (
              <article
                className={`subscription-card subscription-term-card${duration === 12 ? " is-featured" : ""}`}
                key={duration}
              >
                <div className="subscription-package" aria-hidden="true">
                  <Package size={44} />
                  <span>KHub</span>
                </div>
                <h2>
                  Gói {selected.name} · {duration} tháng sử dụng
                </h2>
                <div className="subscription-price">
                  {formatPrice(selected.monthlyPrice * duration)}
                </div>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setMonths(duration);
                    setAccepted(false);
                    setStep(2);
                  }}
                >
                  Chọn
                </Button>
              </article>
            ))}
          </div>
        </section>
      )}
      {step === 2 && selected && (
        <div className="subscription-order-layout">
          <section
            className="subscription-order-form"
            aria-label="Thông tin đơn hàng"
          >
            <Field label="Chi nhánh đăng ký">
              <input value={branch.name} readOnly />
            </Field>
            <div className="subscription-form-pair">
              <Field label="Gói thuê bao">
                <input value={selected.name} readOnly />
              </Field>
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
            </div>
            <Field label="Phương thức thanh toán">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
              >
                {(billing.data?.methods ?? ["BANK_TRANSFER"]).map((value) => (
                  <option key={value} value={value}>
                    {value === "CARD"
                      ? "Thẻ quốc tế Visa / Mastercard / JCB"
                      : "Chuyển khoản ngân hàng (QR)"}
                  </option>
                ))}
              </select>
            </Field>
            <div className="subscription-policy">
              <ShieldCheck size={20} />
              <p>
                Gia hạn cùng gói cộng tiếp thời hạn còn lại. Đổi gói bắt đầu
                thời hạn mới sau khi thanh toán được xác nhận; không hoàn hoặc
                bù tiền gói cũ.
              </p>
            </div>
            {!billing.data?.ready && (
              <p role="status">
                Thanh toán chưa sẵn sàng. Vui lòng thử lại sau.
              </p>
            )}
            {billing.data?.environment === "sandbox" && (
              <p className="subscription-sandbox">
                Môi trường thử nghiệm · Không thu tiền thật
              </p>
            )}
          </section>
          <aside className="subscription-order-summary">
            <div className="subscription-invoice">
              <header>
                <div>
                  <h2>Đăng ký gói {selected.name}</h2>
                  <p>{branch.name}</p>
                </div>
                <Package size={42} />
              </header>
              <dl>
                <div>
                  <dt>Đơn giá mỗi tháng</dt>
                  <dd>{formatPrice(selected.monthlyPrice)}</dd>
                </div>
                <div>
                  <dt>
                    Phí gói {selected.name} × {months} tháng
                  </dt>
                  <dd>{formatPrice(selected.monthlyPrice * months)}</dd>
                </div>
              </dl>
              <footer>
                <span>Tổng tiền thanh toán</span>
                <strong>{formatPrice(selected.monthlyPrice * months)}</strong>
              </footer>
            </div>
            <label className="subscription-consent">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span>
                Tôi đã kiểm tra gói, thời hạn và đồng ý{" "}
                <a href="/help" target="_blank" rel="noreferrer">
                  điều kiện sử dụng KHub
                </a>
                .
              </span>
            </label>
            {paymentError && <ErrorBox error={paymentError} />}
            <Button
              disabled={
                !accepted || !billing.data?.ready || paying || !branch.active
              }
              onClick={() => void pay()}
            >
              {paying ? "Đang tạo đơn…" : "Thanh toán"}
            </Button>
          </aside>
        </div>
      )}
      {step === 3 && (
        <div className="subscription-payment-layout">
          <aside>
            <section className="subscription-payment-info">
              <h2>Thông tin đơn hàng</h2>
              <dl>
                <div>
                  <dt>Nhà cung cấp</dt>
                  <dd>KHub HRM</dd>
                </div>
                <div>
                  <dt>Chi nhánh</dt>
                  <dd>{branch.name}</dd>
                </div>
                <div>
                  <dt>Mã đơn hàng</dt>
                  <dd>{order?.id || paymentId || "Đang tải…"}</dd>
                </div>
                <div>
                  <dt>Số tiền</dt>
                  <dd className="subscription-payment-amount">
                    {formatPrice(amount)}
                  </dd>
                </div>
              </dl>
            </section>
            {order?.status === "pending" && (
              <div className="subscription-countdown">
                <strong>
                  <Clock3 size={18} /> Đơn hàng sẽ hết hạn sau
                </strong>
                <div>
                  {remaining.map((n, i) => (
                    <span key={i}>
                      <b>{String(n).padStart(2, "0")}</b>
                      {["giờ", "phút", "giây"][i]}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>
          <section className="subscription-payment-panel">
            <p className="subscription-overline">THANH TOÁN ĐƠN HÀNG</p>
            <h1>
              {isCard ? "Thanh toán bằng thẻ" : "Quét mã QR hoặc chuyển khoản"}
            </h1>
            <div className="subscription-payment-content">
              <div className="subscription-bank-details">
                <h2>
                  {bankTransfer
                    ? "Thông tin chuyển khoản"
                    : "Thanh toán qua SePay"}
                </h2>
                <dl>
                  <div>
                    <dt>Gói dịch vụ</dt>
                    <dd>{order?.plan_name ?? "Đang tải…"}</dd>
                  </div>
                  <div>
                    <dt>Số tiền thanh toán</dt>
                    <dd>{formatPrice(amount)}</dd>
                  </div>
                  <div>
                    <dt>Trạng thái</dt>
                    <dd aria-live="polite">
                      {payment.isLoading
                        ? "Đang kiểm tra…"
                        : order?.status === "review_required"
                          ? "Cần đối soát giao dịch"
                          : order?.status === "cancelled"
                            ? "Đơn đã hủy"
                            : seconds === 0 && order
                              ? "Đơn hàng đã hết hạn"
                              : "Đang chờ thanh toán"}
                    </dd>
                  </div>
                  {bankTransfer && (
                    <>
                      <div>
                        <dt>Ngân hàng</dt>
                        <dd>{bankTransfer.bank}</dd>
                      </div>
                      <div>
                        <dt>Số tài khoản</dt>
                        <dd>{bankTransfer.account}</dd>
                      </div>
                      <div>
                        <dt>Nội dung chuyển khoản</dt>
                        <dd className="subscription-transfer-reference">
                          {bankTransfer.reference}
                        </dd>
                      </div>
                    </>
                  )}
                </dl>
                {payment.error && <ErrorBox error={payment.error} />}{" "}
                {paymentError && <ErrorBox error={paymentError} />}
                <Button
                  variant="secondary"
                  onClick={() => {
                    void payment.refetch();
                    void billing.refetch();
                  }}
                >
                  Kiểm tra trạng thái
                </Button>
              </div>
              <div className="subscription-qr-panel">
                <h2>
                  {bankTransfer ? "Quét mã VietQR" : "Hướng dẫn thanh toán"}
                </h2>
                {bankTransfer ? (
                  failedQrUrl === bankTransfer.qr_url ? (
                    <p role="status">
                      Ảnh QR chưa tải được. Bạn có thể chuyển khoản theo đúng
                      thông tin trên đơn.
                    </p>
                  ) : (
                    <>
                      <img
                        className="subscription-qr-image"
                        src={bankTransfer.qr_url}
                        alt="Mã VietQR thanh toán đơn hàng KHub"
                        width={260}
                        height={260}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedQrUrl(bankTransfer.qr_url)}
                      />
                      <p>
                        Mở ứng dụng ngân hàng để quét mã và kiểm tra số tiền
                        trước khi chuyển.
                      </p>
                    </>
                  )
                ) : canPay &&
                  checkout?.checkout_url &&
                  checkout.order.id === order.id ? (
                  <>
                    <p>
                      {isCard
                        ? "Nhập thông tin thẻ trên trang thanh toán SePay."
                        : "Đơn này dùng mã QR trên trang thanh toán SePay."}
                    </p>
                    <Button onClick={openCheckout}>Tiếp tục qua SePay</Button>
                  </>
                ) : canPay ? (
                  <Button
                    disabled={paying}
                    onClick={async () => {
                      setPaying(true);
                      try {
                        setCheckout(
                          await api<CheckoutResult>(
                            "/brand/orders/" + order.id + "/resume",
                            "POST",
                            undefined,
                            true,
                            undefined,
                            branchId,
                          ),
                        );
                      } catch (error) {
                        setPaymentError(error as Error);
                      } finally {
                        setPaying(false);
                      }
                    }}
                  >
                    Tiếp tục thanh toán
                  </Button>
                ) : (
                  <p>
                    {order?.status === "review_required"
                      ? "Giao dịch đang chờ đối soát."
                      : order
                        ? order.status === "cancelled"
                          ? "Đơn đã hủy."
                          : "Đơn hàng đã hết hạn."
                        : "Đang tải thông tin thanh toán…"}
                  </p>
                )}
                {canPay && (
                  <p>Nếu đã chuyển tiền, chờ xác nhận; không thanh toán lại.</p>
                )}
              </div>
            </div>
            <p className="subscription-payment-footnote">
              Gói dịch vụ được kích hoạt khi KHub xác nhận giao dịch từ SePay.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
