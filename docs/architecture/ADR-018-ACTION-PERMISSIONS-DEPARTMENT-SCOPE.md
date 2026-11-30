# ADR-018 — Quyền theo hành động và phạm vi bộ phận

Accepted18/11/2026 theo yêu cầu trực tiếp siết quyền và hoàn thiện toàn bộ trang. Mở rộng ADR009, giữ ba role chính.

BranchAccessRole là mẫu quyền nghiệp vụ theo cơ sở, không phải role nền tảng và không tự nhận từ tên chức vụ. Owner gán BranchAccessGrant cho tài khoản nhân viên hợp lệ theo toàn cơ sở hoặc một bộ phận thuộc doanh nghiệp đó. Mẫu và grant có active/version, thay đổi có sự kiện append-only. Tập quyền được hợp, không có deny ngầm; UI phải thể hiện grant toàn quyền cũ nếu còn hiệu lực.

Danh mục capability là allowlist trong code. Dependencies thêm quyền đọc tối thiểu cần thiết và hiển thị cho owner. Không cho cấu hình quyền ownership/admin/tài chính/hợp đồng dưới mẫu delegate vì endpoint đó vẫn owner-only. Tương lai muốn mở HR/payroll phải là quyết định riêng, không thêm mã quyền nhưng backend chưa thực thi.

actor đọc quyền sống theo URL/hành động, giảm về baseline cá nhân nếu không có quyền quản lý tương ứng; không dùng can_manage_branch như quyền cho mọi endpoint. Quyền bộ phận lọc tập nguồn trước count/pagination và kiểm tra object/recipient. Các chức năng chưa hỗ trợ department scope bị từ chối ngay khi gán, không cho cấu hình rồi âm thầm xem toàn cơ sở.

Mutation lấy branch lock, đọc lại account/quyền/scope và so với quyền đầu request. Thu hồi hoặc thay scope làm request cũ thất bại. Role/grant update dùng cùng thứ tự lock. Worker kiểm tra capability quy tắc và scope người nhận trước mỗi occurrence. Published/approved snapshots và quy tắc độc lập duyệt giữ nguyên.

BranchManagement legacy vẫn là quyền rộng đã có. Khi cấp role hạn chế cho người còn legacy grant, API yêu cầu xác nhận thay quyền đó và thu hồi legacy atomic; không để UI gọi người đó bị hạn chế trong khi vẫn có quyền rộng. Owner có thể chủ động cấp lại quyền rộng, phải được thể hiện rõ trong danh sách quyền hiệu lực.
`nQuyền schedule.read phụ thuộc employees.read để hiển thị người được phân công và kiểm tra lịch. Catalog trả rõ phụ thuộc; resolver và role response áp closure nhất quán với create/edit, không suy quyền ghi từ quyền đọc.
