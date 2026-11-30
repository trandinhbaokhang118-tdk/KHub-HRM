# ADR-007 — Đăng ký nhân viên bằng mã mời

Ngày: 06/10/2026. Trạng thái: triển khai theo yêu cầu thêm trang đăng nhập/đăng ký của người dùng; phương án mã mời là giả định thiết kế đã thông báo, chưa phải policy cơ sở được khảo sát.

Trước đây chỉ quản lý cấp tài khoản trực tiếp. Trang đăng ký mới cần hoạt động thật, nhưng không cho người lạ tự chọn cơ sở hoặc vai trò quản lý.

Quản lý tạo mã cho hồ sơ nhân viên active, chưa có account, trong chính cơ sở của mình. Mã ngẫu nhiên 32 byte, DB chỉ giữ SHA-256; response trả mã đúng lần cấp để quản lý chuyển riêng cho nhân viên, không gửi thông báo bên ngoài tự động. Mã hết hạn sau 7 ngày, dùng một lần; cấp lại vô hiệu mã cũ. Không đặt mã trong URL/localStorage hoặc log/audit payload.

Nhân viên nhập mã, tài khoản và mật khẩu ≥12 ký tự. Backend lấy tên/cơ sở từ hồ sơ, bắt buộc role employee; không nhận role/branch/name từ client. Transaction khóa branch→invitation→employee, liên kết account, đánh dấu consumed, ghi audit và tạo session. Conflict rollback giữ mã chưa consumed. Origin allowlist và hạn 10 attempt/phút theo IP băm trong process. Bộ hạn này chưa thay rate limit edge chia sẻ giữa nhiều API replica; triển khai hiện tại một API process.

Không thay hai vai trò hoặc thêm signup chủ quán. Quản lý vẫn có thể cấp account trực tiếp. Entity mới `account_invitations`, migration 0004; endpoint POST `/employees/{eid}/account-invitation` (manager) và `/auth/register` (mã mời).

Kiểm chứng PostgreSQL: role/scope/Origin, chỉ lưu hash, refresh session, expired/reissued/inactive, conflict không consume và concurrent claim chỉ tạo một account. Tài liệu checks/visual cập nhật trong STATUS.
