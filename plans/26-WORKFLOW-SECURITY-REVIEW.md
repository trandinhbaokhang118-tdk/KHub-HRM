# Rà soát luồng trang và bảo mật — 12/10/2026

Yêu cầu trực tiếp: xem và hoàn thiện luồng trang, frontend, backend API, database, rate limit. Lát cắt T02/T11 và Plan25 trên các module đã triển khai; không biến module HRM còn planned thành chức năng hoàn thành.

Giả định: giữ ba role và grant theo ROLE-RULES; kiểm tra local bằng fixture trên `camoc_test`, không dùng dữ liệu vận hành. Không deploy hoặc gửi thông báo.

Acceptance:

- Refresh đang chạy không khôi phục token sau logout/đổi tài khoản; 401 của phiên cũ không refresh phiên mới. Session expired xóa token và query cache.
- Mọi API fetch có timeout; 429 trình bày Retry-After thật, không tự replay mutation do timeout/429.
- Owner không có employee profile được chuyển về /app khi mở trang đăng ký/lịch cá nhân. Employee không mở được trang quản lý; backend tiếp tục kiểm tra độc lập.
- Refresh có hạn mức IP và token hash trước query; rotation/replay/logout revocation kiểm tra bằng PostgreSQL.
- Kết nối DB có statement/lock/idle transaction timeout hữu hạn; lỗi DB/pool trả 503 và Retry-After không lộ SQL/parameters; rollback xong request tiếp dùng được.
- Runtime local dùng camoc_app; URL migration riêng. Production API từ chối role có DDL/quyền quản trị. API/worker không nhận URL migration từ Compose.
- Kiểm tra tải trang owner/employee/public, mobile overflow; hồi quy nghiệp vụ bằng PostgreSQL thật; không gọi tải trang là toàn bộ mutation E2E.

Files: frontend api/App và api tests; backend api/config/db/main và security/database tests; .env.example, .env local ignored, compose.yaml và scripts/run-local.ps1; APP_README, docs vận hành/verification và STATUS. Không đổi schema, migration, roles hoặc công thức lương. ApiError bổ sung retryAfter optional trong type frontend.

Rủi ro còn lại: Redis thật/2 replica và Docker clean start cần engine; HTTPS/edge/load/UAT thiết bị cần môi trường bàn giao. Modules face/liveness/incidents/private uploads/contracts và AI provider thật vẫn theo backlog riêng.

Bằng chứng và attempts: [biên bản](../docs/verification/WORKFLOW-SECURITY-2026-10-12.md).

## Bảo mật tài khoản từ avatar —29/11/2026
Yêu cầu ảnh: menu avatar cho owner/employee dẫn /account/security; hai tab thiết bị và đổi mật khẩu. Menu hiển thị tên/login thực, thông tin cá nhân, bảo mật, ngôn ngữ Việt hiện hành, đăng xuất. Không tạo nút bản quyền/giới thiệu/cookie chưa có nghiệp vụ. Danh sách phiên own active, đánh dấu current; thu hồi từng phiên hoặc toàn bộ cần xác nhận, lỗi không logout local; password min12/max128, confirm và show/hide, thành công expire session. Backend scope theo user, account lock rồi session lock cho revoke; audit, refresh bị chặn sau revoke. Metadata created_at/user_agent nullable cho phiên cũ, lưu UA ở login/register/Google/activation mới; không bịa thời gian/version ứng dụng từ ảnh. Migration0035 không backfill lịch sử. Nghiệm thu PG và browser fixture ghi STATUS; kiểm chứng runtime đăng nhập thật tách riêng.

## Menu avatar theo ảnh và bỏ logout sidebar —29/11/2026
Theo yêu cầu trực tiếp: App.tsx bỏ LogoutControl sidebar (giữ admin console riêng và logout trong avatar). AccountMenu/CSS: tên/login thực, cá nhân/bảo mật, ngôn ngữ Việt, nhận thưởng/lịch sử bản quyền/lịch sử thao tác có nhãn Chưa hỗ trợ và disabled vì chưa có service; owner đổi công ty/chi nhánh dẫn bảng có entry thật. Cookie mở giải thích cookie phiên cần thiết, không giả preference toggle. Tải ứng dụng dùng PWA install khi khả dụng hoặc hướng dẫn trình duyệt; badge Web không sao chép version iPOS. Logout cuối màu đỏ dùng API hiện hữu, chống gửi kép và báo lỗi. Panel scroll theo viewport, mobile fixed, Escape/outside đóng, focus giữ.
Acceptance: sidebar không logout; avatar có nhóm theo ảnh, không chép tên/email ảnh; route/security/logout giữ actor/quyền. Không backend/schema/provider mới. Kiểm chứng thực ghi STATUS.
