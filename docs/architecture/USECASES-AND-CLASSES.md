# Use cases và cấu trúc lớp

```mermaid
flowchart LR
    M[Quản lý] --> A[Đăng nhập / đăng xuất / đổi mật khẩu]
    E[Nhân viên] --> A
    M --> B[Nhân viên / kỹ năng / policy]
    M --> C[Mẫu ca / tuần / ca / nhu cầu]
    E --> D[Khai báo rảnh / đăng ký mong muốn]
    M --> F[Draft / gán / validate / publish revision]
    M --> G[AI gợi ý hợp lệ / fallback]
    M --> H[OR-Tools job / preview / apply]
    E --> I[Xem lịch published của mình]
    E --> J[Gửi / nhận / đồng ý / từ chối / hủy đổi ca]
    M --> K[Duyệt đổi ca / validate atomic]
    J --> K
    M --> L[Báo cáo toàn cơ sở / audit]
    E --> N[Báo cáo của mình / thông báo]
```

```mermaid
classDiagram
    class Branch { +id +name +revision +rest_minutes +daily_minutes +demo }
    class User { +id +branch_id +login +role +active +password_hash }
    class Employee { +id +user_id +code +name +active +weekly_minutes +target_minutes +version }
    class Period { +id +branch_id +start_at +end_at +deadline +registration_open }
    class ShiftTemplate { +id +branch_id +name +start_minute +end_minute +requirements +version }
    class Shift { +id +period_id +label +start_at +end_at +version }
    class Requirement { +id +shift_id +label +headcount +skills }
    class Schedule { +id +period_id +revision +version +state +input_revision +publication_snapshot }
    class Assignment { +id +schedule_id +employee_id +shift_id +requirement_id +locked }
    class Job { +id +schedule_id +input_revision +schedule_version +snapshot +result +status +lease_until +attempts }
    class Swap { +id +requester_id +recipient_id +source_id +target_id +status +version }
    Branch "1" --> "*" User
    User "1" --> "0..1" Employee
    Branch "1" --> "*" Period
    Branch "1" --> "*" ShiftTemplate
    Period "1" --> "*" Shift
    Shift "1" --> "*" Requirement
    Period "1" --> "*" Schedule
    Schedule "1" --> "*" Assignment
    Schedule "1" --> "*" Job
    Employee "1" --> "*" Assignment
    Employee "1" --> "*" Swap
```

Các lớp ORM thuộc `backend/app/models.py`; nghiệp vụ nằm `domain.py`/`services.py`, không gán methods giả vào entity. API `/api/v1` làm actor/scoped access trước service. Bảng phụ AuthSession,EmployeeSkill,Availability,Registration,ActiveAssignment,Notification,Audit,Idempotency,AIUsage xem ERD và migrations.

## Trạng thái

Schedule: draft→published→superseded; published không mutate assignments, thay đổi tạo schedule revision mới. Swap: awaiting_recipient→awaiting_manager→approved; có rejected/cancelled/expired, actor và current published guards. Job: queued→running→completed/failed/stale; completed có solver_status riêng, apply dùng version/snapshot guard.

Sequence tối ưu/công bố và ERD: IMPLEMENTATION.md. SQL schema frozen0001 và migrations0002/0003 là nguồn structure thực thi; sơ đồ phục vụ giải thích, không tự thay schema.
