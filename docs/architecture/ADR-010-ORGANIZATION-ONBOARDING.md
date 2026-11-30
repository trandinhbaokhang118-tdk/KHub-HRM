# ADR-010 — Doanh nghiệp và kích hoạt owner

Ngày07/10/2026, accepted theo yêu cầu hoàn thiện14nhóm.

Organization là tenant/chuỗi có một owner chính trong phiên bản này; owner quản lý nhiều branches. Admin chỉ cấp doanh nghiệp/tài khoản ban đầu, xem metadata và không truy cập nghiệp vụ. BranchOwnership vẫn là object ACL, branch organization phải trùng tổ chức owner khi tạo mới. Migration gom các cơ sở hiện hữu theo owner, không thay dữ liệu lịch/nhân viên. Cơ sở chưa có owner giữ organization_id null chờ provisioning rõ ràng.

Admin tạo doanh nghiệp + cơ sở đầu tiên + owner inactive, không đặt mật khẩu biết trước. Trả mã kích hoạt ngẫu nhiên một lần, database chỉ lưu hash; owner nhập mã và tự đặt mật khẩu, hết hạn48giờ. Kích hoạt recheck admin active/role, org/branch active dưới branch lock; consumed một lần, session cấp sau commit transaction. Mã được giao thủ công trong phiên bản này, không tự gửi email/chat.

Profile tổ chức owner đổi name với version/audit. Không tự chuyển ownership cơ sở khi đổi tên. Chuyển giao có workflow consent riêng và nhân viên đa cơ sở theo effective membership sẽ là bước sau; không suy rằng tenant table đã hoàn tất các nghiệp vụ đó. Không thay ba role.
