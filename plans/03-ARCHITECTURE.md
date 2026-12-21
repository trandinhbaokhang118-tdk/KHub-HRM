# Kiến trúc hệ thống

## Thiết kế đề xuất

```mermaid
flowchart LR
    U[Trình duyệt React Vite Tailwind] --> N[Reverse proxy cùng origin]
    N --> A[FastAPI REST API]
    A --> V[Domain validation và RBAC]
    V --> P[(PostgreSQL)]
    W[Worker OR-Tools] --> P
    A --> L[AI provider adapter]
    K[RAG module tùy chọn] --> P
    A --> K
    K --> L
```

Triển khai ba thành phần ứng dụng: frontend/proxy, API, worker; cùng PostgreSQL. Worker dùng bảng job với claim nguyên tử và lease/heartbeat, không cần Redis/Celery trong quy mô khóa luận. API trả job ID, frontend polling có backoff; không giữ request HTTP chờ solver.

Các module nghiệp vụ: auth, employees, skills, availability, shifts, schedules, swaps, reports, ai, notifications, audit. RAG tách module optional. API layer xử lý HTTP/Pydantic; service giữ use case/transaction; repository thực hiện query; domain giữ rule dùng chung; optimizer nhận dữ liệu thuần để dễ benchmark.

## Trách nhiệm AI

AI provider adapter giới hạn timeout, ngân sách token, retry có giới hạn và structured response. Chỉ gửi mã ứng viên giả danh, kỹ năng liên quan, khoảng rảnh cần thiết và số giờ tổng hợp; không gửi email/số điện thoại. Backend xác minh ID, tính hợp lệ và nguồn lý do trước trả UI. LLM không kết nối trực tiếp DB, không có tool ghi lịch.

Fallback deterministic đảm bảo UI vẫn có gợi ý khi API hết quota/mất mạng. Nếu chỉ chạy fallback thì ghi rõ AI offline, không trình bày là đã thử nghiệm API thật. T07 phải có ít nhất một bài smoke test API thật khi có key và ngân sách.

## Dữ liệu, transaction và tác vụ

- SQLAlchemy + Alembic quản lý schema. Không dùng `create_all()` làm cơ chế triển khai thật.
- Mọi mutation cần kiểm tra branch/actor; transaction gom dữ liệu chính, audit và notification.
- Lịch phiên bản chứa assignment riêng; bản published cũ giữ để truy vết. Bảng active assignment projection đại diện đúng lịch hiện hành để chống overlap ở DB, cập nhật cùng transaction công bố.
- Job lưu input snapshot/hash, config, seed, policy version, owner, timestamps, solver status, objective/bound, lỗi và output. Worker crash: lease hết hạn cho phép retry hữu hạn; output chưa commit không được áp dụng.
- Worker phải kiểm tra job còn hiệu lực trước ghi output; apply result là thao tác quản lý riêng, kiểm tra lại draft version và dữ liệu hiện hành.

## Xác thực và vận hành

Thiết kế access JWT ngắn hạn lưu bộ nhớ frontend; refresh token xoay vòng trong cookie HttpOnly/Secure khi chạy HTTPS, lưu hash phiên ở DB. JWT có `sub`, `exp`, `iss`, `aud`, session ID; backend kiểm tra phiên còn active trên request cần bảo vệ. Logout/đổi mật khẩu/khóa tài khoản thu hồi phiên theo policy. Kiểm tra Origin/CSRF cho endpoint dùng cookie; CORS allowlist. Local dev cấu hình cookie riêng được ghi rõ.

Password hash dùng thư viện hỗ trợ Argon2 theo tài liệu FastAPI, không tự viết crypto. Rate limit login/API AI, secret nằm `.env` ngoài Git, logs không chứa token/password hoặc toàn prompt dữ liệu nhân viên.

Docker Compose có healthcheck, readiness, volume DB; API/worker chạy non-root nếu image cho phép. Migration là bước riêng có log, không cho nhiều container đồng thời migrate. Bản backup có hướng dẫn restore và thử restore trước bàn giao. Không cần cloud trả phí để nghiệm thu; demo local đầy đủ.

## ADR cần ghi ở T01

ADR-001 monolith + worker PostgreSQL; ADR-002 hai vai trò và một cơ sở MVP; ADR-003 lifecycle lịch + active projection; ADR-004 cách lưu session/JWT; ADR-005 AI adapter/fallback; ADR-006 RAG feature flag và pgvector nếu bật. Mỗi ADR ghi vấn đề, lựa chọn, lý do, hệ quả, ngày và trạng thái. Không xem đề xuất là quyết định đã được khảo sát.

## ADR bổ sung

[ADR-007: đăng ký bằng mã mời](../docs/architecture/ADR-007-INVITED-REGISTRATION.md) triển khai signup gắn với hồ sơ nhân viên hiện hữu, giữ một cơ sở/hai vai trò.

### Khôi phục nhiều tab trên cùng trình duyệt
Khi mở trang, frontend gửi X-KHub-Resume cùng yêu cầu làm mới. Backend kiểm tra cookie hiện hành, thời hạn, thu hồi và tài khoản dưới khóa như trước. Trong 120 giây kể từ lần phát cookie, các tab có thể lấy lại cùng access JWT với mốc hết hạn ban đầu. Dấu thời gian là một phần của cookie được đối chiếu toàn bộ với hash trong cơ sở dữ liệu. Cookie cũ chưa có dấu thời gian đi qua luồng xoay bình thường. Khi access JWT hết hạn, luồng refresh thông thường vẫn xoay cookie. Phiên có hạn cố định 7 ngày, không gia hạn theo lần mở tab.
