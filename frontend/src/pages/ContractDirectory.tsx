import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  MoreHorizontal,
  Printer,
  RefreshCw,
} from "lucide-react";
import { api, setActiveBranch } from "../api";
import { Avatar, Button, ErrorBox, Field, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import type { ContractTemplate, EmploymentContract } from "../types";
import type { BranchOption } from "./Branches";
import { ContractsPage } from "./Contracts";
import { ContractImport } from "./ContractImport";
import { downloadEmployeeFile } from "./employee-record-utils";
import "./employee-directory.css";
import "./contract-directory.css";

const typeLabels: Record<string, string> = {
  probation: "Hợp đồng thử việc",
  fixed: "HĐLĐ xác định thời hạn (≤ 36 tháng)",
  indefinite: "HĐLĐ không xác định thời hạn",
  other: "Khác",
};
const states: Record<string, string> = {
  effective: "Đang hiệu lực",
  soon: "Sắp hết hạn",
  expired: "Đã hết hạn",
  missing: "Chưa có hợp đồng",
  draft: "Bản nháp",
  upcoming: "Chưa đến hiệu lực",
  ended: "Đã kết thúc",
};
type Row = {
  employee_id: string;
  employee_name: string;
  employee_code: string;
  state: string;
  template_name: string | null;
  contract: EmploymentContract | null;
};
type Directory = {
  items: Row[];
  total: number;
  summary: Record<string, number>;
};
function termEnd(start: string, months: string) {
  if (
    !start ||
    !months ||
    !Number.isInteger(Number(months)) ||
    Number(months) < 1 ||
    Number(months) > 600
  )
    return "";
  const [year, month, day] = start.split("-").map(Number);
  const last = new Date(
    Date.UTC(year, month - 1 + Number(months) + 1, 0),
  ).getUTCDate();
  const result = new Date(
    Date.UTC(year, month - 1 + Number(months), Math.min(day, last)),
  );
  result.setUTCDate(result.getUTCDate() - 1);
  return result.toISOString().slice(0, 10);
}
function ContractForm({
  person,
  onClose,
  onSaved,
}: {
  person: Row;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const templates = useQuery({
    queryKey: ["contract-templates"],
    queryFn: () => api<ContractTemplate[]>("/contract-templates"),
  });
  const [code, setCode] = useState(""),
    [type, setType] = useState(""),
    [template, setTemplate] = useState(""),
    [term, setTerm] = useState(""),
    [start, setStart] = useState(""),
    [manualEnd, setEnd] = useState(""),
    [signed, setSigned] = useState("");
  const [dirty, setDirty] = useState(false),
    [discard, setDiscard] = useState(false),
    [preview, setPreview] = useState(false),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState<EmploymentContract | null>(null),
    [error, setError] = useState<unknown>(null);
  const lock = useRef(false),
    intent = useRef(false);
  const end =
    type === "indefinite" ? "" : term ? termEnd(start, term) : manualEnd;
  const chosen = templates.data?.find((x) => x.revision_id === template);
  const close = () => {
    if (!busy) {
      if (dirty && !saved) setDiscard(true);
      else onClose();
    }
  };
  const formRef = useRef<HTMLFormElement>(null);
  const showPreview = () => {
    if (formRef.current?.reportValidity()) setPreview(true);
  };
  async function save() {
    if (lock.current || saved) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const item = await api<EmploymentContract>("/contract-records", "POST", {
        employee_id: person.employee_id,
        code,
        contract_type: type,
        template_revision_id: template,
        term_months: term ? Number(term) : null,
        start_day: start,
        end_day: end || null,
        signed_on: signed,
        kind: "main",
      });
      setSaved(item);
      setDirty(false);
      await onSaved();
      if (intent.current) {
        setPreview(true);
        setTimeout(() => window.print(), 300);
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
      <Modal
        open
        onClose={close}
        title={saved ? "Đã lưu hợp đồng" : "Thêm hợp đồng"}
      >
        {saved ? (
          <div className="contract-save-result">
            <p role="status">
              Đã lưu bản nháp {saved.code} cho {person.employee_name}.
            </p>
            <p>Kiểm tra nội dung trong hồ sơ trước khi phát hành nội bộ.</p>
            <Button onClick={() => setPreview(true)}>
              <Printer size={16} /> Xem và in hợp đồng
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Đóng
            </Button>
          </div>
        ) : (
          <form
            ref={formRef}
            className="contract-record-form"
            onChangeCapture={() => setDirty(true)}
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <div className="contract-form-body">
              <p className="contract-person">
                {person.employee_name} · {person.employee_code}
              </p>
              {!!error && <ErrorBox error={error} />}
              {!!templates.error && (
                <ErrorBox
                  error={templates.error}
                  retry={() => templates.refetch()}
                />
              )}
              <Field label="Mã hợp đồng">
                <input
                  value={code}
                  maxLength={80}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Nhập mã hợp đồng (để trống sẽ tự tạo)"
                />
              </Field>
              <Field label="Loại hợp đồng *">
                <select
                  required
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value);
                    if (e.target.value === "indefinite") {
                      setTerm("");
                      setEnd("");
                    }
                  }}
                >
                  <option value="">Chọn loại hợp đồng</option>
                  {Object.entries(typeLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Mẫu hợp đồng *">
                <select
                  required
                  disabled={templates.isLoading || !!templates.error}
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                >
                  <option value="">Chọn mẫu hợp đồng</option>
                  {templates.data
                    ?.filter((x) => x.active && x.kind === "main")
                    .map((x) => (
                      <option key={x.id} value={x.revision_id}>
                        {x.title}
                      </option>
                    ))}
                </select>
              </Field>
              {templates.data &&
                !templates.data.some((x) => x.active && x.kind === "main") && (
                  <p className="muted">
                    Chưa có mẫu nội dung.{" "}
                    <Link to="/contract-templates">Tạo mẫu hợp đồng</Link> trước
                    khi thêm.
                  </p>
                )}
              <Field label="Thời hạn hợp đồng">
                <div className="contract-term">
                  <input
                    aria-label="Thời hạn hợp đồng (tháng)"
                    type="number"
                    min={1}
                    max={type === "fixed" ? 36 : 600}
                    value={term}
                    disabled={type === "indefinite"}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder="Nhập số"
                  />
                  <span>Tháng</span>
                </div>
              </Field>
              <div className="contract-form-dates">
                <Field label="Ngày bắt đầu hợp đồng *">
                  <input
                    type="date"
                    required
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field label="Ngày hết hạn hợp đồng">
                  <input
                    type="date"
                    required={type === "fixed"}
                    value={end}
                    min={start}
                    disabled={type === "indefinite"}
                    readOnly={!!term}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Ngày ký trên hợp đồng *">
                <input
                  type="date"
                  required
                  value={signed}
                  onChange={(e) => setSigned(e.target.value)}
                />
              </Field>
            </div>
            <div className="contract-form-footer">
              <Button
                variant="secondary"
                disabled={busy || !chosen}
                onClick={showPreview}
              >
                Xem trước hợp đồng
              </Button>
              <Button
                className="contract-print-button"
                type="submit"
                disabled={busy || !chosen}
                onClick={() => {
                  intent.current = true;
                }}
              >
                Xác nhận và in
              </Button>
              <Button
                type="submit"
                disabled={busy || !chosen}
                onClick={() => {
                  intent.current = false;
                }}
              >
                {busy ? "Đang lưu…" : "Lưu"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
      <Modal
        open={preview}
        title="Xem trước hợp đồng"
        onClose={() => setPreview(false)}
        wide
      >
        <div className="contract-print-view">
          <h2>{chosen?.title}</h2>
          <p>
            Nhân viên: {person.employee_name} · {person.employee_code}
          </p>
          <p>
            Mã hợp đồng: {saved?.code || code || "Tạo khi lưu"} ·{" "}
            {typeLabels[type]}
          </p>
          <p>
            Ngày bắt đầu: {start} · Ngày hết hạn:{" "}
            {end || "Không xác định thời hạn"} · Ngày ký: {signed}
          </p>
          <p>{saved ? "Bản nháp đã lưu" : "Bản xem trước, chưa lưu"}</p>
          <div className="contract-content">{chosen?.body}</div>
        </div>
        <div className="contract-preview-actions">
          <Button variant="secondary" onClick={() => setPreview(false)}>
            Quay lại
          </Button>
          {saved && (
            <Button onClick={() => window.print()}>
              <Printer size={16} /> In hợp đồng
            </Button>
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

export function ContractDirectory() {
  const { me } = useWorkspace(),
    client = useQueryClient();
  const [search, setSearch] = useState(""),
    [department, setDepartment] = useState(""),
    [status, setStatus] = useState(""),
    [type, setType] = useState(""),
    [signature, setSignature] = useState(""),
    [kind, setKind] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    department_id: "",
    status: "",
    contract_type: "",
    signature_status: "",
    kind: "",
  });
  const [page, setPage] = useState(1),
    [size, setSize] = useState(20),
    [more, setMore] = useState(false),
    [menu, setMenu] = useState(false),
    [importing, setImporting] = useState(false),
    [person, setPerson] = useState<Row | null>(null),
    [history, setHistory] = useState<Row | null>(null),
    [error, setError] = useState<unknown>(null);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const departments = useQuery({
    queryKey: ["employee-record-references", "departments", me.branch.id],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/departments"),
  });
  const query = useQuery({
    queryKey: ["contract-directory", me.branch.id, filters, page, size],
    queryFn: () =>
      api<Directory>(
        `/contract-records?${new URLSearchParams({ ...filters, page: String(page), page_size: String(size) })}`,
      ),
  });
  async function refresh() {
    await client.invalidateQueries({
      predicate: (x) =>
        [
          "contract-directory",
          "contracts",
          "contract-detail",
          "notifications",
        ].includes(String(x.queryKey[0])),
    });
  }
  const total = query.data?.total || 0;
  return (
    <div className="employee-directory contract-directory">
      <div className="contract-summary">
        {["effective", "soon", "expired", "missing"].map((key) => (
          <button
            key={key}
            className={`contract-summary-card ${key}`}
            onClick={() => {
              setStatus(key);
              setFilters({ ...filters, status: key });
              setPage(1);
            }}
          >
            <span>
              <i />
              {states[key]}
            </span>
            <strong>
              {query.data ? query.data.summary[key] : "—"}{" "}
              {key === "missing" ? "nhân viên" : "hợp đồng"}
            </strong>
          </button>
        ))}
      </div>
      <div className="employee-directory-toolbar">
        <form
          className={`contract-directory-filters${more ? " expanded" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            setFilters({
              q: search.trim(),
              department_id: department,
              status,
              contract_type: type,
              signature_status: signature,
              kind,
            });
            setPage(1);
          }}
        >
          <select
            aria-label="Chi nhánh hợp đồng"
            value={me.branch.id}
            onChange={(e) => {
              setActiveBranch(e.target.value);
              window.location.assign("/contracts");
            }}
          >
            {(branches.data || [me.branch])
              .filter((b) => !("active" in b) || b.active)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </select>
          <select
            aria-label="Bộ phận hợp đồng"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">Tất cả bộ phận</option>
            {departments.data
              ?.filter((x) => x.active)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
          <select
            aria-label="Trạng thái hợp đồng"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(states).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <input
            aria-label="Tìm nhân viên có hợp đồng"
            placeholder="Tìm nhân viên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="employee-directory-more">
            <Button
              variant="secondary"
              aria-label="Bộ lọc hợp đồng nâng cao"
              aria-expanded={more}
              onClick={() => setMore(!more)}
            >
              <MoreHorizontal size={19} />
              <i>3</i>
            </Button>
          </div>
          <Button type="submit">Lọc</Button>
          <Button
            variant="secondary"
            className="employee-filter-reset"
            aria-label="Đặt lại bộ lọc hợp đồng"
            onClick={() => {
              setSearch("");
              setDepartment("");
              setStatus("");
              setType("");
              setSignature("");
              setKind("");
              setPage(1);
              setMore(false);
              setFilters({
                q: "",
                department_id: "",
                status: "",
                contract_type: "",
                signature_status: "",
                kind: "",
              });
            }}
          >
            <RefreshCw size={17} />
          </Button>
          {more && (
            <div className="contract-extra-filters">
              <select
                aria-label="Loại hợp đồng cần lọc"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="">Tất cả loại hợp đồng</option>
                {Object.entries(typeLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Trạng thái ký"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
              >
                <option value="">Tất cả trạng thái ký</option>
                <option value="unsigned">Chưa ký</option>
                <option value="signed">Đã ký (khai báo)</option>
              </select>
              <select
                aria-label="Loại hồ sơ hợp đồng"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="">Hợp đồng và phụ lục</option>
                <option value="main">Hợp đồng</option>
                <option value="addendum">Phụ lục hợp đồng</option>
              </select>
            </div>
          )}
        </form>
        <div
          className="employee-add-menu"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setMenu(false);
          }}
        >
          <Button
            aria-label="Thao tác hợp đồng"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <ChevronDown size={18} /> Thao tác
          </Button>
          {menu && (
            <div>
              <button
                onClick={() => {
                  setMenu(false);
                  setImporting(true);
                }}
              >
                <FileSpreadsheet size={16} /> Thêm từ Excel
              </button>
              <button
                onClick={async () => {
                  setMenu(false);
                  setError(null);
                  try {
                    await downloadEmployeeFile("/contract-records/export");
                  } catch (e) {
                    setError(e);
                  }
                }}
              >
                <FileSpreadsheet size={16} /> Xuất Excel
              </button>
            </div>
          )}
        </div>
      </div>
      {!!error && <ErrorBox error={error} />}
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải hợp đồng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div className="employee-directory-table contract-directory-table">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tên nhân viên</th>
                <th>Mã hợp đồng</th>
                <th>Loại hợp đồng</th>
                <th>Mẫu hợp đồng</th>
                <th>Trạng thái hợp đồng</th>
                <th>Ngày hiệu lực</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((row, index) => (
                <tr key={row.contract?.id || row.employee_id}>
                  <td>{(page - 1) * size + index + 1}</td>
                  <td>
                    <button
                      className="contract-employee-name"
                      onClick={() =>
                        row.contract ? setHistory(row) : setPerson(row)
                      }
                    >
                      <Avatar name={row.employee_name} />
                      <span>
                        {row.employee_name}
                        <small>{row.employee_code}</small>
                      </span>
                    </button>
                  </td>
                  <td>{row.contract?.code || "—"}</td>
                  <td>
                    {row.contract
                      ? typeLabels[
                          row.contract.details?.contract_type || "other"
                        ]
                      : "—"}
                    {row.contract?.kind === "addendum" && (
                      <small>Phụ lục</small>
                    )}
                  </td>
                  <td>{row.template_name || "—"}</td>
                  <td>
                    {row.contract ? states[row.state] : "—"}
                    {row.contract?.active_revision &&
                      row.contract.latest_revision !==
                        row.contract.active_revision && (
                        <small>Có phiên bản nháp mới</small>
                      )}
                  </td>
                  <td>
                    {row.contract
                      ? new Date(row.contract.start_at).toLocaleDateString(
                          "vi-VN",
                          { timeZone: "Asia/Ho_Chi_Minh" },
                        )
                      : "—"}
                  </td>
                  <td>
                    <div className="contract-row-actions">
                      {row.contract && (
                        <Button
                          variant="secondary"
                          aria-label={`Xem hợp đồng ${row.employee_name}`}
                          onClick={() => setHistory(row)}
                        >
                          <Eye size={16} />
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        aria-label={`Thêm hợp đồng cho ${row.employee_name}`}
                        onClick={() => setPerson(row)}
                      >
                        <FilePlus2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!query.data?.items.length && (
            <div className="employee-directory-empty">
              Chưa có dữ liệu phù hợp
            </div>
          )}
        </div>
      )}
      <div className="employee-directory-pagination">
        <select
          aria-label="Số hợp đồng mỗi trang"
          value={size}
          onChange={(e) => {
            setSize(Number(e.target.value));
            setPage(1);
          }}
        >
          {[20, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n} / trang
            </option>
          ))}
        </select>
        <span>Tổng {total}</span>
        <Button
          variant="secondary"
          disabled={page === 1 || query.isFetching}
          onClick={() => setPage(page - 1)}
        >
          Trước
        </Button>
        <span>
          {page}/{Math.max(1, Math.ceil(total / size))}
        </span>
        <Button
          variant="secondary"
          disabled={page * size >= total || query.isFetching}
          onClick={() => setPage(page + 1)}
        >
          Sau
        </Button>
      </div>
      {person && (
        <ContractForm
          key={person.employee_id}
          person={person}
          onClose={() => setPerson(null)}
          onSaved={refresh}
        />
      )}
      {importing && (
        <ContractImport onClose={() => setImporting(false)} onSaved={refresh} />
      )}
      <Modal
        open={!!history}
        onClose={() => {
          setHistory(null);
          void refresh();
        }}
        title={`Hợp đồng lao động cá nhân${history ? ` · ${history.employee_name}` : ""}`}
        wide
      >
        {history && (
          <div className="contract-person-history">
            <Button
              onClick={() => {
                setPerson(history);
                setHistory(null);
              }}
            >
              Thêm hợp đồng
            </Button>
            <ContractsPage employeeId={history.employee_id} />
          </div>
        )}
      </Modal>
    </div>
  );
}
