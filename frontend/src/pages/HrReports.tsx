import { CalendarField } from "../CalendarField";
import "./reports-internal.css";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import type { HrReport, HrReportKind } from "../types";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Loading,
  PageHeading,
} from "../components";
import { currentMonth } from "../time";
import { useWorkspace } from "../workspace";

import { reportLinks } from "../report-links";

function csvCell(value: string | number) {
  const text = String(value);
  return (
    '"' +
    (/^\s*[-=+@]/.test(text) ? "'" + text : text).replace(/"/g, '""') +
    '"'
  );
}
export function HrReportsPage({ kind }: { kind: HrReportKind }) {
  const { me } = useWorkspace();
  const defaultMonth = currentMonth(me.branch.demo && kind === "salary");
  const [month, setMonth] = useState(defaultMonth);
  const [draftMonth, setDraftMonth] = useState(month);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["hr-reports", kind, month],
    queryFn: () => api<HrReport>(`/hr-reports/${kind}?month=${month}`),
    enabled: /^\d{4}-\d{2}$/.test(month),
  });
  const title = reportLinks.find((item) => item.kind === kind)!.label;
  const descriptions: Record<HrReportKind, string> = {
    personnel: "Danh sách và cơ cấu hồ sơ nhân viên trong cơ sở đang chọn.",
    hourly: "Mật độ nhân sự theo giờ từ nguồn lịch được ghi trong báo cáo.",
    attendance:
      "Đối chiếu thời gian công đã được ghi nhận; chỉ công được duyệt dùng tính lương.",
    devices:
      "Dấu vết thiết bị phục vụ đối chiếu; dữ liệu thiếu không đồng nghĩa không có bất thường.",
    punctuality:
      "Đối chiếu ca và thời điểm chấm công để xem đi muộn, về sớm khi đủ nguồn.",
    salary:
      "Cơ cấu các khoản lương theo nguồn kỳ lương trong tháng, dành cho chủ cơ sở.",
    fund: "Đối chiếu quỹ lương với nguồn tiền và kỳ lương hiện có.",
    raises:
      "Lịch sử đơn giá và nguồn tăng lương; không tự suy ra khoản tăng chưa được xác nhận.",
    tasks: "Tiến độ công việc và trạng thái xử lý trong tháng.",
    staffing:
      "So sánh nhu cầu và nguồn nhân sự theo dữ liệu định biên hiện có.",
  };
  const filtered =
    query.data?.items.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "")
          .toLocaleLowerCase("vi")
          .includes(appliedSearch.toLocaleLowerCase("vi")),
      ),
    ) || [];
  const visible = filtered.slice((page - 1) * 30, page * 30);
  function download() {
    if (!query.data || query.data.availability !== "available") return;
    const d = query.data;
    const rows = [
      ["Báo cáo", title],
      ["Tháng", d.month],
      ["Nguồn", d.source],
      ...d.notes.map((note) => ["Lưu ý", note]),
      d.columns.map((c) => c.label),
      ...filtered.map((item) => d.columns.map((c) => item[c.key] ?? "")),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8;" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `khub-${kind}-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeading
        eyebrow="BÁO CÁO"
        title={title}
        description={descriptions[kind]}
        action={
          <Button
            variant="secondary"
            disabled={
              !query.data ||
              query.data.availability !== "available" ||
              !!query.error
            }
            onClick={download}
          >
            Xuất CSV kết quả đã lọc
          </Button>
        }
      />
      <form
        className="panel padded report-filter-bar"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draftMonth) return;
          setMonth(draftMonth);
          setAppliedSearch(search.trim());
          setPage(1);
        }}
      >
        <Field label="Tháng báo cáo">
          <CalendarField
            type="month"
            required
            value={draftMonth}
            onChange={(e) => setDraftMonth(e.target.value)}
          />
        </Field>
        <Button disabled={!draftMonth} type="submit">
          Lọc
        </Button>
        <Field label="Tìm trong kết quả báo cáo">
          <input
            placeholder="Tên, bộ phận hoặc nội dung…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
          />
        </Field>
        <Button
          variant="secondary"
          onClick={() => {
            setMonth(defaultMonth);
            setDraftMonth(defaultMonth);
            setSearch("");
            setAppliedSearch("");
            setPage(1);
          }}
        >
          Đặt lại
        </Button>
        <Button
          variant="secondary"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          Tải lại báo cáo
        </Button>
      </form>
      {query.isLoading ? (
        <Loading variant="report" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <section className="panel padded">
              <h2>Nguồn dữ liệu</h2>
              <p>{query.data.source}</p>
              {query.data.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </section>
            {query.data.availability === "unavailable" ? (
              <Empty
                title="Chưa có nguồn dữ liệu để đối chiếu"
                description="Không xuất số liệu giả hoặc coi dữ liệu thiếu là không có bất thường."
              />
            ) : (
              <>
                {Object.keys(query.data.totals).length > 0 && (
                  <div className="report-stats">
                    {Object.entries(query.data.totals).map(([label, value]) => (
                      <div key={label}>
                        <small>{label}</small>
                        <strong>{value.toLocaleString("vi-VN")}</strong>
                      </div>
                    ))}
                  </div>
                )}
                <p className="report-filter-count">
                  {filtered.length} / {query.data.items.length} dòng phù hợp ·
                  CSV xuất toàn bộ kết quả đã lọc; các chỉ số tổng giữ phạm vi
                  tháng.
                </p>
                {
                  <section className="panel padded">
                    <div
                      className="table-scroll report-result-table"
                      role="region"
                      aria-label={title}
                      tabIndex={0}
                    >
                      <table>
                        <thead>
                          <tr>
                            {query.data.columns.map((c) => (
                              <th key={c.key}>{c.label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {!filtered.length && (
                            <tr>
                              <td
                                colSpan={Math.max(1, query.data.columns.length)}
                                className="sidebar-list-empty"
                              >
                                Chưa có dữ liệu trong phạm vi này
                              </td>
                            </tr>
                          )}
                          {visible.map((row, index) => (
                            <tr key={index}>
                              {query.data!.columns.map((c) => (
                                <td key={c.key}>
                                  {typeof row[c.key] === "number"
                                    ? row[c.key].toLocaleString("vi-VN")
                                    : row[c.key]}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                }
                {filtered.length > 30 && (
                  <div className="pagination list-pagination">
                    <Button
                      variant="secondary"
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                    >
                      Trang trước
                    </Button>
                    <span>
                      Trang {page} / {Math.ceil(filtered.length / 30)}
                    </span>
                    <Button
                      variant="secondary"
                      disabled={page * 30 >= filtered.length}
                      onClick={() => setPage(page + 1)}
                    >
                      Trang sau
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )
      )}
    </>
  );
}
