import { PageNavigation } from "../PageNavigation";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ShoppingCart,
  UserCog,
  Wifi,
} from "lucide-react";
import { Button, Empty } from "../components";
import type { BranchOption } from "./Branches";
import "./branches-table.css";

export function BranchTable({
  branches,
  role,
  onCreate,
  onEdit,
  onSetup,
  onManage,
  onStatus,
  onEnter,
}: {
  branches: BranchOption[];
  role: "owner" | "admin";
  onCreate: () => void;
  onEdit: (b: BranchOption) => void;
  onSetup: (b: BranchOption) => void;
  onManage: (b: BranchOption) => void;
  onStatus: (b: BranchOption) => void;
  onEnter: (b: BranchOption) => void;
}) {
  const [draft, setDraft] = useState({
    search: "",
    status: "all",
    wifi: "all",
  });
  const [filters, setFilters] = useState(draft);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const normalized = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLocaleLowerCase("vi");
  const visible = branches.filter(
    (b) =>
      (filters.status === "all" ||
        b.active === (filters.status === "active")) &&
      (filters.wifi === "all" ||
        b.wifi_configured === (filters.wifi === "configured")) &&
      normalized(b.name).includes(normalized(filters.search.trim())),
  );
  const pages = Math.max(1, Math.ceil(visible.length / size));
  const current = Math.min(page, pages);
  function reset() {
    const empty = { search: "", status: "all", wifi: "all" };
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  }
  return (
    <div className="branches-table-page">
      <div className="branches-table-toolbar">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFilters(draft);
            setPage(1);
          }}
          className="branches-table-filters"
        >
          <select
            aria-label="Trạng thái chi nhánh"
            value={draft.status}
            onChange={(e) => setDraft({ ...draft, status: e.target.value })}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Tạm khóa</option>
          </select>
          {role === "owner" && (
            <select
              aria-label="WiFi chấm công"
              value={draft.wifi}
              onChange={(e) => setDraft({ ...draft, wifi: e.target.value })}
            >
              <option value="all">Tất cả WiFi</option>
              <option value="configured">Đã cấu hình WiFi</option>
              <option value="unconfigured">Chưa cấu hình WiFi</option>
            </select>
          )}
          <input
            aria-label="Tên chi nhánh"
            placeholder="Nhập tên chi nhánh"
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
          />
          <Button type="submit">Lọc</Button>
          <Button
            variant="secondary"
            aria-label="Đặt lại bộ lọc"
            title="Đặt lại bộ lọc"
            onClick={reset}
          >
            <RefreshCw size={17} />
          </Button>
        </form>
        {role === "owner" && (
          <div className="row-actions">
            <Button onClick={onCreate}>
              <Plus size={17} /> Thêm chi nhánh
            </Button>
          </div>
        )}
      </div>
      <div
        className="branches-table-scroll"
        tabIndex={0}
        aria-label="Danh sách chi nhánh"
      >
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>ID</th>
              <th>Tên chi nhánh</th>
              <th>Địa chỉ</th>
              {role === "owner" && (
                <>
                  <th>WiFi chấm công</th>
                  <th>Bản quyền</th>
                </>
              )}
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {visible
              .slice((current - 1) * size, current * size)
              .map((b, index) => (
                <tr key={b.id}>
                  <td>{(current - 1) * size + index + 1}</td>
                  <td>
                    <span className="branch-id" title={b.id}>
                      {b.id}
                    </span>
                  </td>
                  <td>
                    <strong>{b.name}</strong>
                    {b.employee_count !== null && (
                      <small>{b.employee_count} nhân viên</small>
                    )}
                  </td>
                  <td>{b.address || "Chưa bổ sung địa chỉ"}</td>
                  {role === "owner" && (
                    <>
                      <td>
                        {b.wifi_configured == null
                          ? "Chưa tải trạng thái"
                          : b.wifi_configured
                            ? "Đã cấu hình"
                            : "Chưa cấu hình"}
                      </td>
                      <td>
                        <span className="branch-license">Chưa đăng ký gói</span>
                      </td>
                    </>
                  )}
                  <td>
                    <span
                      className={`branch-state ${b.active ? "active" : ""}`}
                    >
                      {b.active ? "Hoạt động" : "Tạm khóa"}
                    </span>
                  </td>
                  <td>
                    <div className="branch-table-actions">
                      {role === "owner" ? (
                        <>
                          <Button
                            variant="secondary"
                            title="Chỉnh sửa chi nhánh"
                            aria-label={`Chỉnh sửa ${b.name}`}
                            onClick={() => onEdit(b)}
                          >
                            <Pencil size={16} />
                          </Button>
                          <Button
                            variant="secondary"
                            title="Giao quyền quản lý"
                            aria-label={`Giao quyền ${b.name}`}
                            onClick={() => onManage(b)}
                          >
                            <UserCog size={16} />
                          </Button>
                          <Button
                            variant="secondary"
                            title="Thiết lập WiFi và QR chấm công"
                            aria-label={`Thiết lập chấm công ${b.name}`}
                            disabled={!b.active}
                            onClick={() => onSetup(b)}
                          >
                            <Wifi size={16} />
                          </Button>
                          <Link
                            className="button secondary"
                            to={`/branches/${encodeURIComponent(b.id)}/subscription`}
                          >
                            <ShoppingCart size={16} /> Gia hạn
                          </Link>
                          <Button
                            variant="secondary"
                            title="Vào chi nhánh"
                            aria-label={`Vào ${b.name}`}
                            disabled={!b.active}
                            onClick={() => onEnter(b)}
                          >
                            <ArrowUpRight size={16} />
                          </Button>
                        </>
                      ) : (
                        <Button variant="secondary" onClick={() => onStatus(b)}>
                          <Settings size={16} />
                          {b.active ? "Khóa chi nhánh" : "Mở lại chi nhánh"}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!visible.length && (
          <Empty
            title="Không tìm thấy chi nhánh"
            description="Thử tên khác hoặc đặt lại bộ lọc."
            action={
              <Button variant="secondary" onClick={reset}>
                Đặt lại bộ lọc
              </Button>
            }
          />
        )}
      </div>
      <footer className="branch-table-pagination list-pagination">
        <label>
          <span className="sr-only">Số dòng mỗi trang</span>
          <select
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n} / trang
              </option>
            ))}
          </select>
        </label>
        <span role="status">Tổng {visible.length}</span>
        <PageNavigation page={current} pages={pages} onChange={setPage} />
      </footer>
    </div>
  );
}
