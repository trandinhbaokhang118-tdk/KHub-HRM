import { PasswordChangeForm } from "./pages/AccountSecurity";
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Button, Modal } from "./components";

export function ChangePasswordButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <KeyRound size={16} /> Đổi mật khẩu
      </Button>
      {open && (
        <Modal open title="Đổi mật khẩu" onClose={() => setOpen(false)}>
          <p>Sau khi đổi mật khẩu, bạn cần đăng nhập lại.</p>
          <PasswordChangeForm />
        </Modal>
      )}
    </>
  );
}
