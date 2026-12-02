import { PageNavigation } from "../PageNavigation";
import "../list-pagination.css";
import "./admin-pagination.css";
export function AdminPagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  label = "bản ghi",
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  label?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  return (
    <footer className="approval-pagination list-pagination admin-shared-pagination">
      <div className="page-size-summary">
        <select
          aria-label={`Số ${label} mỗi trang`}
          value={pageSize}
          disabled={!onPageSize}
          onChange={(e) => {
            onPageSize?.(Number(e.target.value));
            onPage(1);
          }}
        >
          {[...new Set([10, 20, 30, 50, 100, pageSize])]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n} / trang
              </option>
            ))}
        </select>
        <span role="status">Tổng {total}</span>
      </div>
      <PageNavigation
        page={Math.min(pages, Math.max(1, page))}
        pages={pages}
        onChange={onPage}
      />
    </footer>
  );
}
