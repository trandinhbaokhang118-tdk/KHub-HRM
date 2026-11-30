import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";

export type Operation = {
  id: string;
  kind: string;
  title: string;
  body: string;
  created_at: string;
  href: string;
  read: boolean;
  notification_id: string | null;
};

export function useOperations() {
  const { me } = useWorkspace();
  return useQuery({
    queryKey: ["mobile-operations", me.branch.id],
    queryFn: () => api<Operation[]>("/mobile/operations"),
    refetchInterval: 15000,
  });
}
