import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { ErrorBox, Loading } from "../components";
import type { AdminBranch } from "./AdminConsole";

const metrics = {
  staff: {
    title: "Đội ngũ nhân sự",
    description: "Số hồ sơ theo trạng thái hoạt động hiện tại.",
    labels: { active: "Đang hoạt động", inactive: "Đã ngừng hoạt động" },
  },
  recruitment: {
    title: "Tin tuyển dụng",
    description: "Số tin theo trạng thái hiện tại.",
    labels: { draft: "Bản nháp", open: "Đang tuyển", closed: "Đã đóng" },
  },
  schedule: {
    title: "Kỳ đăng ký lịch",
    description:
      "Số kỳ theo cờ mở đăng ký. Hạn đăng ký được kiểm tra riêng trong luồng xếp lịch.",
    labels: { open: "Bật đăng ký", closed: "Tắt đăng ký" },
  },
  tasks: {
    title: "Tiến độ công việc",
    description: "Số công việc theo trạng thái hiện tại.",
    labels: {
      assigned: "Đã giao",
      submitted: "Chờ kiểm tra",
      completed: "Hoàn thành",
      cancelled: "Đã hủy",
    },
  },
};

type Metric = keyof typeof metrics;
type BranchOperations = Record<
  Metric | "employment" | "departments",
  Record<string, number>
>;
const employmentLabels = {
  permanent: "Chính thức",
  probation: "Thử việc",
  part_time: "Bán thời gian",
  unspecified: "Chưa xác định",
};
function MetricBars({
  title,
  values,
}: {
  title: string;
  values: { label: string; count: number }[];
}) {
  const max = Math.max(1, ...values.map((value) => value.count));
  return (
    <ul className="ac-bars" aria-label={title}>
      {values.map(({ label, count }) => (
        <li className="ac-bar-row" key={label}>
          <span title={label}>{label}</span>
          <div aria-hidden="true">
            <i
              style={{
                width: `${(count / max) * 100}%`,
                background: "#245080",
                minWidth: 0,
              }}
            />
          </div>
          <b>{count.toLocaleString("vi-VN")}</b>
        </li>
      ))}
    </ul>
  );
}
export function AdminBranchMetrics({
  branches,
  metric,
}: {
  branches: AdminBranch[];
  metric: Metric;
}) {
  const [branchId, setBranchId] = useState("");
  const selected = branches.find((branch) => branch.id === branchId);
  const query = useQuery({
    queryKey: ["admin-branch-operations", branchId],
    queryFn: () =>
      api<BranchOperations>(
        `/admin/branch-operations/${encodeURIComponent(branchId)}`,
      ),
    enabled: !!selected,
  });
  const { title, description, labels } = metrics[metric];
  const values = Object.entries(labels).map(([key, label]) => ({
    label,
    count: query.data?.[metric][key] ?? 0,
  }));

  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <div className="ac-toolbar">
        <label>
          Cơ sở{" "}
          <select
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
          >
            <option value="">Chọn cơ sở</option>
            {branches.map((branch) => (
              <option value={branch.id} key={branch.id}>
                {branch.name}
                {branch.owner_name ? ` · ${branch.owner_name}` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!selected ? (
        <p className="ac-empty">
          {branches.length
            ? "Chọn cơ sở để xem báo cáo."
            : "Danh mục cơ sở chưa sẵn sàng."}
        </p>
      ) : query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <MetricBars title={title} values={values} />
          {metric === "staff" && (
            <>
              <div className="ac-panel-title">
                <h2>Loại hình làm việc</h2>
              </div>
              <MetricBars
                title="Loại hình làm việc của nhân sự đang hoạt động"
                values={Object.entries(employmentLabels).map(
                  ([key, label]) => ({
                    label,
                    count: query.data?.employment?.[key] ?? 0,
                  }),
                )}
              />
              <div className="ac-panel-title">
                <h2>Nhân sự đang hoạt động theo bộ phận</h2>
              </div>
              {Object.keys(query.data?.departments ?? {}).length > 0 ? (
                <MetricBars
                  title="Nhân sự theo bộ phận"
                  values={Object.entries(query.data?.departments ?? {})
                    .map(([label, count]) => ({ label, count }))
                    .sort(
                      (a, b) =>
                        b.count - a.count ||
                        a.label.localeCompare(b.label, "vi"),
                    )}
                />
              ) : (
                <p className="ac-empty">
                  Cơ sở chưa có nhân sự đang hoạt động.
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
