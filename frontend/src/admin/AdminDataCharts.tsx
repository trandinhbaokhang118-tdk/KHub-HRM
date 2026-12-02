import type { AdminBranch, AdminOrganization } from "./AdminConsole";
import "./admin-data-charts.css";

export function AdminDataCharts({
  branches,
  organizations,
}: {
  branches: AdminBranch[];
  organizations: AdminOrganization[];
}) {
  const groups = [
    {
      label: "Chưa có cơ sở",
      value: organizations.filter((o) => o.branch_count === 0).length,
    },
    {
      label: "1 cơ sở",
      value: organizations.filter((o) => o.branch_count === 1).length,
    },
    {
      label: "2–5 cơ sở",
      value: organizations.filter(
        (o) => o.branch_count >= 2 && o.branch_count <= 5,
      ).length,
    },
    {
      label: "Trên 5 cơ sở",
      value: organizations.filter((o) => o.branch_count > 5).length,
    },
  ];
  const checks = [
    { label: "Tên cơ sở", value: branches.filter((b) => b.name.trim()).length },
    {
      label: "Địa chỉ",
      value: branches.filter((b) => b.address?.trim()).length,
    },
    {
      label: "Chủ sở hữu",
      value: branches.filter((b) => b.owner_name?.trim()).length,
    },
  ];
  const matrix = [
    {
      label: "Doanh nghiệp hoạt động · Chủ hoạt động",
      value: organizations.filter((o) => o.active && o.owner_active).length,
      tone: "good",
    },
    {
      label: "Doanh nghiệp hoạt động · Chủ đã khóa",
      value: organizations.filter((o) => o.active && !o.owner_active).length,
      tone: "warn",
    },
    {
      label: "Doanh nghiệp tạm khóa · Chủ hoạt động",
      value: organizations.filter((o) => !o.active && o.owner_active).length,
      tone: "warn",
    },
    {
      label: "Doanh nghiệp và chủ đều tạm khóa",
      value: organizations.filter((o) => !o.active && !o.owner_active).length,
      tone: "paused",
    },
  ];
  return (
    <div className="acd-grid" aria-label="Phân tích danh mục quản trị">
      <section className="ac-panel">
        <div className="ac-panel-title">
          <div>
            <h2>Nhóm quy mô doanh nghiệp</h2>
            <p>Có bao nhiêu doanh nghiệp ở mỗi mức quy mô?</p>
          </div>
        </div>
        <div
          className="acd-columns"
          role="img"
          aria-label={groups.map((g) => `${g.label}: ${g.value}`).join("; ")}
        >
          {groups.map((g) => (
            <div key={g.label}>
              <b>
                {g.value}{" "}
                <small>
                  (
                  {organizations.length
                    ? Math.round((g.value / organizations.length) * 100)
                    : 0}
                  %)
                </small>
              </b>
              <div>
                <i
                  style={{
                    height: `${(g.value / Math.max(1, ...groups.map((x) => x.value))) * 100}%`,
                  }}
                />
              </div>
              <span>{g.label}</span>
            </div>
          ))}
        </div>
        <p className="acd-caption">
          {organizations.length} doanh nghiệp trong danh sách đã tải.{" "}
          {organizations.length
            ? `Nhóm lớn nhất: ${groups.reduce((a, b) => (b.value > a.value ? b : a)).label}; phân bổ này phản ánh quy mô danh mục hiện tại, chưa chứng minh tăng trưởng theo thời gian.`
            : "Chưa có dữ liệu để kết luận về quy mô."}
        </p>
      </section>
      <section className="ac-panel">
        <div className="ac-panel-title">
          <div>
            <h2>Chất lượng từng trường dữ liệu</h2>
            <p>Định vị thông tin còn thiếu trong danh mục cơ sở.</p>
          </div>
        </div>
        <div className="acd-checks">
          {checks.map((c) => (
            <div key={c.label}>
              <div>
                <strong>{c.label}</strong>
                <span>
                  {c.value}/{branches.length} có dữ liệu ·{" "}
                  {branches.length
                    ? Math.round((c.value / branches.length) * 100)
                    : 0}
                  %
                </span>
              </div>
              <div
                className="acd-track"
                role="img"
                aria-label={`${c.label}: ${branches.length - c.value} cơ sở còn thiếu`}
              >
                <i
                  style={{
                    width: `${(c.value / Math.max(1, branches.length)) * 100}%`,
                  }}
                />
              </div>
              <small>Còn thiếu: {branches.length - c.value}</small>
            </div>
          ))}
        </div>
        <p className="acd-caption">
          {branches.length
            ? `${checks.reduce((a, b) => (b.value < a.value ? b : a)).label} là trường có mức hoàn thiện thấp nhất; ưu tiên rà soát các bản ghi còn thiếu.`
            : "Chưa có cơ sở để đánh giá chất lượng dữ liệu."}
        </p>
      </section>
      <section className="ac-panel">
        <div className="ac-panel-title">
          <div>
            <h2>Đối chiếu doanh nghiệp & chủ sở hữu</h2>
            <p>Ưu tiên rà soát trạng thái truy cập chưa đồng nhất.</p>
          </div>
        </div>
        <div className="acd-matrix">
          {matrix.map((m) => (
            <div className={`acd-cell ${m.tone}`} key={m.label}>
              <strong>
                {m.value}{" "}
                <small>
                  (
                  {organizations.length
                    ? Math.round((m.value / organizations.length) * 100)
                    : 0}
                  %)
                </small>
              </strong>
              <span>{m.label}</span>
            </div>
          ))}
        </div>
        <p className="acd-caption">
          {matrix[1].value + matrix[2].value} doanh nghiệp có trạng thái khác
          chủ sở hữu; ưu tiên đối chiếu quyền truy cập. Đây là thông tin rà
          soát, không tự kết luận có lỗi.
        </p>
      </section>
    </div>
  );
}
