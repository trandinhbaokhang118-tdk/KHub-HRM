import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export const DEFAULT_GREETING = "Chúc bạn một ngày làm việc hiệu quả";
export type BranchGreeting = { message: string; version: number };
export function useBranchGreeting(branchId: string, live = true) {
  return useQuery({
    queryKey: ["branch-greeting", branchId],
    queryFn: () => api<BranchGreeting>("/internal-posts/greeting"),
    refetchOnWindowFocus: live,
    refetchInterval: live ? 60000 : false,
  });
}
