import {
  type ReactNode,
  type ReactElement,
  type FormEvent,
  type RefObject,
  useState,
  useRef,
  useId,
  isValidElement,
  cloneElement,
  Children,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  X,
  AlertCircle,
  LoaderCircle,
  Plus,
  ChevronLeft,
  ShieldAlert,
} from "lucide-react";
import { ContentSkeleton, type SkeletonVariant } from "./ContentSkeleton";
import { ApiError } from "./api";

export function Avatar({ name, index = 0 }: { name: string; index?: number }) {
  return (
    <span className={`avatar tone-${index % 4}`}>
      {name
        .split(" ")
        .slice(-2)
        .map((n) => n[0])
        .join("")}
    </span>
  );
}

export function Button({
  children,
  variant = "",
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) {
  const content = Children.toArray(children);
  const iconOnly =
    content.length === 1 &&
    isValidElement(content[0]) &&
    (content[0].type === "svg" || typeof content[0].type !== "string");
  return (
    <button
      {...props}
      type={type}
      className={`button ${variant} ${iconOnly ? "button--icon-only" : ""} ${props.className || ""}`}
    >
      {children}
    </button>
  );
}
export function Badge({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Empty({
  title = "Chưa có dữ liệu",
  description = "Thông tin sẽ xuất hiện khi được cập nhật.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Plus size={24} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function ErrorBox({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const [dismissed, setDismissed] = useState<unknown>(null);
  const limit = error instanceof ApiError ? error.employeeLimit : undefined;
  const message =
    error instanceof Error ? error.message : "Không thể tải dữ liệu.";
  return (
    <div className="error-box" role="alert">
      {limit && (
        <Modal
          open={dismissed !== error}
          title="Cần nâng cấp gói dịch vụ"
          description={message}
          onClose={() => setDismissed(error)}
        >
          <div className="panel padded">
            <ShieldAlert size={20} aria-hidden="true" />
            <strong>{limit.branch_name}</strong>
            <p>
              {limit.plan_name} · {limit.used}/{limit.limit} nhân viên đang hoạt
              động
            </p>
          </div>
          <div className="row-actions">
            <Button variant="secondary" onClick={() => setDismissed(error)}>
              Để sau
            </Button>
            {limit.can_upgrade && (
              <a
                className="button"
                href={`/branches/${encodeURIComponent(limit.branch_id)}/subscription`}
              >
                Nâng cấp gói
              </a>
            )}
          </div>
        </Modal>
      )}
      <AlertCircle size={20} />
      <div>
        <strong>{message}</strong>
        {error instanceof ApiError &&
          error.fields.map((f) => (
            <p key={f.field}>
              {f.field}: {f.message}
            </p>
          ))}
        {retry && (
          <button type="button" onClick={retry}>
            Thử lại
          </button>
        )}
      </div>
    </div>
  );
}
export function Loading({
  variant = "list",
  label,
}: {
  variant?: SkeletonVariant;
  label?: string;
}) {
  return <ContentSkeleton variant={variant} label={label} />;
}
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
  className = "",
  backLabel,
  hideHeader = false,
  overlayClassName = "",
  focusContainerOnOpen = false,
  initialFocusRef,
  dismissible = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string | null;
  children: ReactNode;
  wide?: boolean;
  className?: string;
  backLabel?: string;
  hideHeader?: boolean;
  overlayClassName?: string;
  focusContainerOnOpen?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  dismissible?: boolean;
}) {
  const pickerPointer = useRef<PointerEvent | null>(null);
  const openingElement = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v && dismissible) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          onPointerDownCapture={(event) => {
            pickerPointer.current = contentRef.current?.querySelector(
              ".calendar-field-panel:popover-open",
            )
              ? event.nativeEvent
              : null;
          }}
          className={`modal-overlay ${overlayClassName}`.trim()}
        />
        <Dialog.Content
          ref={contentRef}
          {...(description === null ? { "aria-describedby": undefined } : {})}
          className={`modal ${wide ? "wide" : ""} ${className}`.trim()}
          onEscapeKeyDown={(event) => {
            if (
              !dismissible ||
              document.querySelector("select:open") ||
              contentRef.current?.querySelector('[data-date-open="true"]')
            )
              event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (
              !dismissible ||
              event.detail.originalEvent === pickerPointer.current ||
              contentRef.current?.querySelector('[data-date-open="true"]')
            )
              event.preventDefault();
          }}
          onOpenAutoFocus={(event) => {
            openingElement.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            if (initialFocusRef?.current) {
              event.preventDefault();
              initialFocusRef.current.focus({ preventScroll: true });
            } else if (focusContainerOnOpen) {
              event.preventDefault();
              contentRef.current?.focus({ preventScroll: true });
            }
          }}
          onCloseAutoFocus={(event) => {
            if (openingElement.current?.isConnected) {
              event.preventDefault();
              openingElement.current.focus({ preventScroll: true });
            }
          }}
        >
          {hideHeader ? (
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
          ) : (
            <div className="modal-heading">
              {backLabel && dismissible && (
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="icon-button modal-back"
                    aria-label={backLabel}
                  >
                    <ChevronLeft
                      size={24}
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  </button>
                </Dialog.Close>
              )}
              <div>
                <Dialog.Title>{title}</Dialog.Title>
                {description !== null && (
                  <Dialog.Description>
                    {description || "Kiểm tra thông tin trước khi thực hiện."}
                  </Dialog.Description>
                )}
              </div>
              {!backLabel && dismissible && (
                <Dialog.Close asChild>
                  <button className="icon-button" aria-label="Đóng">
                    <X size={20} />
                  </button>
                </Dialog.Close>
              )}
            </div>
          )}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Form({
  onSubmit,
  children,
  label = "Lưu thông tin",
  disabled = false,
  pendingLabel = "Đang xử lý…",
  formatError,
  footer,
}: {
  onSubmit: (data: FormData) => Promise<unknown>;
  children: ReactNode;
  label?: string;
  disabled?: boolean;
  pendingLabel?: string;
  formatError?: (error: unknown) => unknown;
  footer?: ReactNode;
}) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState<unknown>(null);
  const submitting = useRef(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (disabled || submitting.current) return;
    const data = new FormData(e.currentTarget);
    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      await onSubmit(data);
    } catch (err) {
      setError(err);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="form" aria-busy={pending}>
      {footer ? <div className="form-fields">{children}</div> : children}
      {!!error && <ErrorBox error={formatError ? formatError(error) : error} />}
      {footer ? (
        <div className="form-footer">
          {footer}
          <Button disabled={pending || disabled} type="submit">
            {pending && <LoaderCircle size={16} className="spin" />}
            {pending ? pendingLabel : label}
          </Button>
        </div>
      ) : (
        <Button disabled={pending || disabled} type="submit">
          {pending && <LoaderCircle size={16} className="spin" />}
          {pending ? pendingLabel : label}
        </Button>
      )}
    </form>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const id = useId();
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<{ id?: string }>, { id })
    : children;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {control}
    </div>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}
