import type { PayrollPolicyKind } from "./types";
export const payrollPolicyLinks: {
  path: string;
  label: string;
  kind: PayrollPolicyKind;
  description: string;
}[] = [
  {
    path: "/payroll-config/fines",
    label: "Cấu hình tiền phạt",
    kind: "fines",
    description:
      "Chỉ xử lý hồ sơ bồi thường có căn cứ. Không thiết lập phạt tiền thay kỷ luật.",
  },
  {
    path: "/payroll-config/allowance",
    label: "Cấu hình phụ cấp",
    kind: "allowance",
    description:
      "Xem trước theo tháng rồi xác nhận tạo phiếu cộng nháp. Mỗi phiếu cần duyệt riêng.",
  },
  {
    path: "/payroll-config/union",
    label: "Cấu hình tiền công đoàn",
    kind: "union",
    description:
      "Khai báo chi phí công đoàn doanh nghiệp theo tháng và căn cứ thỏa thuận. Chỉ áp khi bật rõ; không trừ lương nhân viên.",
  },
  {
    path: "/payroll-config/standard",
    label: "Cấu hình số công chuẩn",
    kind: "standard",
    description:
      "Mẫu số cho lương tháng: công thực đã duyệt / (ngày chuẩn × giờ chuẩn). Bảng lương giờ giữ đơn giá giờ.",
  },
  {
    path: "/payroll-config/factor",
    label: "Cấu hình hệ số lương",
    kind: "factor",
    description:
      "Hệ số theo thỏa thuận, áp từng ngày công thực khi bật rõ. Không tự suy hệ số OT hoặc ngày lễ.",
  },
  {
    path: "/payroll-config/budget",
    label: "Cấu hình quỹ lương",
    kind: "budget",
    description:
      "Mức mục tiêu hàng tháng để so với nghĩa vụ đã chốt, không tự sửa khoản lương.",
  },
  {
    path: "/payroll-config/hold",
    label: "Cấu hình giữ lương",
    kind: "hold",
    description:
      "Theo dõi lương còn phải trả; không tạo cơ chế giữ lương làm bảo đảm.",
  },
  {
    path: "/payroll-config/raises",
    label: "Cấu hình tự động tăng lương",
    kind: "raises",
    description:
      "Tính đề xuất theo tỷ lệ, xem trước và chủ cơ sở xác nhận đơn giá tại ngày hiệu lực. Chưa có tác vụ tự thay tiền trong nền.",
  },
  {
    path: "/payroll-config/staffing",
    label: "Cấu hình định biên nhân sự",
    kind: "staffing",
    description:
      "Mục tiêu số người theo chức vụ để đối chiếu hồ sơ hiện tại. Không tự thay nhu cầu ca hoặc công bố lịch.",
  },
];
