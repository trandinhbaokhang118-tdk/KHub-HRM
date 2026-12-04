# Bảo vệ request và vận hành Redis/Nginx

Triển khai theo yêu cầu 08/10/2026, ADR-013 và plan25. PostgreSQL vẫn lưu dữ liệu thật; Redis chỉ chứa dữ liệu có thể dựng lại. Không thay đổi quyền employee/owner/admin hoặc cách duyệt công thực để tính lương.

## Cơ chế đã viết

- Login giữ Argon2/JWT/session revocation/MFA admin. Giới hạn mỗi account hoặc token 10 lần/phút, tổng endpoint auth 60 lần/phút/IP, API 240 lần/phút/IP. Lua dùng thời gian Redis và thực thi atomic để mọi replica chia sẻ hạn mức. Trả 429 + Retry-After; production hoặc REDIS_REQUIRED=true trả 503 nếu Redis lỗi. Không khóa tài khoản vĩnh viễn. Argon2 verify tối đa 4 đồng thời/process; API container giới hạn 128 request đồng thời.
- SQLAlchemy bound parameters giữ nguyên. Validation chặn control characters, field thừa và độ dài; không cấm dấu nháy hoặc từ khóa SQL trong tên hợp lệ. Password không tự trim. React render văn bản bằng escaping mặc định; không có dangerouslySetInnerHTML trong source đã rà. CSP/Nginx là lớp bổ sung, không thay thế escaping và quyền backend. Không chạy input của người dùng thành SQL, HTML hoặc mã lệnh.
- Guard giới hạn body thực 1.000.000 bytes kể cả streaming/header nói sai, nhận body tối đa 10s; chỉ nhận JSON khi có body, query 4096 bytes, path 2048 ký tự, header tổng 32768 bytes/mỗi value 8192 bytes/tối đa 100 headers. Trả lỗi có no-store/nosniff và CORS chỉ origin cấu hình. Upload multipart tương lai cần endpoint/policy riêng.
- Cache GET skills và shift templates 60s, payload tối đa 128KiB; key gồm branch/revision/kind. Actor và quyền manager kiểm tra DB trước hit; thu hồi quyền có hiệu lực ngay. Không cache session, token, nhân viên, lương, công, phê duyệt hoặc quyết định solver. Template create/update/delete tăng branch revision cùng transaction; lỗi rollback không tăng revision. Cache lỗi/corrupt fallback DB. Thay template cũng khiến input revision của lịch cũ cần kiểm tra lại.
- Redis image pin digest; mạng Docker riêng, không publish port, ACL chỉ app/key khub:* và lệnh cần thiết. Password hash trong tmpfs ACL; không cho CONFIG/FLUSH/KEYS. Giới hạn 128MiB/noeviction, container 256MiB; timeout kết nối/read 300ms và không retry. Redis không lưu bền: restart làm mất cache/hạn mức ngắn hạn. Bộ nhớ đầy khiến limiter fail closed, cần giám sát.
- Compose tạo 2 replica API. Nginx least_conn, dynamic Docker DNS, keepalive; không replay request sang replica khác khi lỗi. DB pool mỗi process 5+5; 2API + worker có thể dùng 30 connections, migration tối đa thêm10 lúc khởi tạo. Đây là ngân sách cấu hình, chưa phải benchmark. Nginx áp dụng giới hạn request/kết nối/body/time; tài sản có hash cache immutable.

## Cấu hình và chạy

Tạo REDIS_PASSWORD ngẫu nhiên ít nhất32 ký tự trong `.env` bị ignore; không gửi vào chat. Dùng `.env.example` làm danh sách biến, giữ nguyên JWT/MFA key đã cấp. Compose override REDIS_URL thành redis://redis:6379/0, bật required và chỉ tin IP web /32. Khi chạy API native một process mà chưa có Redis, REDIS_URL để trống, REDIS_REQUIRED=false là fallback development; không phải Redis thật.

