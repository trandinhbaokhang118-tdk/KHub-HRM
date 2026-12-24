import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  LogOut,
  UserRoundPlus,
  ShieldCheck,
  UserRound,
  Globe,
  ListChecks,
  Gift,
  ReceiptText,
  History,
  Building2,
  Cookie,
  Download,
} from "lucide-react";
import { api } from "./api";
import { Avatar, Button, ErrorBox, Modal } from "./components";
import { installApp, canInstall } from "./pwa";
import { useWorkspace } from "./workspace";
import { languageOptions, useLocale, type Locale } from "./locale";
import "./account-menu.css";
export function LogoutControl({
  onLogout,
  admin = false,
  owner = false,
  addAccount = false,
  children,
}: {
  onLogout: () => void;
  admin?: boolean;
  owner?: boolean;
  addAccount?: boolean;
  children?: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const inFlight = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  function dismiss() {
    if (inFlight.current) return;
    setConfirming(false);
    setError(null);
  }
  async function submitLogout() {
    if (inFlight.current) return;
    if (
      addAccount &&
      !window.confirm(
        "Để đăng nhập tài khoản khác, phiên hiện tại sẽ được đăng xuất. Tiếp tục?",
      )
    )
      return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      await api("/auth/logout", "POST");
      onLogout();
    } catch (failure) {
      setError(failure);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={
          admin
            ? "button secondary ac-logout"
            : addAccount
              ? undefined
              : "account-logout"
        }
        aria-label={
          admin ? (pending ? "Đang đăng xuất…" : "Đăng xuất") : undefined
        }
        title={admin ? (pending ? "Đang đăng xuất…" : "Đăng xuất") : undefined}
        disabled={pending}
        aria-busy={pending}
        aria-haspopup={addAccount ? undefined : "dialog"}
        onClick={() => (addAccount ? void submitLogout() : setConfirming(true))}
      >
        {admin && (children ?? <LogOut size={19} aria-hidden="true" />)}
        {!admin &&
          (addAccount ? (
            <UserRoundPlus size={19} />
          ) : (
            <LogOut size={19} aria-hidden="true" />
          ))}
        {!admin &&
          (pending
            ? addAccount
              ? "Đang mở đăng nhập…"
              : "Đang đăng xuất…"
            : addAccount
              ? "Thêm tài khoản"
              : "Đăng xuất")}
      </button>
      {!addAccount ? (
        <Modal
          open={confirming}
          title="Xác nhận đăng xuất"
          description={
            admin
              ? "Bạn có muốn đăng xuất khỏi trang quản trị KHub?"
              : "Bạn có muốn đăng xuất khỏi KHub?"
          }
          className={owner ? "account-logout-dialog owner-logout-dialog" : "account-logout-dialog"}
          initialFocusRef={cancel}
          dismissible={!pending}
          onClose={dismiss}
        >
          {!!error && <ErrorBox error={error} />}
          <div className="account-logout-actions">
            <button
              type="button"
              ref={cancel}
              className="button secondary"
              disabled={pending}
              onClick={dismiss}
            >
              Hủy
            </button>
            <Button
              variant={owner ? "" : "danger"}
              disabled={pending}
              onClick={submitLogout}
            >
              {pending ? "Đang đăng xuất…" : "Đăng xuất"}
            </Button>
          </div>
        </Modal>
      ) : (
        !!error && <ErrorBox error={error} />
      )}
    </>
  );
}

export function EmployeeAccountMenu({
  name,
  login,
  onLogout,
}: {
  name: string;
  login?: string;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { me } = useWorkspace();
  const { locale, setLocale } = useLocale();
  const [details, setDetails] = useState<"cookies" | "download" | null>(null);
  const region = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (document.querySelector(".account-logout-dialog")) return;
      if (!region.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !(
          event.target instanceof Element &&
          event.target.closest('[role="dialog"]')
        ) &&
        !document.querySelector(".account-logout-dialog")
      ) {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="employee-account" ref={region}>
      <button
        type="button"
        ref={trigger}
        className="employee-avatar-trigger"
        aria-label="Mở menu tài khoản"
        aria-expanded={open}
        aria-controls="employee-account-panel"
        onClick={() => setOpen(!open)}
      >
        <Avatar name={name} />
      </button>
      {open && (
        <div id="employee-account-panel" className="employee-account-panel">
          <div className="account-menu-identity">
            <Avatar name={name} />
            <div>
              <strong>{name}</strong>
              {login && <span>{login}</span>}
            </div>
          </div>
          <NavLink to="/account/profile" onClick={() => setOpen(false)}>
            <UserRound size={18} /> Thông tin cá nhân
          </NavLink>
          <NavLink to="/account/security" onClick={() => setOpen(false)}>
            <ShieldCheck size={18} /> Bảo mật tài khoản
          </NavLink>
          <label className="account-menu-language">
            <Globe size={18} aria-hidden="true" /> Ngôn ngữ
            <select
              className="account-language-choice"
              value={locale}
              onChange={(event) => setLocale(event.target.value as Locale)}
            >
              {languageOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {me.role === "owner" && (
            <>
              <NavLink to="/referral/overview" onClick={() => setOpen(false)}>
                <Gift size={18} /> Giới thiệu và nhận thưởng
              </NavLink>
              <NavLink to="/license-history" onClick={() => setOpen(false)}>
                <ReceiptText size={18} /> Lịch sử mua bản quyền
              </NavLink>
              <NavLink to="/activity-log" onClick={() => setOpen(false)}>
                <History size={18} /> Lịch sử thao tác
              </NavLink>
              <button
                className="account-action"
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(new Event("khub:open-setup"));
                }}
              >
                <ListChecks size={18} /> Xem lại hướng dẫn thiết lập
              </button>
            </>
          )}
          {me.role !== "admin" && (
            <NavLink to="/employee/account?view=switch-company" onClick={() => setOpen(false)}>
              <Building2 size={18} /> Đổi nơi làm việc
            </NavLink>
          )}
          {me.role === "owner" && (
            <NavLink to="/catalog/branches" onClick={() => setOpen(false)}>
              <Building2 size={18} /> Quản lý chi nhánh
            </NavLink>
          )}
          <button
            className="account-action"
            onClick={() => {
              setOpen(false);
              setDetails("cookies");
            }}
          >
            <Cookie size={18} /> Cài đặt cookie
          </button>
          <button
            className="account-action"
            onClick={async () => {
              if (canInstall()) await installApp();
              else {
                setOpen(false);
                setDetails("download");
              }
            }}
          >
            <Download size={18} /> Tải ứng dụng{" "}
            <small className="account-app-badge">Web</small>
          </button>
          <LogoutControl onLogout={onLogout} owner={me.role === "owner"} />
        </div>
      )}
      {details && (
        <Modal
          open
          title={
            details === "cookies" ? "Cài đặt cookie" : "Cài đặt ứng dụng KHub"
          }
          onClose={() => setDetails(null)}
        >
          {details === "cookies" ? (
            <>
              <p>
                KHub sử dụng cookie phiên đăng nhập cần thiết để duy trì tài
                khoản và bảo vệ phiên. Không thể tắt cookie này khi đang đăng
                nhập.
              </p>
              <p>
                Chưa có tùy chọn cookie quảng cáo hoặc phân tích trong ứng dụng.
              </p>
            </>
          ) : (
            <>
              <p>
                Bạn có thể cài KHub từ menu trình duyệt bằng “Cài đặt ứng dụng”
                hoặc “Thêm vào màn hình chính” khi trình duyệt hỗ trợ.
              </p>
              <p>
                Trên iPhone/iPad, mở bằng Safari → Chia sẻ → Thêm vào màn hình
                chính. Chưa có bản tải ứng dụng native.
              </p>
            </>
          )}
          <Button onClick={() => setDetails(null)}>Đã hiểu</Button>
        </Modal>
      )}
    </div>
  );
}
