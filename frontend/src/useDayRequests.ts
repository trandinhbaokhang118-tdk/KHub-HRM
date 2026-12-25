import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useWorkspace } from "./workspace";

export type Item = {
  id: string;
  employee_name: string;
  label: string;
  start_at: string;
  end_at: string;
  note: string;
  custom: boolean;
  status: "pending" | "approved" | "rejected";
};

export function useDayRequests(week: string, enabled: boolean) {
  const { me } = useWorkspace();
  return useQuery({
    queryKey: ["day-requests", me.branch.id, me.id, week],
    queryFn: () => api<Item[]>("/me/shift-requests?week=" + week),
    enabled,
    refetchInterval: 30000,
  });
}
