import {
  ArrowLeft,
  ArrowUpRight,
  RefreshCw,
  Search,
  Store,
} from "lucide-react";
import { StaffBreakdown } from "./StaffBreakdown";
import "./branch-reports.css";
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
function MetricBars({
  title,
  values,
}: {
  title: string;
  values: { label: string; count: number }[];
}) {
  const max = Math.max(1, ...values.map((value) => value.count));
  return (
    <ul className="br-bars" aria-label={title}>
      {values.map(({ label, count }) => (
        <li className="br-row" key={label}>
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

  const [search, setSearch] = useState("");
  if (!selected) {
    const normalize = (value: string) =>
      value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replaceAll("đ", "d");
    const term = normalize(search.trim());
    const matches = branches.filter((branch) =>
      normalize(
        [branch.name, branch.owner_name, branch.address].join(" "),
      ).includes(term),
    );
    return (
      <section className="br-directory">
        <header className="br-heading">
          <h2>
            Chọn cơ sở <span>{matches.length.toLocaleString("vi-VN")}</span>
          </h2>
          <label>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm cơ sở, chủ cơ sở hoặc địa chỉ"
              placeholder="Tìm cơ sở, chủ cơ sở hoặc địa chỉ"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </header>
        <div className="br-grid">
          {matches.map((branch) => (
            <button
              className="br-card"
              key={branch.id}
              onClick={() => setBranchId(branch.id)}
            >
              <span className="br-store">
                <Store size={20} />
              </span>
              <span className="br-info">
                <strong>{branch.name}</strong>
                {branch.owner_name && <span>{branch.owner_name}</span>}
                {!branch.active && <em>Tạm khóa</em>}
              </span>
              <ArrowUpRight size={18} aria-hidden="true" />
              {branch.address && (
                <span className="br-address">{branch.address}</span>
              )}
            </button>
          ))}
        </div>
        {!matches.length && (
          <p className="ac-empty" role="status">
            {branches.length
              ? "Không tìm thấy cơ sở phù hợp."
              : "Chưa có cơ sở."}
          </p>
        )}
      </section>
    );
  }
  return (
    <section className="br-report">
      <header className="br-controls">
        <button onClick={() => setBranchId("")}>
          <ArrowLeft size={16} />
          Danh sách
        </button>
        <label>
          <Store size={17} aria-hidden="true" />
          <select
            aria-label="Cơ sở"
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
          >
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
                {branch.owner_name ? " · " + branch.owner_name : ""}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          aria-label="Làm mới báo cáo"
          title="Làm mới báo cáo"
        >
          <RefreshCw size={16} />
          <span>{query.isFetching ? "Đang tải…" : "Làm mới"}</span>
        </button>
      </header>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : metric === "staff" ? (
        <StaffBreakdown key={branchId} data={query.data} />
      ) : (
        <article className="br-summary">
          <h2>{title}</h2>
          <p>{description}</p>
          <MetricBars title={title} values={values} />
        </article>
      )}
    </section>
  );
}
