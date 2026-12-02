# ADR-028: Quản trị nền tảng, tài khoản và giao diện công khai

Ngày02/12/2026, theo yêu cầu mở rộng Admin Console cấp hệ thống trên chủ cơ sở và nhân viên.

Giữ ba role admin/owner/employee. Admin quản trị danh mục và quyền truy cập nền tảng; không mặc nhiên đọc lương, sinh trắc hoặc hồ sơ nghiệp vụ riêng. Không có giao diện tự phong admin hay đổi role qua hồ sơ.

Admin đã MFA đọc metadata tài khoản owner/employee và khóa/mở có lý do, optimistic version. Khóa actor/target theo thứ tự ID, kiểm tra lại phiên/quyền trong transaction, thu hồi mọi phiên của target. Mở lại không phục hồi phiên cũ. Chủ đang chờ kích hoạt không được mở khóa để bỏ qua bước kích hoạt. Lịch sử append-only có trigger PostgreSQL chặn UPDATE/DELETE.

Cài đặt singleton có version, advisory transaction lock bảo vệ cả lần insert đầu. Chỉ title/subtitle/accent đã whitelist được công khai; không nhận HTML, CSS tùy ý hoặc secret. Chính sách backup lưu trong DB là mục tiêu vận hành, không tự tạo worker, upload hoặc restore. Mọi thay đổi ghi version/lý do/nhóm trường vào lịch sử bất biến.

Giao diện dashboard lấy số liệu danh mục và thống kê role thật; biểu đồ doanh nghiệp giới hạn danh sách đã tải được ghi rõ. Không tạo chuỗi thời gian, uptime hoặc dung lượng giả. Backup chưa được dịch vụ kiểm chứng phải hiện chưa xác minh. Helper migrate-admin-console.py chỉ áp dụng DB local, tạo archive/checksum trước migration; đọc archive không thay thế diễn tập restore.

Migration0054–0056; các kiểm chứng thực tế và giới hạn trong plans/STATUS.md và docs/verification/ADMIN-PLATFORM-2026-12-02.md.
