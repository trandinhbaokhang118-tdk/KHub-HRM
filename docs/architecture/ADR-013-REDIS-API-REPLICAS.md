# ADR-013 — Redis dùng chung và replica API

Ngày08/10/2026. Theo yêu cầu trực tiếp, monolith FastAPI chạy2replicas sau Nginx; worker vẫn độc lập như hiện tại. PostgreSQL là nguồn dữ liệu và session/revocation; Redis chứa limiter dùng chung và cache tham chiếu theo branch revision, không thay DB/quyền.

Cache failure fallback DB; limiter failure production fail closed. Redis ACL private/noeviction ngăn limiter bị evict để vượt hạn mức. Nginx chỉ tin peer/IP proxy cấu hình chính xác và không retry write. Version key lấy từ branch revision đã đọc trong actor, template writes tăng revision. Không cần DB migration; hệ quả là sửa template cũng làm snapshot lịch cần kiểm tra lại revision một cách thận trọng.

Cân bằng tải không phải high availability toàn hệ thống: DB/Redis/Nginx đơn lẻ còn là điểm lỗi. Không triển khai CDN/WAF/domain chỉ từ thay đổi workspace. Chứng cứ thực ghi plan25/verification; không gọi cấu hình Compose là đã chạy khi chưa kiểm thử.
