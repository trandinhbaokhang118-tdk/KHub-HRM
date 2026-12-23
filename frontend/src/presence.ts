export const presenceLabels = {
  inside: "Trong phạm vi",
  outside: "Ngoài phạm vi",
  lost: "Mất xác minh",
  excused: "Được phép ra ngoài",
};
export type Presence = {
  state: keyof typeof presenceLabels;
  last_at: string;
  outside_since: string | null;
  returned_at: string | null;
  alerted: boolean;
};
