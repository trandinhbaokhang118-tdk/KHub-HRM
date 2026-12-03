# ADR-031 — Mẫu quyền gắn với chức vụ

Accepted 04/12/2026 theo yêu cầu trang Chức vụ và form tạo theo ảnh.

Giữ ba role nền tảng employee/owner/admin và ADR-018: gán chức vụ vào hồ sơ không tự cấp quyền. Chức vụ có thể liên kết duy nhất một BranchAccessRole trong cùng cơ sở; checkbox CMS bật cấu hình mẫu quyền thuộc allowlist backend. KHub HRM giữ quyền cá nhân của tài khoản nhân viên, không phải entitlement đăng nhập mới.

Tạo/sửa chức vụ và mẫu quyền là một transaction dưới branch lock. Form gửi version của cả danh mục và mẫu quyền; cập nhật mẫu ngoài trang Chức vụ làm form cũ bị từ chối. Backend mở rộng quyền phụ thuộc và giữ guard department scope. Cấp mẫu cho tài khoản vẫn dùng BranchAccessGrant với kiểm tra actor, ownership, nhân viên và scope hiện hữu. Sửa mẫu đã cấp có hiệu lực theo resolver hiện hữu; giao diện thông báo điều này.

Ngừng hoạt động chức vụ qua form đồng thời ngừng mẫu quyền liên kết, giữ lựa chọn CMS để có thể khôi phục có chủ đích. Gỡ CMS ngừng mẫu quyền, không xóa grants hoặc audit. Chức vụ chưa từng cấu hình mẫu giữ nguyên hành vi cũ.

DELETE chỉ dành cho chức vụ chưa có nhân viên tham chiếu và mẫu chưa có lịch sử grant. Xóa danh mục nhưng lưu trữ mẫu quyền qua edit_role, không phá trigger immutable của role/event. Foreign keys khác vẫn chặn xóa các tham chiếu còn lại. Không tạo sẵn chức vụ hoặc sao chép role/giá trị của thương hiệu trong ảnh vào database người dùng.

Migration 0064 thêm access_role_id và web_access, không chuyển quyền tài khoản hiện hữu. Migration chỉ được kiểm trên database test riêng trong lượt này; chưa chạy trên production.
