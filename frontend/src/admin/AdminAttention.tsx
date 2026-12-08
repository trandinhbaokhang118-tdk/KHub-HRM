import { FileClock } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { ErrorBox, Loading, Modal } from "../components";

const title = "Hợp đồng sắp hết hạn";

type Branch = {
  id: string;
  name: string;
  organization: string | null;
  contracts: number;
};

export function AdminAttention() {
  const [selected, setSelected] = useState(false);
  const query = useQuery({
    queryKey: ["admin-attention"],
    queryFn: () => api<{ branches: Branch[] }>("/admin/attention?contracts_only=true"),
    refetchInterval: 60_000,
  });
  const branches = query.data?.branches ?? [];
  const rows = branches
    .filter((branch) => branch.contracts > 0)
    .sort(
      (a, b) => b.contracts - a.contracts || a.name.localeCompare(b.name, "vi"),
    );

  if (query.isPending) return <Loading label="Đang tải số hợp đồng…" />;
  if (query.isError && !query.data)
    return <ErrorBox error={query.error} retry={() => void query.refetch()} />;

  return (
    <>
      <button
        type="button"
        className="ac-kpi"
        onClick={() => setSelected(true)}
      >
        <span className="ac-kpi-icon amber">
          <FileClock size={20} />
        </span>
        <span className="ac-kpi-label">{title}</span>
        <strong>
          {branches
            .reduce((sum, branch) => sum + branch.contracts, 0)
            .toLocaleString("vi-VN")}
        </strong>
      </button>
      {selected && (
        <Modal
          open
          title={title}
          description="Hợp đồng chính trong 30 ngày tới, trên tất cả cơ sở."
          onClose={() => setSelected(false)}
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
                      <td>{branch.contracts.toLocaleString("vi-VN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Chưa có hợp đồng sắp hết hạn.</p>
          )}
        </Modal>
      )}
    </>
  );
}
