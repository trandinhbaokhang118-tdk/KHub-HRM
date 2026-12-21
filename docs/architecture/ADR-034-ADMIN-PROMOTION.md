# ADR-034 · Nâng quyền tài khoản từ trang quản trị

Theo yêu cầu trực tiếp của người dùng, bổ sung thao tác riêng cho Admin trong Vai trò & quyền hạn và Tài khoản & người dùng. Giữ một vai trò chính cho mỗi tài khoản.

## Phân quyền chi nhánh

Chọn chi nhánh để xem tài khoản. Trong phần cấp quyền, chọn vai trò nghiệp vụ đang dùng hoặc thêm vai trò, sau đó chọn nhân viên và nhập lý do. Danh sách mặc định lọc theo cơ sở. Có thể mở rộng sang chi nhánh cùng doanh nghiệp và cùng chủ. Hồ sơ thiếu tài khoản được hiển thị nhưng không thể nhận quyền. Cấp lại dùng phiên bản phân công đã thu hồi.

## Nâng quyền

- PUT /api/v1/admin/accounts/{uid}/role kiểm tra quyền quản trị, phiên, cơ sở gốc, phiên bản, lý do và trạng thái. Khóa cơ sở cùng các tài khoản liên quan, ghi audit và thu hồi phiên trong một giao dịch. Giữ nguyên chính sách MFA theo môi trường.
- Nhân viên lên chủ sở hữu một thương hiệu và cơ sở mới. Giữ hồ sơ nhân viên tại cơ sở cũ, không thay chủ cũ, không chuyển hợp đồng hoặc ca làm. Không có thao tác tự động đảo ngược việc lập thương hiệu. Muốn quản lý chi nhánh hiện hữu thì cấp quyền nghiệp vụ.
- Nhân viên hoặc chủ lên Admin tạm dừng nghiệp vụ. Quyền sở hữu vẫn gắn với tài khoản, nên nếu đây là chủ duy nhất thì các tác vụ dành riêng cho chủ phải chờ khôi phục. Một Admin khác chọn Admin đã nâng quyền và Thu hồi Admin để trả về vai trò lưu trong users.previous_role. Quyền chi nhánh cũ có thể có hiệu lực lại khi đủ điều kiện.
- Cấm tự thay đổi vai trò và cấm thu hồi Admin gốc qua API này. Hồ sơ cá nhân và API sửa tên không nhận trường role. Yêu cầu cập nhật hồ sơ cũ không được duyệt khi tài khoản đã lên quyền.
- Áp dụng migration 0089 trước khi chạy phiên bản mới. Để hạ migration, cần khôi phục các Admin đã nâng quyền trước.

## Kiểm chứng local

Bộ kiểm thử [nâng quyền](../../backend/tests/test_admin_promotion.py), test_admin_operations.py và test_admin_resources.py chạy trên PostgreSQL tách biệt, 13 bài đạt. Kiểm tra cấp quyền, phiên cũ, đăng nhập lại và MFA, chặn truy cập nghiệp vụ, khôi phục, hai yêu cầu tạo chủ đồng thời và danh sách theo chi nhánh. Edge 390 và 1440 dùng API mô phỏng cho giao diện. Chưa triển khai VPS.
