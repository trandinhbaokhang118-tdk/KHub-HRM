# ADR-009: quản lý cơ sở được ủy quyền

07/10/2026, accepted theo yêu cầu phát triển HRM. Giữ role employee/owner/admin; quản lý cơ sở là grant theo branch, không phải owner hay admin mới. Owner chọn tài khoản nhân viên đang hoạt động thuộc một cơ sở mình sở hữu, cấp hoặc thu hồi grant ở cơ sở mình sở hữu. Không tự thay role, chủ sở hữu hoặc hồ sơ cơ sở gốc của người nhận.

Grant cho phép quản lý nhân viên/kỹ năng/ca/lịch/solver/đổi ca/báo cáo phân công trong cơ sở được giao. Người nhận không tạo/sửa cơ sở, không giao quyền, không cấp owner/admin và chưa có quyền lương/sinh trắc học. Được thao tác lịch không có nghĩa tự duyệt đổi ca của mình; chuyển phê duyệt cho owner hoặc quản lý khác.

JWT chỉ định danh session; quyền đọc grant sống ở database. Mutation khóa branch trước, đọc lại account/grant dưới transaction, so với quyền đầu request; thu hồi có hiệu lực với token chưa hết hạn. Grant update có version và audit; branch lock serializes grant/revocation với mutation lịch. Cơ sở khác chủ bị từ chối dù biết UUID.

Nền tenant hiện tại vẫn là branch ownership; mô hình organization/employee multi-branch đang ở task tiếp theo, chưa gọi T25 tenant hoàn tất. UI dùng can_manage_branch từ /me, không suy quyền từ màu hay chức danh.
