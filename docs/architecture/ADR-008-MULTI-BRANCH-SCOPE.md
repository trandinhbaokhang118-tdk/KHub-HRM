# ADR-008 — Mở rộng nhiều cơ sở, phân cấp quản lý và QR

## Quyết định cập nhật 06/10

Ba vai trò employee/owner/admin theo người dùng. Owner sở hữu nhiều cơ sở qua branch_ownerships, admin chỉ danh mục/trạng thái hệ thống. Migration0005 chuyển manager cũ thành owner của cơ sở hiện hữu; dừng nếu có nhiều manager gây mơ hồ. X-Branch-ID được backend kiểm tra và không ghi đè branch_id tài khoản. Đã triển khai scope/catalog/create/edit/switch; QR còn kế hoạch. Rule: ROLE-RULES.md. Phần đề xuất cũ dưới đây là lịch sử được thay bởi mục này.


Ngày 06/10/2026. Trạng thái: phạm vi được người dùng yêu cầu; thiết kế phân cấp đang đề xuất, chưa triển khai.

Người dùng yêu cầu quản lý cấp 1/2/3, thêm quản lý cơ sở và nhân viên, nhân viên chọn giờ làm và QR đăng ký lịch. Yêu cầu trực tiếp mở rộng mặc định một cơ sở/hai vai trò của ADR trước; không sửa tài liệu nguồn.

Chọn tiếp tục monolith FastAPI/PostgreSQL và worker OR-Tools. Dùng quyền theo capability và membership cơ sở, không chỉ kiểm tra role hoặc ẩn nút. QR là đường vào đợt đăng ký, không cấp quyền ghi lịch. Availability/preferences hiện hữu được mở rộng, không tạo cơ chế xếp lịch độc lập.

Ý nghĩa cấp 1/2/3 và ánh xạ manager cũ chưa xác nhận: chưa thay schema/quyền dữ liệu đang chạy. Kế hoạch, ma trận đề xuất và acceptance ở [plan 13](../../plans/13-MULTI-BRANCH-AND-QR.md). Khi chốt policy cập nhật ADR này và triển khai T14 trước các màn hình phụ thuộc.
