# ADR-014 — Số liệu tổng hợp công khai trên landing

Ngày14/10/2026. Chấp nhận theo yêu cầu trực tiếp: tổng nhân viên, ca trong ngày, thời gian làm việc; không lộ thông tin quan trọng/cá nhân.

## Quyết định

GET /api/v1/public/metrics là một ngoại lệ công khai chỉ cho aggregate được whitelist. Response7trường: day/timezone/updated_at/refresh_seconds/active_employees/shifts_today/scheduled_minutes_today. Không danh sách, tên, ID cơ sở/nhân viên/tài khoản, lịch chi tiết, vị trí, lương hoặc dữ liệu sinh trắc. Endpoint không nhận query/filter hoặc X-Branch-ID. SQL bind và aggregate trong một statement; không trả ORM object.

Scope toàn hệ thống: cơ sở active và không demo. Nhân viên active; ca hôm nay là distinct shift thuộc active published projection và giao ngày Việt Nam; giờ là tổng phút phân công theo người cắt khoảng UTC [start,end) tại0–24hViệt Nam. Không lấy draft/superseded và không gọi đây là công thực/lương.

Snapshot trong mỗi process tối đa60giây và invalidates khi ngày đổi; lock single-flight giới hạn query dồn cùng process. Public limiter20/IP/phút dùng limiter shared Redis hiện có (localdev fallback), thêm request guard chung. Response no-store; frontend fetch không credentials/token/branch, poll60giây không background, không gọi refresh auth. DB/rate lỗi hiển thị lỗi/dữ liệu lần gần nhất có timestamp, không thay bằng0.

## Giới hạn

Aggregate chính xác vẫn có thể tiết lộ xu hướng quy mô chung; đây là phần được người dùng yêu cầu công khai, không phải cam kết chống thu thập hay suy luận100%. Không cung cấp API chia nhỏ nhóm/đổi ngày/historical series. Cache process độc lập giữa replicas, không bảo đảm snapshot cùng thời điểm giữa replicas. Không thêm công thực/payroll vào API này. Không migration/quyền đọc nội bộ mới; RBAC và object scope API khác giữ nguyên.

[Evidence](../verification/BRAND-LANDING-2026-10-14.md) có PostgreSQL thật, contract/filters/cache/rate/date boundary/demo và browser. Production HTTPS/load/UAT chưa kiểm chứng lượt này.
