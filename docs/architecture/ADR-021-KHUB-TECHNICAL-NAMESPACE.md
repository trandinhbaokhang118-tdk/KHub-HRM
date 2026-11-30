# ADR-021 — Namespace kỹ thuật KHub

Chấp nhận 19/11/2026 theo yêu cầu đổi hoàn toàn tên dự án.

Database mới: `khub`; SQL role quản trị/migration: `khub_owner`; API/worker: `khub_app`. Role đã đổi tên trực tiếp trên PostgreSQL, giữ OID/ownership. Không tạo database sau khi người dùng yêu cầu tự tạo trong pgAdmin. Database kiểm thử chỉ dùng `khub_test` riêng khi người vận hành tự tạo.

Docker project/volume, Linux user, Redis ACL/prefix, nginx header, JWT issuer/audience, refresh cookie, browser storage và PWA thống nhất namespace `khub`. Thay issuer/audience/secret khiến token cũ không còn hợp lệ; cần đăng nhập lại sau khi database và tài khoản mới sẵn sàng. Không hỗ trợ đọc storage/cookie tên cũ.

Các secret từng gửi trong chat được thay trong cấu hình riêng; không đưa giá trị vào tài liệu. Giữ nguyên khóa mã hóa MFA. Tên bản sao lưu và evidence cũ giữ nguyên để truy nguyên chính xác, không phải cấu hình đang dùng. Docker volume mới không tự mang dữ liệu volume cũ; không xóa/reset volume để đổi tên.

Ba vai trò nghiệp vụ employee/owner/admin, scope và object permissions giữ nguyên theo ADR-008/ROLE-RULES. Chưa kiểm thử lại nghiệp vụ qua PostgreSQL sau đổi tên vì database mới phải do người dùng tạo. Không coi kết quả trước khi xóa DB là nghiệm thu runtime hiện tại.
