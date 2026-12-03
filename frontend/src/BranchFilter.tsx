import { useQuery } from "@tanstack/react-query";
import { api, setActiveBranch } from "./api";
import { useWorkspace } from "./workspace";

/** Context switch: reload clears branch-scoped queries and in-progress page state. */
export function BranchFilter({ label = "Chi nhánh" }: { label?: string }) {
  const { me } = useWorkspace();
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner",
  });
  const options = branches.data || [me.branch];
  return (
    <select
      aria-label={label}
      value={me.branch.id}
      disabled={me.role !== "owner" || branches.isLoading || !!branches.error}
      onChange={(event) => {
        const id = event.target.value;
        if (
          id === me.branch.id ||
          !branches.data?.some((branch) => branch.id === id && branch.active)
        )
          return;
        setActiveBranch(id);
        window.location.assign(window.location.pathname);
      }}
    >
      {!options.some((branch) => branch.id === me.branch.id) && (
        <option value={me.branch.id}>{me.branch.name}</option>
      )}
      {options.map((branch) => (
        <option
          key={branch.id}
          value={branch.id}
          disabled={"active" in branch && !branch.active}
        >
          {branch.name}
          {"active" in branch && !branch.active ? " (Ngừng hoạt động)" : ""}
        </option>
      ))}
    </select>
  );
}
