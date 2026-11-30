# Rà soát thao tác và sửa lỗi — 15/11/2026

Yêu cầu trực tiếp: tự kiểm tra và sửa các thao tác đối tượng, tiếp tục sau khi môi trường kết nối lại. Lát cắt T03/T04/T11/T24 trên chức năng đã triển khai, không mở thêm module hoặc đổi quy tắc lập lịch/lương.

Giả định: owner/employee/admin và scope cơ sở giữ nguyên; kiểm thử có ghi DB chỉ trên database riêng kết thúc `_test`. API mô phỏng dùng kiểm tra tương tác giao diện, không chứng minh database/RBAC. Không triển khai ra hosting hoặc thay cấu hình ngoài workspace.

Nghiệm thu:

- Form disabled không gửi request; gửi liên tiếp trong cùng lượt chỉ gọi mutation một lần; lỗi giữ dữ liệu và cho thử lại.
- Sửa nhân viên không xóa kỹ năng/bộ phận khi query phụ đang tải, lỗi hoặc bộ phận cũ đã lưu trữ.
- Khoảng rảnh chưa lưu được giữ qua refetch; đổi kỳ không mang draft/lựa chọn lịch/solver sang kỳ khác.
- Đọc thông báo/đăng xuất có pending và lỗi; không tuyên bố đăng xuất thành công khi server chưa xác nhận.
- Đóng modal bằng Escape trả focus về nút mở còn tồn tại.
- Typecheck/lint/unit/PWA/backend static và build cuối có kết quả thực; UI desktop/mobile kiểm chứng bằng browser. Invariants DB chưa được chứng minh khi socket bị chặn.

Files: `frontend/src/components.tsx`, `App.tsx`, `pages/Employees.tsx`, `Profiles.tsx`, `Employee.tsx`; browser regression script và selector E2E bị ảnh hưởng; ERROR-PLAYBOOK/STATUS/evidence. Không migration hoặc thay contract API.

Trạng thái và kết quả thực: xem [STATUS](STATUS.md) và [evidence](../docs/verification/OBJECT-ACTIONS-2026-11-15.md).

Tiếp tục16/11: người dùng báo health từ Terminal của họ đã OK, socket của Agent vẫn bị chặn. Thêm `scripts/verify-postgres.ps1` để chạy fullPG trong Terminal đó, tách rõ bước chưa chạy/đã chạy và xuất JUnit/resultJSON; không tự điều khiển Terminal ngoài sandbox hoặc đổi bảo vệ hệ thống. Nghiệm thu script: từ chối DB không phải `_test` trước kết nối; không dùng DATABASE_URL vận hành; chỉ chạy pytest sau health và actualdatabase check; xác nhận parser/encoding/validation độc lập. Kết quảDB thật vẫn chờ report từ lần chạy có kết nối. [Evidence16/11](../docs/verification/POSTGRES-VERIFICATION-2026-11-16.md).
