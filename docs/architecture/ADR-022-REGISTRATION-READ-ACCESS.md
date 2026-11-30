# ADR-022 — Đăng ký đúng ca và quyền đọc admin
Ngày23/11/2026. Quyết định theo yêu cầu trực tiếp người dùng.

Nhân viên chọn ID ca của cơ sở trong đợt đang mở. Giờ rảnh được xác nhận từ interval ca phía server, không nhận giờ tùy ý từ màn hình đăng ký. Đăng ký là preference, không phải assignment hoặc công thực.

Owner/quản lý đọc danh sách theo schedule.read và scope bộ phận. Admin MFA được đọc danh sách theo cơ sở qua /branches/{bid}/registrations; đây là ngoại lệ hẹp của ADR008/ROLE-RULES, không cấp quyền ghi nghiệp vụ. API trả tên nhân viên và thông tin ca, phân trang100; không trả tài chính hoặc sinh trắc.

Hủy đăng ký giữ availability đã xác nhận nhằm bảo toàn hard constraints của lịch hiện hữu. Thay đổi giờ ca vẫn phải xác nhận và validate bằng luồng lịch hiện hành. Chưa nghiệm thu PostgreSQL vì testDB chưa tồn tại; xem STATUS.
