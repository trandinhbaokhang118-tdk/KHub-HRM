# ADR-015 — Đăng ký chủ cơ sở công khai

Ngày 18/11/2026. Accepted theo xác nhận trực tiếp của người dùng: đăng ký không cần mã mời là chủ cơ sở mới.

Mở rộng ADR-007/010: `/register` gọi `/auth/register-owner` bằng email và mật khẩu (tối thiểu 12 ký tự). Server cố định role owner; từ chối role/branch/organization/invitation trong payload. Không cấp admin hoặc nhận cơ sở có sẵn. Giữ provisioning và activation của admin; giữ `/auth/register` cho nhân viên được mời, UI riêng `/register-employee`.

Trong một transaction tạo branch khởi tạo `onboarding_pending=true`, owner, organization riêng, ownership, audit và session. Unique login chuẩn hóa lowercase giải quyết tranh chấp đăng ký trùng; transaction thất bại rollback cả tenant tạm, không để orphan. Origin check và rate limit hiện hữu áp dụng cho endpoint mới. Không gửi email hoặc khẳng định đã xác minh email; Google OAuth chưa được cấu hình.

Branch tạm có tên “Chi nhánh mới”, chưa có địa chỉ hoặc nhân viên. UI đưa owner vào `/branches` và mở bước khai báo tự động, kể cả sau đăng nhập lại. Bước đầu cập nhật chính branch này bằng version và địa chỉ cấu trúc đầy đủ, xóa pending; không tạo branch thứ hai. Sau đó dùng Wi-Fi/QR/check kết nối hiện hữu; không tuyên bố web xác minh SSID hay tạo công thật. Tên doanh nghiệp ban đầu được đổi theo tên chi nhánh khi hoàn tất, có version; owner có thể sửa ở mục doanh nghiệp.

Migration0019 thêm cờ mặc định false cho cơ sở hiện hữu, không thay ownership/role cũ. Backend vẫn kiểm tra scope theo BranchOwnership và Organization. Pending là trạng thái hướng dẫn UI, không thay thế quyền backend hay khóa toàn bộ nghiệp vụ.

Nghiệm thu: signup không invitation; role/scope cố định; không vào tenant khác; race một login chỉ tạo một tenant; duplicate/invalid/origin/rate limit có phản hồi; setup cập nhật một lần với stale409; UI desktop/mobile theo plan30. Kết quả thực trong STATUS, không suy pass từ ADR.
