import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  Pencil,
  Copy,
  Archive,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { api } from "../api";
import type { ContractTemplate, ContractTemplateVersion } from "../types";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { referenceTemplates } from "./contract-reference-library";
import "./contract-templates.css";
const kinds = { main: "Hợp đồng lao động", addendum: "Phụ lục hợp đồng" };
export function ContractTemplatesPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["contract-templates"],
    queryFn: () => api<ContractTemplate[]>("/contract-templates"),
  });
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("active");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [library, setLibrary] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "", kind: "main" });
  const [preview, setPreview] = useState<{
    title: string;
    body: string;
  } | null>(null);
  const [archiving, setArchiving] = useState<ContractTemplate | null>(null);
  const templates = (query.data || []).filter(
    (item) =>
      item.title
        .toLocaleLowerCase("vi")
        .includes(search.trim().toLocaleLowerCase("vi")) &&
      (!kindFilter || item.kind === kindFilter) &&
      (activeFilter === "all" || item.active === (activeFilter === "active")),
  );
  const [editing, setEditing] = useState<ContractTemplate | null | undefined>();
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const history = useQuery({
    queryKey: ["template-versions", historyId],
    queryFn: () =>
      api<ContractTemplateVersion[]>(
        `/contract-templates/${historyId}/versions`,
      ),
    enabled: !!historyId,
  });
  return (
    <section
      className="contract-templates-page"
      aria-label="Mẫu hợp đồng, phụ lục"
    >
      <div className="ct-toolbar">
        <div className="ct-filters">
          <select
            aria-label="Loại mẫu cần lọc"
            value={kindFilter}
            onChange={(e) => {
              setKindFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả mẫu</option>
            <option value="main">Hợp đồng lao động</option>
            <option value="addendum">Phụ lục hợp đồng</option>
          </select>
          <select
            aria-label="Trạng thái mẫu"
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Ngừng sử dụng</option>
          </select>
          <input
            aria-label="Tìm mẫu hợp đồng"
            placeholder="Tìm tên mẫu…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Button
            variant="secondary"
            aria-label="Đặt lại và tải lại"
            title="Đặt lại và tải lại"
            disabled={query.isFetching}
            onClick={() => {
              setSearch("");
              setKindFilter("");
              setActiveFilter("active");
              setPage(1);
              void query.refetch();
            }}
          >
            <RotateCcw size={18} />
          </Button>
        </div>
        <div className="ct-create">
          <Button variant="secondary" onClick={() => setLibrary(true)}>
            <BookOpen size={17} />
            Thư viện tham khảo
          </Button>
          <Button
            onClick={() => {
              setDraft({ title: "", body: "", kind: "main" });
              setEditing(null);
            }}
          >
            Thêm mới
          </Button>
        </div>
      </div>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải mẫu hợp đồng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="record-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Danh sách mẫu hợp đồng"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Tên mẫu</th>
                <th>Loại mẫu</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!templates.length && (
                <tr>
                  <td colSpan={5} className="sidebar-list-empty">
                    Chưa có mẫu hợp đồng
                  </td>
                </tr>
              )}
              {templates
                .slice(
                  (Math.min(
                    page,
                    Math.max(1, Math.ceil(templates.length / pageSize)),
                  ) -
                    1) *
                    pageSize,
                  Math.min(
                    page,
                    Math.max(1, Math.ceil(templates.length / pageSize)),
                  ) * pageSize,
                )
                .map((item, index) => (
                  <tr key={item.id}>
                    <td>
                      {(Math.min(
                        page,
                        Math.max(1, Math.ceil(templates.length / pageSize)),
                      ) -
                        1) *
                        pageSize +
                        index +
                        1}
                    </td>
                    <td>
                      <span>{item.title}</span>
                    </td>
                    <td>{kinds[item.kind]}</td>
                    <td>
                      <span
                        className={item.active ? "ct-active" : "ct-inactive"}
                      >
                        {item.active ? "Đang hoạt động" : "Ngừng sử dụng"}
                      </span>
                    </td>
                    <td>
                      <div className="ct-actions">
                        <Button
                          variant="secondary"
                          title="Xem mẫu"
                          aria-label={`Xem ${item.title}`}
                          onClick={() => setPreview(item)}
                        >
                          <Eye size={16} />
                        </Button>
                        <Button
                          variant="secondary"
                          title="Sửa mẫu"
                          aria-label={`Sửa ${item.title}`}
                          onClick={() => setEditing(item)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button
                          variant="secondary"
                          title="Sao chép mẫu"
                          aria-label={`Sao chép ${item.title}`}
                          onClick={() => {
                            setDraft({
                              title: `${item.title.slice(0, 100)} (bản sao)`,
                              body: item.body,
                              kind: item.kind,
                            });
                            setEditing(null);
                          }}
                        >
                          <Copy size={16} />
                        </Button>
                        <Button
                          variant="secondary"
                          className="ct-archive"
                          title={
                            item.active ? "Ngừng sử dụng" : "Khôi phục mẫu"
                          }
                          aria-label={`${item.active ? "Ngừng sử dụng" : "Khôi phục"} ${item.title}`}
                          onClick={() => setArchiving(item)}
                        >
                          <Archive size={16} />
                        </Button>
                        <Button
                          variant="secondary"
                          title="Lịch sử phiên bản"
                          aria-label={`Lịch sử ${item.title}`}
                          onClick={() => setHistoryId(item.id)}
                        >
                          v{item.version}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className="ct-pagination">
        <span>Tổng {templates.length} mẫu</span>
        <select
          aria-label="Số mẫu mỗi trang"
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(1);
          }}
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n} / trang
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          <ChevronLeft size={16} />
        </Button>
        <span>
          {Math.min(page, Math.max(1, Math.ceil(templates.length / pageSize)))}{" "}
          / {Math.max(1, Math.ceil(templates.length / pageSize))}
        </span>
        <Button
          variant="secondary"
          aria-label="Trang sau"
          disabled={page >= Math.ceil(templates.length / pageSize)}
          onClick={() => setPage((p) => p + 1)}
        >
          <ChevronRight size={16} />
        </Button>
      </footer>
      <Modal
        open={library}
        onClose={() => setLibrary(false)}
        title="Thư viện hợp đồng và chính sách"
        wide
      >
        <p>
          Mẫu tham khảo để biên soạn. Chủ cơ sở cần hoàn thiện và duyệt nội dung
          trước khi sử dụng. Chính sách bên ngoài không tự trở thành chính sách
          của cơ sở.
        </p>
        <div className="ct-library">
          {referenceTemplates.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              <a href={item.url} target="_blank" rel="noreferrer">
                {item.source} ↗
              </a>
              <div>
                <Button variant="secondary" onClick={() => setPreview(item)}>
                  Xem nội dung
                </Button>
                <Button
                  onClick={() => {
                    setDraft(item);
                    setLibrary(false);
                    setEditing(null);
                  }}
                >
                  Dùng mẫu này
                </Button>
              </div>
            </article>
          ))}
        </div>
      </Modal>
      <Modal
        open={!!preview}
        onClose={() => setPreview(null)}
        title={preview?.title || "Xem mẫu"}
        wide
      >
        <p className="contract-content">{preview?.body}</p>
      </Modal>
      <Modal
        open={!!archiving}
        onClose={() => {
          if (!busy) setArchiving(null);
        }}
        title={archiving?.active ? "Ngừng sử dụng mẫu" : "Khôi phục mẫu"}
      >
        <p>{archiving?.title}. Nội dung và lịch sử phiên bản được giữ lại.</p>
        <Form
          label="Xác nhận"
          onSubmit={async () => {
            if (!archiving) return;
            setBusy(true);
            try {
              await api(`/contract-templates/${archiving.id}`, "PUT", {
                title: archiving.title,
                body: archiving.body,
                version: archiving.version,
                active: !archiving.active,
              });
              setArchiving(null);
              await client.invalidateQueries({
                queryKey: ["contract-templates"],
              });
              await client.invalidateQueries({
                queryKey: ["template-versions"],
              });
            } finally {
              setBusy(false);
            }
          }}
        >
          <span>Thao tác tạo một phiên bản mới.</span>
        </Form>
      </Modal>
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Sửa mẫu hợp đồng" : "Thêm mẫu hợp đồng"}
        wide
      >
        {editing !== undefined && (
          <Form
            key={editing?.id || "new"}
            label="Lưu phiên bản mẫu"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/contract-templates${editing ? `/${editing.id}` : ""}`,
                  editing ? "PUT" : "POST",
                  {
                    title: data.get("title"),
                    body: data.get("body"),
                    ...(editing
                      ? {
                          version: editing.version,
                          active: data.get("active") === "on",
                        }
                      : { kind: data.get("kind") }),
                  },
                );
                setEditing(undefined);
                await client.invalidateQueries({
                  predicate: (entry) =>
                    ["contract-templates", "template-versions"].includes(
                      String(entry.queryKey[0]),
                    ),
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            {!editing && (
              <Field label="Loại mẫu">
                <select name="kind" defaultValue={draft.kind}>
                  <option value="main">Hợp đồng chính</option>
                  <option value="addendum">Phụ lục</option>
                </select>
              </Field>
            )}
            <Field label="Tên mẫu">
              <input
                name="title"
                required
                minLength={2}
                maxLength={120}
                defaultValue={editing?.title || draft.title}
              />
            </Field>
            <Field label="Nội dung mẫu">
              <textarea
                name="body"
                required
                maxLength={100000}
                rows={12}
                defaultValue={editing?.body || draft.body}
              />
            </Field>
            {editing && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editing.active}
                />{" "}
                Đang dùng
              </label>
            )}
          </Form>
        )}
      </Modal>
      <Modal
        open={!!historyId}
        onClose={() => setHistoryId(null)}
        title="Lịch sử mẫu hợp đồng"
        wide
      >
        {history.isLoading ? (
          <Loading variant="list" label="Đang tải lịch sử mẫu…" />
        ) : history.error ? (
          <ErrorBox error={history.error} retry={() => history.refetch()} />
        ) : (
          history.data?.map((version) => (
            <details key={version.id}>
              <summary>
                Phiên bản {version.revision} · {version.title}
              </summary>
              <p className="contract-content">{version.body}</p>
            </details>
          ))
        )}
      </Modal>
    </section>
  );
}
