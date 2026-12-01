# Bảo mật request, Redis và cân bằng tải — 08/10/2026

Yêu cầu trực tiếp: bảo vệ login/text, chống lạm dụng/DDoS, cache Redis và load balance. Dùng karpathy-thesis-planning; không đổi role hoặc quy tắc tính công/lương.

Acceptance: limiter Redis atomic chia sẻ mọi replica, IP do proxy tin cậy cung cấp và account/token hash; Retry-After; Redis lỗi production từ chối request cần limiter, cache lỗi fallback DB. Local dev fallback có giới hạn bộ nhớ và cảnh báo phạm vi một process. Body thực kể cả không Content-Length có giới hạn và timeout; Host/query/text có bounds; không blacklist từ SQL hoặc cấm dấu nháy trong tên hợp lệ. ORM bound parameters, React escaping/CSP giữ nguyên. Password không bị trim ngầm.

Cache chỉ skills và shift templates theo branch + revision + TTL, actor/object permission kiểm tra trước hit. PostgreSQL authoritative; không cache token/session/quyền/nhân viên/lương/công/phê duyệt. Template write tăng branch revision trong transaction; cache cũ tự hết hạn, không cache quyết định nghiệp vụ.

Compose: Redis private ACL/password/noeviction/bounded connections; Nginx least_conn trước2API replicas, dynamic DNS, request/connection/body/time limits, không tự retry write sang replica khác. Pool DB và concurrency có ngân sách. Không public DB/Redis/API; web localhost chờ TLS/edge triển khai riêng.

Checks: PostgreSQL test DB thật, Redis thật khi Docker engine hoạt động, race limiter nhiều client, cache isolation/invalidation/permission, Redis outage, SQL/XSS/control char/bodystream. Compose/nginx validate và smoke2API nếu có runtime. Không bịa tải benchmark/chống DDoS100%. Để nghiệm thu public cần HTTPS/CDN-WAF và chống DDoS ở hạ tầng.

Kết quả08/10: code/config/docs đã viết, PostgreSQL67tests pass; real Redis1integrationtest skip vì Docker Desktop crash. Compose config/Ruff/compileall pass; chưa nginx runtime/2replica/loadtest. Xem STATUS và docs/verification/SECURITY-REDIS-2026-10-08.md; chưa nghiệm thu production.

Cập nhật sau khôi phục Docker: Engine29.1.3/WSL Running; Redis thật healthy, target12tests pass không skip, Lua race/cache/TTL/ACL đạt. Nginx -t trong image pin digest pass. Chưa smoke2API/load/publicTLS; xem biên bản cập nhật, không dùng trạng thái skip trước đó làm trạng thái cuối.

## Hoàn thiện demo local —01/12/2026
Người dùng chọn chưa có HTTPS, ưu tiên demo local. Acceptance: bundle production dùng qua server loopback5175 + ADB reverse giữ origin5173; API no-store, gzip/cache public assets, route lazy; Android lỗi tải có retry, camera permission; release HTTP/missing URL bị chặn. Không suy ra Google native/push/iOS/WiFi thật hoặc load balancing đã nghiệm thu. Hướng dẫn thủ công: [MOBILE-LOCAL-FINALIZATION](../docs/operations/MOBILE-LOCAL-FINALIZATION.md); kết quả thực tế ở STATUS.
