import { useRef, useState } from "react";
import { Download, UploadCloud } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Modal } from "../components";
import { useWorkspace } from "../workspace";
import { downloadEmployeeFile, readBase64 } from "./employee-record-utils";
import "./employee-directory.css";

type Preview = {
  valid: boolean;
  total: number;
  preview_digest: string;
  rows: {
    row: number;
    employee_code: string;
    employee_name: string;
    code: string;
    template_name: string;
    errors: string[];
    data?: {
      start_day: string;
      signed_on: string;
      term_months?: number;
      signature_status: string;
      contract_type: string;
    };
  }[];
};
export function ContractImport({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const picker = useRef<HTMLInputElement>(null),
    generation = useRef(0),
    lock = useRef(false);
  const [file, setFile] = useState<{ name: string; content: string } | null>(
    null,
  );
  const [kind, setKind] = useState("main"),
    [preview, setPreview] = useState<Preview | null>(null),
    [tab, setTab] = useState("valid"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [discard, setDiscard] = useState(false),
    [result, setResult] = useState<number | null>(null);
  const close = () => {
    if (!busy) {
      if (file && result === null) setDiscard(true);
      else onClose();
    }
  };
  async function choose(value?: File) {
    if (!value || busy) return;
    const id = ++generation.current;
    setPreview(null);
    setFile(null);
    setError(null);
    if (!value.name.toLowerCase().endsWith(".xlsx") || value.size > 600000) {
      setError(new Error("Chọn file .xlsx tối đa 600 KB."));
      return;
    }
    try {
      const content = await readBase64(value);
      if (id === generation.current) setFile({ name: value.name, content });
    } catch (e) {
      if (id === generation.current) setError(e);
    }
  }
  async function run(commit = false) {
    if (!file || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const body = {
        file_base64: file.content,
        kind,
        ...(commit ? { preview_digest: preview?.preview_digest } : {}),
      };
      if (commit) {
        const saved = await api<{ created: number }>(
          "/contract-records/import",
          "POST",
          body,
        );
        setResult(saved.created);
        await onSaved();
      } else {
        const checked = await api<Preview>(
          "/contract-records/import-preview",
          "POST",
          body,
        );
        setPreview(checked);
        setTab(checked.valid ? "valid" : "invalid");
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <>
      <Modal open title="Thêm hợp đồng từ Excel" onClose={close} wide>
        <div className="employee-import-layout contract-import-layout">
          {result !== null ? (
            <section role="status">
              <h3>Đã thêm {result} hợp đồng</h3>
              <p>
                Các hợp đồng được lưu ở trạng thái bản nháp. Mở hồ sơ để kiểm
                tra và phát hành.
              </p>
              <Button onClick={onClose}>Đóng</Button>
            </section>
          ) : (
            <>
              <aside>
                <div className={!preview ? "active" : ""}>
                  Bước 1: Chọn file
                </div>
                <div className={preview ? "active" : ""}>
                  Bước 2: Kiểm tra dữ liệu
                </div>
              </aside>
              <section>
                {!!error && <ErrorBox error={error} />}
                {!preview ? (
                  <>
                    <label className="field">
                      Chi nhánh *
                      <select
                        aria-label="Chi nhánh nhập hợp đồng"
                        value={me.branch.id}
                        disabled
                      >
                        <option value={me.branch.id}>{me.branch.name}</option>
                      </select>
                    </label>
                    <fieldset className="contract-import-kind">
                      <legend>Loại</legend>
                      <label>
                        <input
                          type="radio"
                          name="contract-import-kind"
                          checked={kind === "main"}
                          onChange={() => setKind("main")}
                        />{" "}
                        Hợp đồng
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="contract-import-kind"
                          checked={kind === "addendum"}
                          onChange={() => setKind("addendum")}
                        />{" "}
                        Phụ lục hợp đồng
                      </label>
                    </fieldset>
                    <strong>
                      Chọn file dữ liệu chuẩn bị nhập vào phần mềm *
                    </strong>
                    <div
                      className="employee-import-drop"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        void choose(e.dataTransfer.files[0]);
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
                          Tải file mẫu → nhập dữ liệu → tải file đã hoàn thiện
                          lên
                        </small>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={async () => {
                          try {
                            await downloadEmployeeFile(
                              "/contract-records/import-template",
                            );
                          } catch (e) {
                            setError(e);
                          }
                        }}
                      >
                        <Download size={16} /> Tải xuống
                      </Button>
                    </div>
                    <p className="muted">
                      Giữ mã nhân viên đúng hồ sơ và tên mẫu đúng danh mục.
                      Không thay đổi hợp đồng đã có bằng file nhập.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="contract-import-notice">
                      Kiểm tra dữ liệu trước khi thêm. “Đã ký” là trạng thái
                      khai báo trong file; bản nháp chưa được phát hành.
                    </p>
                    <div className="employee-review-tabs">
                      <button
                        className="is-valid"
                        onClick={() => setTab("valid")}
                      >
                        Hợp lệ (
                        {preview.rows.filter((x) => !x.errors.length).length})
                      </button>
                      <button
                        className="is-invalid"
                        onClick={() => setTab("invalid")}
                      >
                        Không hợp lệ (
                        {preview.rows.filter((x) => x.errors.length).length})
                      </button>
                    </div>
                    <div className="employee-import-preview employee-review-table">
                      <table>
                        <thead>
                          <tr>
                            <th>Mã nhân viên</th>
                            <th>Nhân viên</th>
                            <th>Mã hợp đồng</th>
                            <th>Mẫu hợp đồng / thông tin</th>
                            {tab === "invalid" && <th>Lỗi cần sửa</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {preview.rows
                            .filter((x) =>
                              tab === "valid"
                                ? !x.errors.length
                                : !!x.errors.length,
                            )
                            .map((x) => (
                              <tr key={x.row}>
                                <td>
                                  {x.employee_code}
                                  <small>Dòng {x.row}</small>
                                </td>
                                <td>{x.employee_name}</td>
                                <td>{x.code || "Tự tạo mã"}</td>
                                <td>
                                  {x.template_name}
                                  {x.data && (
                                    <details>
                                      <summary>Xem thông tin hợp đồng</summary>
                                      <p>
                                        Bắt đầu: {x.data.start_day} · Ngày ký:{" "}
                                        {x.data.signed_on}
                                      </p>
                                      <p>
                                        Thời hạn:{" "}
                                        {x.data.term_months || "Không nhập"}{" "}
                                        tháng ·{" "}
                                        {x.data.signature_status === "signed"
                                          ? "Đã ký (khai báo)"
                                          : "Chưa ký"}
                                      </p>
                                    </details>
                                  )}
                                </td>
                                {tab === "invalid" && (
                                  <td>{x.errors.join(" · ")}</td>
                                )}
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      {!preview.rows.some((x) =>
                        tab === "valid" ? !x.errors.length : !!x.errors.length,
                      ) && (
                        <div className="employee-review-empty">
                          Chưa có dữ liệu
                        </div>
                      )}
                    </div>
                  </>
                )}
                <div className="employee-import-footer">
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => (preview ? setPreview(null) : close())}
                  >
                    Quay lại
                  </Button>
                  <Button
                    disabled={busy || !file || (!!preview && !preview.valid)}
                    onClick={() => void run(!!preview)}
                  >
                    {busy
                      ? "Đang xử lý…"
                      : preview
                        ? "Thêm hợp đồng"
                        : "Tiếp tục"}
                  </Button>
                </div>
              </section>
            </>
          )}
        </div>
      </Modal>
      <Modal
        open={discard}
        title="Thay đổi chưa được lưu"
        onClose={() => setDiscard(false)}
      >
        <p>
          Bạn có thay đổi chưa được lưu. Nếu đóng, những thay đổi này sẽ bị mất.
        </p>
        <div className="contract-discard-actions">
          <Button onClick={() => setDiscard(false)}>Tiếp tục chỉnh sửa</Button>
          <Button variant="secondary" onClick={onClose}>
            Đóng không lưu
          </Button>
        </div>
      </Modal>
    </>
  );
}
