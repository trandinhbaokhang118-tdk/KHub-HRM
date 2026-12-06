import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Modal } from "./components";

export function useConfirmAction() {
  const [message, setMessage] = useState<string | null>(null);
  const resolve = useRef<((accepted: boolean) => void) | null>(null);
  const confirm = useCallback((text: string) => {
    resolve.current?.(false);
    setMessage(text);
    return new Promise<boolean>((done) => {
      resolve.current = done;
    });
  }, []);
  const finish = (accepted: boolean) => {
    resolve.current?.(accepted);
    resolve.current = null;
    setMessage(null);
  };
  useEffect(
    () => () => {
      resolve.current?.(false);
    },
    [],
  );
  return {
    confirm,
    confirmation: (
      <Modal
        open={message !== null}
        title="Xác nhận thao tác"
        onClose={() => finish(false)}
        description={message}
      >
        <div className="actions">
          <Button variant="secondary" onClick={() => finish(false)}>
            Tiếp tục chỉnh sửa
          </Button>
          <Button onClick={() => finish(true)}>Bỏ thay đổi và tiếp tục</Button>
        </div>
      </Modal>
    ),
  };
}

// Browser unloads use the browser's required native warning; app links use Modal.
export function useUnsavedChanges(
  dirty: boolean,
  confirm: (message: string) => Promise<boolean>,
  busy = false,
) {
  const navigate = useNavigate();
  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const follow = (event: MouseEvent) => {
      if (
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target ||
        anchor.hasAttribute("download")
      )
        return;
      const url = new URL(anchor.href);
      if (
        url.origin !== location.origin ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      if (busy) return;
      void confirm("Bạn có thay đổi chưa lưu. Bỏ thay đổi và rời trang?").then(
        (accepted) => {
          if (accepted) navigate(url.pathname + url.search + url.hash);
        },
      );
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", follow, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", follow, true);
    };
  }, [dirty, busy, confirm, navigate]);
}
