import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { ErrorBox, Loading, Modal } from "../components";

const indicators = {
  shortages: {
    title: "Ca thiếu người",
    period: "Lịch công bố · từ hiện tại đến hết 7 ngày lịch",
  },
  approvals: {
    title: "Yêu cầu chờ duyệt",
    period: "Các yêu cầu trong quy trình duyệt có phiên bản",
  },
  contracts: {
    title: "Hợp đồng sắp hết hạn",
    period: "Hợp đồng chính đã phát hành · trong 30 ngày lịch",
  },
};
type Indicator = keyof typeof indicators;
type Branch = {
  id: string;
  name: string;
  organization: string | null;
} & Record<Indicator, number>;

export function AdminAttention() {
  const [selected, setSelected] = useState<Indicator | null>(null);
  const query = useQuery({
    queryKey: ["admin-attention"],
    queryFn: () => api<{ branches: Branch[] }>("/admin/attention"),
    refetchInterval: 60_000,
  });
  const branches = query.data?.branches ?? [];
  const rows = selected
    ? branches
        .filter((branch) => branch[selected] > 0)
        .sort(
          (a, b) =>
            b[selected] - a[selected] || a.name.localeCompare(b.name, "vi"),
        )
    : [];
  return (
    <section aria-labelledby="admin-attention-title">
      <h2 id="admin-attention-title">Việc cần theo dõi</h2>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="ac-kpis">
          {(Object.keys(indicators) as Indicator[]).map((key) => (
            <button
              type="button"
              key={key}
              className="ac-kpi"
              onClick={() => setSelected(key)}
            >
              <span className="ac-kpi-label">{indicators[key].title}</span>
              <strong>
                {branches
                  .reduce((sum, branch) => sum + branch[key], 0)
                  .toLocaleString("vi-VN")}
              </strong>
              <span className="ac-kpi-note">{indicators[key].period}</span>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <Modal
          open
          title={indicators[selected].title}
          description={indicators[selected].period}
          onClose={() => setSelected(null)}
        >
          {rows.length ? (
            <div className="ac-table-scroll">
              <table className="ac-table">
                <thead>
                  <tr>
                    <th>Cơ sở</th>
                    <th>Doanh nghiệp</th>
                    <th>Số lượng</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((branch) => (
                    <tr key={branch.id}>
                      <th scope="row">{branch.name}</th>
                      <td>{branch.organization ?? "Chưa liên kết"}</td>
                      <td>{branch[selected].toLocaleString("vi-VN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Không có cơ sở đang hoạt động cần theo dõi ở mục này.</p>
          )}
        </Modal>
      )}
    </section>
  );
}
