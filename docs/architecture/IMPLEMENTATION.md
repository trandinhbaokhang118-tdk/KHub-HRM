# Kiến trúc triển khai KHub

Hệ thống nhiều cơ sở, ba vai trò employee/owner/admin theo ADR-008 và ROLE-RULES.md. React/Vite/Tailwind gọi REST FastAPI cùng origin; SQLAlchemy + PostgreSQL giữ dữ liệu. Worker CP-SAT dùng hàng đợi PostgreSQL; Redis phục vụ giới hạn request/cache theo ADR-013, Compose có hai API replica. AI gợi ý chỉ xếp thứ tự ứng viên hợp lệ, không ghi lịch. RAG có phạm vi và trạng thái riêng theo ADR-032/STATUS.

```mermaid
flowchart LR
    U[Quản lý / Nhân viên] --> W[React · Nginx]
    W --> A[FastAPI · JWT/RBAC]
    A --> P[(PostgreSQL)]
    K[Worker · OR-Tools CP-SAT] --> P
    A --> I[AI API · dữ liệu ẩn danh]
```

```mermaid
sequenceDiagram
    participant M as Quản lý
    participant A as API
    participant D as PostgreSQL
    participant W as Worker
    M->>A: Tạo job (version, idempotency key)
    A->>D: Lock branch, chụp snapshot + input_revision
    A-->>M: 202 job_id
    W->>D: Claim SKIP LOCKED, lease và attempt
    W->>W: Solve, validate hard constraints
    W->>D: Kết quả nếu lease/attempt và input còn đúng
    M->>A: Apply job vào bản nháp
    A->>D: Lock + kiểm tra version/input + validate lại
    M->>A: Công bố
    A->>D: Validate full; supersede bản cũ; tạo active projection + audit atomic
```

## Quan hệ dữ liệu

```mermaid
erDiagram
    BRANCH ||--o{ USER : owns
    USER ||--o| EMPLOYEE : identity
    USER ||--o{ AUTH_SESSION : sessions
    EMPLOYEE ||--o{ ACCOUNT_INVITATION : invited
    USER ||--o{ ACCOUNT_INVITATION : issued
    EMPLOYEE ||--o{ EMPLOYEE_SKILL : skills
    SKILL ||--o{ EMPLOYEE_SKILL : levels
    BRANCH ||--o{ PERIOD : weeks
    PERIOD ||--o{ SHIFT : demand
    SHIFT ||--|{ REQUIREMENT : positions
    EMPLOYEE ||--o{ AVAILABILITY : available
    PERIOD ||--o{ SCHEDULE : revisions
    SCHEDULE ||--o{ ASSIGNMENT : assigns
    ASSIGNMENT ||--o| ACTIVE_ASSIGNMENT : projection
    SCHEDULE ||--o{ JOB : optimization
    EMPLOYEE ||--o{ SWAP : requester_recipient
    BRANCH ||--o{ AUDIT : history
```

## Quyết định triển khai / ADR

- ADR-001: Lock hàng branch cho thao tác thay dữ liệu nghiệp vụ; dễ chứng minh serializable theo scope một cơ sở. Phù hợp quy mô khóa luận, cần đo tải nhiều cơ sở trước mở rộng. Provider I/O chạy ngoài lock sau quota reservation.
- ADR-002: Kỳ lịch cố định tuần, bắt đầu 00:00 thứ Hai Việt Nam. Ca bắt đầu trong kỳ có thể qua đêm tới kỳ liền kề; caps chia theo ngày/tuần địa phương.
- ADR-003: Published immutable ở API; snapshot chứa đầu vào để truy vết. ActiveAssignment là projection atomic có PostgreSQL exclusion constraint chống trùng kể cả bypass service. DBA vẫn có quyền sửa dữ liệu: bảo vệ bằng quyền vận hành và backup.
- ADR-004: Sau công bố không đổi cấu trúc ca/nhu cầu; sửa phân công qua revision. Trước công bố có thể sửa/xóa ca chưa có lịch sử. Mẫu ca lưu giờ địa phương + nhu cầu, có version và CRUD; ca tạo từ mẫu sao chép dữ liệu nên template thay đổi không viết lại lịch. Chưa có drag-drop.
- ADR-005: Skills requirement là JSON mức tối thiểu, được kiểm tra scope ở API, không có FK bên trong JSON. Audit và snapshot phục vụ trace, không chứa password/provider key.
- ADR-006: Worker dùng lease 60 giây, solve tối đa 10 giây, attempt CAS chống worker cũ ghi lại. Chưa benchmark đa worker/tải lớn; không suy ra SLA từ fixture nhỏ.
- ADR-007: API JWT trong RAM frontend, refresh cookie HttpOnly/SameSite strict, Origin check, session revocation. Không localStorage token. Runtime DB role không có DDL; migration dùng owner riêng.

API executable contract ở `/api/openapi.json` trong development; production tắt OpenAPI/docs. Types frontend viết tường minh; chưa có pipeline sinh types tự động. Vận hành xem APP_README.md và docs/handover/DEPLOYMENT.md. Redis/request limits/2API replicas theo ADR-013 và docs/operations/SECURITY-REDIS-LOAD-BALANCE.md; xem biên bản kiểm chứng trước khi coi container đã chạy.

## Ownership và ba vai trò — schema0005

User.role chỉ employee/owner/admin. BranchOwnership nối owner với nhiều branches, mỗi branch một chủ. Branch có address/active; selected context là X-Branch-ID được kiểm tra trên mỗi request, không ghi branch_id tài khoản. Admin catalog/status không có nghiệp vụ mặc định. Backend row-lock branch rồi account cho mutations lịch, đọc lại quyền và membership; branch update/status audit đúng target.

Attendance/payroll/incident đã có schema và implementation; phạm vi kiểm chứng thực theo STATUS. Các sơ đồ lớp/ERD tối giản phía trên mô tả lõi lập lịch, chưa bao phủ toàn bộ bảng và các module HRM mới; không dùng làm ERD đầy đủ của bản cuối.
