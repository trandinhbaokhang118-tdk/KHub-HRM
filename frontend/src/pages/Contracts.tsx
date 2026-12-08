import { CalendarField } from "../CalendarField";
import "./staff-record-tables.css";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import type {
  ContractDetail,
  ContractTemplate,
  ContractVersion,
  Employee,
  EmploymentContract,
} from "../types";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { useWorkspace } from "../workspace";
import { PrivateFiles } from "../PrivateFiles";
import { ContractDocuments } from "../ContractDocuments";
import { clock, date, localInput, toISO } from "../time";

const kinds = { main: "Hợp đồng chính", addendum: "Phụ lục" };
const contractDate = (value: string) =>
  date(value, { day: "2-digit", month: "2-digit", year: "numeric" });
type List<T> = { items: T[]; total: number };

export { ContractTemplatesPage } from "./ContractTemplates";

function EmployeePicker({
  value,
  onChange,
}: {
  value: { id: string; name: string } | null;
  onChange: (value: { id: string; name: string } | null) => void;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["contract-employees", q, page],
    queryFn: () =>
      api<List<Employee>>(
        `/employees?active=true&q=${encodeURIComponent(q)}&page=${page}&page_size=30`,
      ),
  });
  return (
    <>
      <Field label="Tìm nhân viên nhận hợp đồng">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </Field>
      {query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <Field label="Nhân viên nhận hợp đồng">
          <select
            required
            value={value?.id || ""}
            disabled={query.isLoading}
            onChange={(e) => {
              const employee = query.data?.items.find(
                (item) => item.id === e.target.value,
              );
              onChange(
                employee ? { id: employee.id, name: employee.name } : null,
              );
            }}
          >
            <option value="">Chọn nhân viên</option>
            {value && !query.data?.items.some((e) => e.id === value.id) && (
              <option value={value.id}>{value.name}</option>
            )}
            {query.data?.items.map((e) => (
              <option value={e.id} key={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      {query.data && query.data.total > 30 && (
        <div className="branch-card-actions list-pagination">
          <Button
            variant="secondary"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Nhân viên trước
          </Button>
          <span>Trang {page}</span>
          <Button
            variant="secondary"
            disabled={page * 30 >= query.data.total || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            Nhân viên sau
          </Button>
        </div>
      )}
    </>
  );
}

type Editor = { contract?: EmploymentContract; parent?: EmploymentContract };
function ContractEditor({
  editor,
  content,
  onSaved,
  onBusy,
}: {
  editor: Editor;
  content?: ContractVersion;
  onSaved: () => Promise<void>;
  onBusy: (value: boolean) => void;
}) {
  const templates = useQuery({
    queryKey: ["contract-templates"],
    queryFn: () => api<ContractTemplate[]>("/contract-templates"),
  });
  const [employee, setEmployee] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [body, setBody] = useState(content?.body || "");
  const [title, setTitle] = useState(content?.title || "");
  const [template, setTemplate] = useState(content?.template_revision_id || "");
  const kind = editor.contract?.kind || (editor.parent ? "addendum" : "main");
  const chosen = templates.data?.find((item) => item.revision_id === template);
  return (
    <Form
      label="Lưu bản nháp hợp đồng"
      disabled={
        (!editor.contract && !editor.parent && !employee) ||
        !templates.data ||
        !!templates.error
      }
      onSubmit={async (data) => {
        onBusy(true);
        try {
          await api(
            editor.contract
              ? `/contracts/${editor.contract.id}/revisions`
              : "/contracts",
            "POST",
            {
              title,
              body,
              template_revision_id: template || null,
              start_at: toISO(String(data.get("start"))),
              end_at: data.get("end") ? toISO(String(data.get("end"))) : null,
              ...(editor.contract
                ? {
                    version: editor.contract.version,
                    reason: data.get("reason"),
                  }
                : {
                    employee_id: editor.parent?.employee_id || employee!.id,
                    kind,
                    parent_id: editor.parent?.id || null,
                  }),
            },
          );
          await onSaved();
        } finally {
          onBusy(false);
        }
      }}
    >
      {editor.contract ? (
        <p>
          {editor.contract.employee_name} · {kinds[kind]} · Chỉnh sửa tạo phiên
          bản mới.
        </p>
      ) : editor.parent ? (
        <p>
          Phụ lục cho {editor.parent.employee_name} · {editor.parent.title}
        </p>
      ) : (
        <EmployeePicker value={employee} onChange={setEmployee} />
      )}
      <Field label="Mẫu tham khảo">
        <select
          value={template}
          disabled={!templates.data || !!templates.error}
          onChange={(e) => setTemplate(e.target.value)}
        >
          <option value="">Không dùng mẫu</option>
          {template &&
            !templates.data?.some((item) => item.revision_id === template) && (
              <option value={template}>Phiên bản mẫu đã lưu</option>
            )}
          {templates.data
            ?.filter(
              (item) =>
                item.kind === kind &&
                (item.active || item.revision_id === template),
            )
            .map((item) => (
              <option value={item.revision_id} key={item.id}>
                {item.title} · v{item.version}
              </option>
            ))}
        </select>
      </Field>
      {!!templates.error && (
        <ErrorBox error={templates.error} retry={() => templates.refetch()} />
      )}
      <Button
        variant="secondary"
        disabled={!chosen}
        onClick={() => {
          if (chosen) {
            setBody(chosen.body);
            if (!title) setTitle(chosen.title);
          }
        }}
      >
        Áp dụng nội dung mẫu
      </Button>
      <p className="muted">
        Áp dụng mẫu thay nội dung đang nhập. Kiểm tra lại nội dung trước khi lưu
        và phát hành.
      </p>
      <Field label="Tiêu đề hợp đồng">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={2}
          maxLength={120}
        />
      </Field>
      <div className="form-grid">
        <Field label="Hiệu lực từ (giờ Việt Nam)">
          <CalendarField
            type="datetime-local"
            name="start"
            required
            defaultValue={content ? localInput(content.start_at) : ""}
          />
        </Field>
        <Field label="Hiệu lực đến (không bao gồm, tùy chọn)">
          <CalendarField
            type="datetime-local"
            name="end"
            defaultValue={content?.end_at ? localInput(content.end_at) : ""}
          />
        </Field>
      </div>
      <Field label="Nội dung hợp đồng">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          maxLength={100000}
          rows={12}
        />
      </Field>
      {editor.contract && (
        <Field label="Lý do tạo phiên bản">
          <textarea name="reason" required minLength={3} maxLength={500} />
        </Field>
      )}
    </Form>
  );
}

export function ContractsPage({ employeeId }: { employeeId?: string } = {}) {
  const { me } = useWorkspace();
  const isOwner = me.role === "owner";
  const client = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{
    contract: EmploymentContract;
    action: "publish" | "end";
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloadError, setDownloadError] = useState<unknown>(null);
  const [downloadPending, setDownloadPending] = useState(false);
  const query = useQuery({
    queryKey: ["contracts", q, page, employeeId],
    queryFn: () =>
      api<List<EmploymentContract>>(
        `/contracts?q=${encodeURIComponent(q)}&page=${page}${employeeId ? `&employee_id=${employeeId}` : ""}`,
      ),
  });
  const contracts = (query.data?.items || []).filter(
    (item) =>
      (!kindFilter || item.kind === kindFilter) &&
      (statusFilter === "all" ||
        (statusFilter === "ended"
          ? item.ended
          : statusFilter === "published"
            ? !item.ended && !!item.active_revision
            : !item.ended && !item.active_revision)),
  );
  const selectedId = editor?.contract?.id || detailId;
  const detail = useQuery({
    queryKey: ["contract-detail", selectedId],
    queryFn: () => api<ContractDetail>(`/contracts/${selectedId}`),
    enabled: !!selectedId,
  });
  const reload = () =>
    client.invalidateQueries({
      predicate: (entry) =>
        ["contracts", "contract-detail", "notifications"].includes(
          String(entry.queryKey[0]),
        ),
    });
  async function download(contractId: string, revision: number) {
    setDownloadPending(true);
    setDownloadError(null);
    try {
      const result = await api<{ filename: string; content: string }>(
        `/contracts/${contractId}/versions/${revision}/export`,
      );
      const url = URL.createObjectURL(
        new Blob(["\uFEFF", result.content], {
          type: "text/plain;charset=utf-8",
        }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDownloadError(error);
    } finally {
      setDownloadPending(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="HỒ SƠ RIÊNG"
        title={isOwner ? "Hợp đồng lao động" : "Hợp đồng của tôi"}
        description="Nội dung và lịch sử phiên bản được phân quyền riêng. Phát hành nội bộ chưa phải xác nhận hợp đồng đã ký; dữ liệu hợp đồng không tự thay đổi công hoặc lương."
        action={
          isOwner && !employeeId ? (
            <Button onClick={() => setEditor({})}>Thêm hợp đồng</Button>
          ) : undefined
        }
      />
      <section className="panel padded">
        <div className="table-toolbar employee-filters">
          {isOwner && (
            <Field label="Tìm nhân viên có hợp đồng">
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </Field>
          )}
          <Field label="Loại hợp đồng cần lọc">
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
            >
              <option value="">Tất cả loại</option>
              <option value="main">Hợp đồng chính</option>
              <option value="addendum">Phụ lục</option>
            </select>
          </Field>
          <Field label="Trạng thái hợp đồng">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="draft">Bản nháp</option>
              <option value="published">Đã phát hành</option>
              <option value="ended">Đã kết thúc</option>
            </select>
          </Field>
          <Button
            variant="secondary"
            onClick={() => {
              setQ("");
              setPage(1);
              setStatusFilter("all");
              setKindFilter("");
            }}
          >
            Đặt lại bộ lọc
          </Button>
          <Button
            variant="secondary"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            Tải lại hợp đồng
          </Button>
        </div>
      </section>
      <p className="muted">
        Tìm nhân viên trên toàn danh sách; bộ lọc loại và trạng thái áp dụng
        trang hiện tại.
      </p>
      {!!downloadError && <ErrorBox error={downloadError} />}
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải hợp đồng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !contracts.length ? (
        <Empty
          title="Chưa có hợp đồng"
          description={
            isOwner
              ? "Tạo bản nháp cho nhân viên, kiểm tra rồi phát hành nội bộ."
              : "Hợp đồng do chủ cơ sở phát hành cho bạn sẽ xuất hiện tại đây."
          }
        />
      ) : (
        <div
          className="record-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Danh sách hợp đồng lao động"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th>Hợp đồng</th>
                <th>Nhân viên</th>
                <th>Loại</th>
                <th>Hiệu lực</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    {isOwner &&
                      item.latest_revision !== item.active_revision &&
                      !item.ended && (
                        <p>
                          Có bản nháp v{item.latest_revision} chưa phát hành.
                        </p>
                      )}
                  </td>
                  <td>{item.employee_name}</td>
                  <td>{kinds[item.kind]}</td>
                  <td>
                    {contractDate(item.start_at)} {clock(item.start_at)} →{" "}
                    {item.end_at
                      ? `${contractDate(item.end_at)} ${clock(item.end_at)} (không bao gồm)`
                      : "Không thời hạn"}
                  </td>
                  <td>
                    <Badge
                      tone={
                        item.ended
                          ? ""
                          : item.active_revision
                            ? "green"
                            : "amber"
                      }
                    >
                      {item.ended
                        ? "Đã kết thúc"
                        : item.active_revision
                          ? `Đã phát hành v${item.active_revision}`
                          : "Bản nháp"}
                    </Badge>
                  </td>
                  <td>
                    {" "}
                    <div className="branch-card-actions">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setDownloadError(null);
                          setDetailId(item.id);
                        }}
                      >
                        Xem nội dung và phiên bản
                      </Button>
                      {isOwner && !item.ended && (
                        <>
                          <Button
                            variant="secondary"
                            onClick={() => setEditor({ contract: item })}
                          >
                            Tạo phiên bản mới
                          </Button>
                          {item.active_revision !== item.latest_revision && (
                            <Button
                              onClick={() =>
                                setDecision({
                                  contract: item,
                                  action: "publish",
                                })
                              }
                            >
                              Phát hành nội bộ
                            </Button>
                          )}
                          {item.kind === "main" && item.active_revision && (
                            <Button
                              variant="secondary"
                              onClick={() => setEditor({ parent: item })}
                            >
                              Thêm phụ lục
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            onClick={() =>
                              setDecision({ contract: item, action: "end" })
                            }
                          >
                            Kết thúc hợp đồng
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.data && (
        <div className="pagination list-pagination">
          <span>
            Trang {page} · {query.data.total} hợp đồng
          </span>
          <Button
            variant="secondary"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <Button
            variant="secondary"
            disabled={page * 30 >= query.data.total || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      <Modal
        open={!!editor}
        onClose={() => {
          if (!busy) setEditor(null);
        }}
        title={
          editor?.contract
            ? "Tạo phiên bản hợp đồng"
            : editor?.parent
              ? "Thêm phụ lục"
              : "Thêm hợp đồng"
        }
        wide
      >
        {editor &&
          (editor.contract && detail.isLoading ? (
            <Loading variant="profile" label="Đang tải nội dung hợp đồng…" />
          ) : editor.contract && detail.error ? (
            <ErrorBox error={detail.error} retry={() => detail.refetch()} />
          ) : (
            (!editor.contract || detail.data) && (
              <ContractEditor
                key={`${editor.contract?.id || editor.parent?.id || "new"}:${editor.contract?.latest_revision || 0}`}
                editor={editor}
                content={
                  editor.contract
                    ? detail.data?.revisions.find(
                        (v) => v.revision === editor.contract!.latest_revision,
                      )
                    : undefined
                }
                onBusy={setBusy}
                onSaved={async () => {
                  setEditor(null);
                  await reload();
                }}
              />
            )
          ))}
      </Modal>
      <Modal
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title={
          decision?.action === "publish"
            ? "Phát hành hợp đồng nội bộ"
            : "Kết thúc hợp đồng"
        }
      >
        {decision && (
          <Form
            key={`${decision.contract.id}:${decision.action}`}
            label="Xác nhận hợp đồng"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/contracts/${decision.contract.id}/${decision.action}`,
                  "POST",
                  {
                    version: decision.contract.version,
                    reason: data.get("reason"),
                  },
                );
                setDecision(null);
                await reload();
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {decision.contract.title} · {decision.contract.employee_name}
            </p>
            <Field label="Lý do xử lý hợp đồng">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
            <p className="muted">
              Nếu dữ liệu đã thay đổi, đóng hộp thoại và tải lại danh sách để
              kiểm tra trước khi xử lý tiếp.
            </p>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!detailId}
        onClose={() => setDetailId(null)}
        title="Nội dung và phiên bản hợp đồng"
        wide
      >
        {detail.isLoading ? (
          <Loading variant="list" label="Đang tải phiên bản…" />
        ) : detail.error ? (
          <ErrorBox error={detail.error} retry={() => detail.refetch()} />
        ) : (
          detail.data && (
            <>
              <h3>{detail.data.employee_name}</h3>
              {detail.data.revisions.map((version) => (
                <details
                  key={version.id}
                  open={
                    version.revision ===
                    (isOwner
                      ? detail.data!.latest_revision
                      : detail.data!.active_revision)
                  }
                >
                  <summary>
                    Phiên bản {version.revision} ·{" "}
                    {version.published ? "Đã phát hành" : "Bản nháp"} ·{" "}
                    {version.title}
                  </summary>
                  <p className="contract-content">{version.body}</p>
                  <ContractDocuments
                    cid={detail.data!.id}
                    revision={version.revision}
                    version={detail.data!.version}
                    owner={isOwner}
                    published={version.published}
                  />
                  <PrivateFiles
                    path={`/contracts/${detail.data!.id}/versions/${version.revision}/files`}
                    objectVersion={detail.data!.version}
                    canUpload={
                      isOwner &&
                      !version.published &&
                      version.revision === detail.data!.latest_revision
                    }
                    canDelete={isOwner && !version.published}
                  />
                  <Button
                    variant="secondary"
                    disabled={downloadPending}
                    onClick={() => download(detail.data!.id, version.revision)}
                  >
                    Tải nội dung TXT v{version.revision}
                  </Button>
                </details>
              ))}
              {!!downloadError && <ErrorBox error={downloadError} />}
              <h3>Lịch sử xử lý</h3>
              {detail.data.events.map((event, index) => (
                <p key={index}>
                  {date(event.created_at)} {clock(event.created_at)} ·{" "}
                  {event.action === "publish"
                    ? "Phát hành"
                    : event.action === "end"
                      ? "Kết thúc"
                      : "Tạo nháp"}{" "}
                  v{event.revision} · {event.reason}
                </p>
              ))}
            </>
          )
        )}
      </Modal>
    </>
  );
}
