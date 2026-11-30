import type { HrReportKind } from "./types";

export const reportLinks: {
  path: string;
  label: string;
  kind: HrReportKind;
  financial?: boolean;
}[] = [
  { path: "/reports/personnel", label: "Tổng quan nhân sự", kind: "personnel" },
  {
    path: "/reports/hourly",
    label: "Số lượng nhân sự theo giờ",
    kind: "hourly",
  },
  {
    path: "/reports/attendance",
    label: "Báo cáo chấm công",
    kind: "attendance",
  },
  {
    path: "/reports/devices",
    label: "Chấm công trùng thiết bị",
    kind: "devices",
  },
  {
    path: "/reports/punctuality",
    label: "Đi muộn, về sớm",
    kind: "punctuality",
  },
  {
    path: "/reports/salary",
    label: "Cơ cấu lương",
    kind: "salary",
    financial: true,
  },
  { path: "/reports/fund", label: "Quỹ lương", kind: "fund", financial: true },
  {
    path: "/reports/raises",
    label: "Tự động tăng lương",
    kind: "raises",
    financial: true,
  },
  { path: "/reports/tasks", label: "Giao việc", kind: "tasks" },
  { path: "/reports/staffing", label: "Định biên nhân sự", kind: "staffing" },
];
