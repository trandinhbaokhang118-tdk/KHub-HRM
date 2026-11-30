import { api } from "../api";
export function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file."));
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(file);
  });
}
export async function downloadEmployeeFile(path: string) {
  const result = await api<{ file_base64: string; filename: string }>(path);
  const bytes = Uint8Array.from(atob(result.file_base64), (c) =>
    c.charCodeAt(0),
  );
  const url = URL.createObjectURL(
    new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = result.filename;
  a.click();
  URL.revokeObjectURL(url);
}
export type Personal = Record<string, string | number | boolean | null>;
export const employeeFieldLabels: Record<string, string> = {
  last_name: "Họ nhân viên",
  first_name: "Tên nhân viên",
  email: "Email",
  phone: "Số điện thoại",
  join_date: "Ngày gia nhập",
  birth_date: "Ngày sinh",
  gender: "Giới tính",
  work_form: "Hình thức",
  official_salary: "Mức lương chính thức",
  kpi_salary: "Mức lương KPI",
  salary_accounting: "Kiểu hạch toán lương",
  province: "Tỉnh/thành phố",
  ward: "Xã/phường",
  address: "Địa chỉ",
  bank: "Ngân hàng",
  bank_account: "Số tài khoản",
  identity_number: "Số CCCD",
  identity_date: "Ngày cấp CCCD",
  probation_basis: "Thử việc theo",
  probation_end: "Ngày kết thúc thử việc",
  probation_salary_type: "Kiểu tính lương thử việc",
  probation_salary: "Mức lương thử việc",
  auto_complete_probation: "Tự động hoàn thành thử việc",
};
export type EmployeeRecord = import("../types").Employee & {
  personal?: Personal;
};
export async function loadCatalog(kind: string) {
  let page = 1;
  const rows: { id: string; name: string; active: boolean }[] = [];
  while (true) {
    const result = await api<{ items: typeof rows; total: number }>(
      `/catalog?kind=${kind}&page=${page}`,
    );
    rows.push(...result.items);
    if (rows.length >= result.total || !result.items.length)
      return rows.filter((r) => r.active);
    page++;
  }
}