Production cần APP_ENV=production, APP_ORIGIN=https://tên-miền, ALLOWED_HOSTS=tên-miền,localhost,127.0.0.1; localhost cần cho healthcheck. Điều chỉnh PRIVATE_SUBNET/WEB_PRIVATE_IP nếu trùng mạng máy; giá trị proxy trusted phải là đúng web /32. Không tin toàn internet hoặc X-Forwarded-For tùy ý. Nếu đặt thêm TLS proxy/CDN, cấu hình real IP theo đúng proxy tin cậy trước khi nghiệm thu; Nginx hiện dùng remote_addr và ghi đè header gửi API. Nếu thiếu bước này, nhiều người dùng có thể chung hạn mức tại IP proxy.

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose exec web nginx -t
docker compose ps
```

DB/Redis/API không có port host; web chỉ localhost:8080, chờ lớp TLS/edge triển khai. Không dùng docker compose config không có --quiet để chia sẻ vì output chứa secret đã nội suy. Không seed production. Không đổi REDIS_PASSWORD khi container cũ đang chạy mà chưa lập kế hoạch restart Redis/API đồng bộ.

Kiểm thử Redis riêng: `scripts/test-security-redis.ps1 -TestDatabaseUrl <URL DB tên kết thúc _test>`. Script tạo project Docker riêng, mở Redis test chỉ127.0.0.1:16379, secret tạm trong `.run` bị ignore, chạy test trên PostgreSQL test và dọn container riêng. Không áp dụng lên Redis production. DB test bị truncate bởi fixture.

## Giới hạn và nghiệm thu

Chưa thể cam kết chống DDoS100%: traffic làm nghẽn đường truyền cần bảo vệ tại hosting/CDN-WAF. Load balance 2API không giải quyết điểm lỗi đơn Redis/DB/Nginx, không tăng quota AI hoặc tự tăng khả năng PostgreSQL. Cần HTTPS, edge protection, alert Redis memory/latency/rejected calls, API429/503/latency, DB pool và load test/UAT thật trước bàn giao. Chưa đo throughput/hit rate hoặc vận hành public.

Kết quả thực nằm trong `docs/verification/SECURITY-REDIS-2026-10-08.md`; cấu hình viết xong không đồng nghĩa container đã chạy. Nguồn thiết kế: [OWASP SQL injection](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html), [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html), [Redis limiter](https://redis.io/docs/latest/develop/use-cases/rate-limiter/), [Redis ACL](https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/), [Nginx upstream](https://nginx.org/en/docs/http/ngx_http_upstream_module.html).
# Timeout database và frontend — 12/10/2026

Local .env tách DATABASE_URL dùng khub_app và MIGRATION_DATABASE_URL có DDL. scripts/run-local.ps1 -Migrate chỉ dùng URL migration trong bước Alembic, sau đó khôi phục runtime và bỏ credential migration khỏi environment của API. Compose API/worker ghi đè MIGRATION_DATABASE_URL rỗng. Production API từ chối khởi động nếu role có superuser/createdb/createrole/CREATE public hoặc quyền ghi alembic_version.

Mỗi connection runtime có DB_STATEMENT_TIMEOUT_MS=30000, DB_LOCK_TIMEOUT_MS=5000 và DB_IDLE_TRANSACTION_TIMEOUT_MS=60000. Khởi động lại API/worker để áp dụng lên pool. Không thay cấu hình PostgreSQL toàn máy hay quyền role. Lock timeout phải nhỏ hơn hoặc bằng statement timeout; các giá trị zero bị từ chối.

SQL timeout/connection error/pool exhaustion trả503/Retry-After5, transaction rollback. Tải lại trạng thái trước thử lại mutation;503 hoặc client timeout không đảm bảo request chưa commit. Frontend không tự replay do timeout/429; giữ idempotency key của nghiệp vụ hỗ trợ retry. Client API timeout30s/refresh15s;429 có số giây chờ từ server.


## Hardening input và mật khẩu —04/12/2026
Runtime HTTP dùng hash_password/verify_password chung BoundedSemaphore(4) mỗi process. Khi hết slot trả503/Retry-After1, không giảm tham số Argon2; luôn trả slot trong finally kể cả hashing lỗi. Với2API singleworker tối đa8tácvụ Argon2, cần tính lại ngân sách nếu tăng worker/replica; đây không phải giới hạn toàn cluster. Bootstrap/seed không phải request HTTP.
Các search nhân viên/catalog/quản lý/organization/payroll/KPI/voucher dùng SQLAlchemy icontains(autoescape=True), không dùng ký tự nhập làm wildcard. Scope/quyền/pagination giữ nguyên. Các search đã autoescape hoặc escape đủ không đổi.
Đăng ký owner không trả email tồn tại trước kiểm OTP; vẫn gửi mã thật/cooldown/hạn mức và kiểm trùng sau mã đúng, không tạo account trùng hay đăng nhập account cũ. Email test dùng SMTP fixture. Không gọi các sửa này là nghiệm thu chống DDoS production.
