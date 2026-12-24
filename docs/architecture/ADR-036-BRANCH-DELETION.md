# ADR-036 · Xóa cơ sở khỏi danh mục

Quyết định ngày 25/12/2026 theo yêu cầu quản trị cơ sở. Trước đây nút xóa chỉ chuyển trạng thái ngừng hoạt động. Khóa vẫn cho phép mở lại. Xóa loại cơ sở khỏi danh mục và không hỗ trợ mở lại bằng API trạng thái.

Trong Thương hiệu & cơ sở → Cơ sở, lọc Ngừng hoạt động, chọn Xóa cơ sở, kiểm tra tên, chủ và địa chỉ, nhập lý do rồi xác nhận. Không có tác vụ tự động xóa các cơ sở đã khóa.

DELETE /api/v1/admin/branches/{bid} nhận JSON gồm version và reason (5–50 ký tự). Kiểm tra platform_admin, khóa dòng cơ sở, kiểm tra lại tài khoản và phiên, đối chiếu phiên bản. Trả 409 nếu phiên bản cũ hoặc cơ sở đang hoạt động, 404 nếu không tồn tại hoặc đã xóa, 403 nếu thiếu quyền. Thành công trả ok và version mới.

Migration 0098 thêm branches.deleted_at và ràng buộc cơ sở đã xóa phải ngừng hoạt động. Ghi thời điểm, tăng revision và ghi admin.branch.delete cùng lý do trong một giao dịch. Giữ liên kết lịch sử và dữ liệu nhân sự. Không hạ migration nếu còn cơ sở đã xóa. Không đổi vai trò hay quyền truy cập nghiệp vụ của admin.

Kiểm tra bằng backend/tests/test_admin_resources.py và node scripts/verify-admin-branch-delete.mjs với URL giao diện làm đối số. Kịch bản trình duyệt dùng API mô phỏng.
