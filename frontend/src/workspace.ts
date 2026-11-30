import { createContext, useContext } from "react";
import type { Me, Period } from "./types";
type Workspace = {
  me: Me;
  period: Period | undefined;
  periods?: Period[];
  selectPeriod?: (id: string) => void;
  refresh: () => Promise<void>;
};
export const WorkspaceContext = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Workspace missing");
  return value;
}
