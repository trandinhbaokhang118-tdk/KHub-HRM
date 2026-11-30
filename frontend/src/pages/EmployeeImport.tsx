import { useRef, useState } from "react";
import { AlertTriangle, Download, UploadCloud } from "lucide-react";
import { api } from "../api";
import { InvitationResult } from "./EmployeeInvitationForm";
import { EmployeeEmailStatus, type EmailDelivery } from "./EmployeeEmailStatus";
import { Button, ErrorBox, Modal } from "../components";
import {
  downloadEmployeeFile,
  readBase64,
  employeeFieldLabels,
} from "./employee-record-utils";
type Preview = {
  sheets: string[];
  sheet: string;
  valid: boolean;
  total: number;
  preview_digest: string;
  rows: {
    row: number;
    code: string;
    email?: string;
    name: string;
    action: string;
    errors: string[];
    data?: { personal: Record<string, unknown> };
  }[];
};
export function EmployeeImport({
  onClose,
  onSaved,
  invite = false,
}: {
  onClose: () => void;
  onSaved: () => Promise<void>;
  invite?: boolean;
}) {
  const [file, setFile] = useState<{ name: string; content: string } | null>(
    null,
  );
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mode, setMode] = useState("create");
  const [reviewTab, setReviewTab] = useState<"valid" | "invalid">("valid");
  const [sheet, setSheet] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [result, setResult] = useState<{
    created: number;
    updated: number;
    email_deliveries?: (EmailDelivery & {
      email: string;
      employee_id: string;
    })[];
    invitations?: {
      name: string;
      email: string;
      invitation: string;
      expires_at: string;
      email_delivery?: EmailDelivery;
    }[];
  } | null>(null);
  const generation = useRef(0);
  const picker = useRef<HTMLInputElement>(null);
  async function choose(selected?: File) {
    if (!selected) return;
    const id = ++generation.current;
    setError(null);
    setPreview(null);
    setFile(null);
    setSheet("");
    if (
      !selected.name.toLowerCase().endsWith(".xlsx") ||
      selected.size > 600000
    ) {
      setError(new Error("Chọn file .xlsx tối đa 600 KB."));
      return;
    }
    try {
      const content = await readBase64(selected);
      if (id === generation.current) setFile({ name: selected.name, content });
    } catch (e) {
      if (id === generation.current) setError(e);
    }
  }
  async function validate(selectedSheet = sheet) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const data = await api<Preview>(
        "/employee-records/import-preview",
        "POST",
        {
          file_base64: file.content,
          sheet: selectedSheet,
          mode,
          create_invitations: invite,
          send_invitation_email: true,
        },
      );
      setPreview(data);
      setReviewTab(data.valid ? "valid" : "invalid");
      setSheet(data.sheet);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      open
      wide
      title={invite ? "Thêm lời mời từ Excel" : "Thêm nhân viên từ Excel"}
      onClose={() => {
        if (!busy) {
          generation.current++;
          onClose();
        }
      }}
    >
      <div className="employee-import-layout">
        <aside>
          <div className={!preview ? "active" : ""}>Bước 1: Chọn file</div>
          <div className={preview ? "active" : ""}>
            Bước 2: Kiểm tra dữ liệu
          </div>
        </aside>
        <section>
          {result ? (
            <div role="status">
              <h2>Nhập nhân viên thành công</h2>
              <p>
                Đã thêm {result.created}, cập nhật {result.updated} nhân viên.
              </p>
              {result.invitations && (
                <InvitationResult invitations={result.invitations} />
              )}
              {result.email_deliveries &&
                !result.invitations &&
                result.email_deliveries.map((d, i) => (
                  <div key={d.id || i}>
                    <strong>{d.email}</strong>
                    <EmployeeEmailStatus delivery={d} />
                  </div>
                ))}
              <Button onClick={onClose}>Đóng</Button>
            </div>
          ) : (
            <>
              {!preview ? (
                <>
                  <strong>
                    Chọn file dữ liệu chuẩn bị nhập vào phần mềm *
                  </strong>
                  <div
                    className="employee-import-drop"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!busy) void choose(e.dataTransfer.files[0]);
                    }}
                  >
                    <UploadCloud size={30} />
                    <span>
                      {file?.name ||
                        "Chọn file hoặc kéo thả file đã hoàn thiện vào đây…"}
                    </span>
                    <Button
                      variant="secondary"
                      onClick={() => picker.current?.click()}
                    >
                      Chọn file
                    </Button>
                    <input
                      ref={picker}
                      type="file"
                      hidden
                      accept=".xlsx"
                      onChange={(e) => void choose(e.target.files?.[0])}
                    />
                  </div>
                  <div className="employee-template-download">
                    <div>
                      <strong>Tải file Excel mẫu</strong>
                      <small>
                        Giữ số điện thoại và mã nhân viên ở định dạng văn bản.
                      </small>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={async () => {
                        setError(null);
                        try {
                          await downloadEmployeeFile(
                            "/employee-records/template",
                          );
                        } catch (e) {
                          setError(e);
                        }
                      }}
                    >
                      <Download size={16} />
                      Tải xuống
                    </Button>
                  </div>
                  <label className="field">
                    Cách nhập
                    <select
                      value={mode}
                      onChange={(e) => setMode(e.target.value)}
                    >
                      <option value="create">
                        Chỉ thêm mới — báo lỗi nếu mã đã tồn tại
                      </option>
                      <option value="upsert">
                        Thêm mới và cập nhật theo mã trong chi nhánh
                      </option>
                    </select>
                  </label>
                  <p className="muted">
                    Tên chi nhánh, chức vụ, bộ phận, level cần khớp danh mục
                    hiện có. Không tạo tài khoản đăng nhập từ file.
                  </p>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />{" "}
                    Tôi đã kiểm tra dữ liệu và có quyền nhập hồ sơ nhân viên.
                  </label>
                  <div className="employee-import-footer">
                    <Button variant="secondary" onClick={onClose}>
                      Quay lại
                    </Button>
                    <Button
                      disabled={!file || !consent || busy}
                      onClick={() => void validate()}
                    >
                      {busy ? "Đang kiểm tra…" : "Tiếp tục"}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <label className="field">
                    Sheet dữ liệu
                    <select
                      value={sheet}
                      disabled={busy}
                      onChange={(e) => {
                        setPreview(null);
                        setSheet(e.target.value);
                        void validate(e.target.value);
                      }}
                    >
                      {preview.sheets.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <div className="employee-review-notice">
                    <AlertTriangle size={22} />
                    <div>
                      Kiểm tra thông tin nhân viên trước khi thêm vào hệ thống.
                      <br />
                      Sau khi xác nhận, hệ thống xếp hàng email hướng dẫn đăng
                      ký cho nhân viên chưa có tài khoản. Trạng thái gửi thực tế
                      hiển thị sau khi thêm.
                    </div>
                  </div>
                  <div
                    className="employee-review-tabs"
                    aria-label="Kết quả kiểm tra dữ liệu"
                  >
                    <button
                      type="button"
                      className={
                        reviewTab === "valid" ? "is-valid selected" : "is-valid"
                      }
                      onClick={() => setReviewTab("valid")}
                    >
                      Hợp lệ (
                      {preview.rows.filter((row) => !row.errors.length).length})
                    </button>
                    <button
                      type="button"
                      className={
                        reviewTab === "invalid"
                          ? "is-invalid selected"
                          : "is-invalid"
                      }
                      onClick={() => setReviewTab("invalid")}
                    >
                      Không hợp lệ (
                      {preview.rows.filter((row) => row.errors.length).length})
                    </button>
                  </div>
                  <div className="employee-import-preview employee-review-table">
                    <table>
                      <thead>
                        <tr>
                          <th>Mã nhân viên</th>
                          <th>Email</th>
                          <th>Tên nhân viên</th>
                          {reviewTab === "invalid" && <th>Lỗi cần sửa</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows
                          .filter((row) =>
                            reviewTab === "valid"
                              ? !row.errors.length
                              : !!row.errors.length,
                          )
                          .map((row) => (
                            <tr key={row.row}>
                              <td>
                                {row.code || "Tạo mã tự động"}
                                <small>
                                  Dòng {row.row} ·{" "}
                                  {row.action === "update"
                                    ? "Cập nhật"
                                    : "Thêm mới"}
                                </small>
                              </td>
                              <td>
                                {String(
                                  row.email || row.data?.personal.email || "—",
                                )}
                              </td>
                              <td>
                                <strong>{row.name}</strong>
                                {row.data && (
                                  <details>
                                    <summary>Xem thông tin nhân viên</summary>
                                    {Object.entries(row.data.personal).map(
                                      ([key, value]) => (
                                        <div key={key}>
                                          <strong>
                                            {employeeFieldLabels[key] || key}:
                                          </strong>{" "}
                                          {String(value ?? "")}
                                        </div>
                                      ),
                                    )}
                                  </details>
                                )}
                              </td>
                              {reviewTab === "invalid" && (
                                <td>
                                  {row.errors.map((e, i) => (
                                    <p
                                      className="employee-import-error"
                                      key={i}
                                    >
                                      {e}
                                    </p>
                                  ))}
                                </td>
                              )}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    {!preview.rows.some((row) =>
                      reviewTab === "valid"
                        ? !row.errors.length
                        : !!row.errors.length,
                    ) && (
                      <div className="employee-review-empty">
                        Chưa có dữ liệu
                      </div>
                    )}
                  </div>
                  <p className="employee-salary-note">
                    Toàn bộ lượt nhập được lưu cùng lúc. Nếu file hoặc hồ sơ
                    thay đổi sau xem trước, cần kiểm tra lại. PARTTIME theo giờ,
                    FULLTIME theo tháng; mức lớn hơn 0 tạo đơn giá từ ngày gia
                    nhập. Không ghi đè lịch sử đơn giá hoặc kỳ lương đã chốt.
                  </p>
                  <div className="employee-import-footer">
                    <Button
                      disabled={busy}
                      variant="secondary"
                      onClick={() => setPreview(null)}
                    >
                      Quay lại
                    </Button>
                    <Button
                      disabled={busy || !preview.valid}
                      onClick={async () => {
                        if (!file) return;
                        setBusy(true);
                        setError(null);
                        try {
                          const saved = await api<{
                            created: number;
                            updated: number;
                            email_deliveries?: (EmailDelivery & {
                              email: string;
                              employee_id: string;
                            })[];
                          }>("/employee-records/import", "POST", {
                            file_base64: file.content,
                            sheet: preview.sheet,
                            mode,
                            preview_digest: preview.preview_digest,
                            create_invitations: invite,
                            send_invitation_email: true,
                          });
                          setResult(saved);
                          await onSaved();
                        } catch (e) {
                          setError(e);
                          setPreview(null);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {busy
                        ? "Đang nhập…"
                        : invite
                          ? "Tạo lời mời"
                          : "Thêm nhân viên"}
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
          {!!error && <ErrorBox error={error} />}
        </section>
      </div>
    </Modal>
  );
}
