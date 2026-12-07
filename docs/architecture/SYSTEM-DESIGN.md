# Thiết kế chi tiết KHub HRM

**Hệ thống quản lý nhân viên cho các cơ sở kinh doanh đồ ăn – thức uống**

Đối chiếu mã nguồn tại `6b38e1a` ngày 06/12/2026. Phụ lục liệt kê bảng và cột từ model SQLAlchemy. Các sơ đồ và đường dẫn API mô tả bản mã nguồn này. Việc một môi trường đã chạy migration nào, đã thử thiết bị nào hoặc đã nghiệm thu đến đâu được ghi riêng trong [sổ trạng thái dự án](../../plans/STATUS.md).

| Cần tìm | Mục tra cứu |
|---|---|
| Thành phần nào chạy, đọc mã từ đâu? | [Kiến trúc và thư mục](#kien-truc) |
| Ai được làm gì tại cơ sở nào? | [Vai trò và phạm vi](#phan-quyen) |
| Dữ liệu liên kết và được bảo vệ thế nào? | [Mô hình dữ liệu](#du-lieu) · [Danh mục bảng, cột và khóa](#tu-dien) |
| Từ một nút trên màn hình, gọi API nào? | [Backend và hợp đồng API](#backend) · [Frontend và bản đồ màn hình](#frontend) |
| Từ đăng ký ca tới công bố lịch, rồi từ giờ thực tới tiền lương? | [Luồng nghiệp vụ xuyên suốt](#nghiep-vu) |
| AI nhận dữ liệu gì, làm gì khi mất dịch vụ? | [Tối ưu và AI](#toi-uu) |
| Kiểm tra thiết kế bằng cách nào? | [Kiểm chứng và giới hạn](#kiem-chung) |

<a id="kien-truc"></a>

## 1. Kiến trúc và thư mục

KHub tổ chức nghiệp vụ trong một ứng dụng FastAPI dùng chung PostgreSQL. Trình duyệt và ứng dụng nhân viên gửi yêu cầu qua HTTP. Những việc kéo dài như giải bài toán phân công chạy trong tiến trình worker riêng. Nhờ đó người quản lý có thể đóng màn hình tối ưu rồi quay lại xem kết quả theo mã tác vụ.

```mermaid
flowchart LR
    UI["Giao diện React · web / PWA / Capacitor"] --> WEB["Nginx · tệp tĩnh và proxy"]
    WEB --> API["FastAPI · /api/v1"]
    API --> PG[("PostgreSQL · dữ liệu HRM và bảng jobs")]
    API --> REDIS[("Redis · giới hạn tần suất và cache")]
    WORKER["Worker · OR-Tools và tác vụ nền"] --> PG
    MIG["Alembic · tiến trình migrate"] --> PG
    API --> AI["Dịch vụ gợi ý ứng viên khi được cấu hình"]
    API --> GUIDE["Hỏi đáp · kho hướng dẫn KHub"]
```

| Vị trí thực trong repo | Trách nhiệm |
|---|---|
| [compose.yaml](../../compose.yaml), [infra/nginx.conf](../../infra/nginx.conf) | Compose chính khai báo `web`, `api`, `worker`, `migrate`, `db`, `redis` và hai bản sao API. PostgreSQL lưu dữ liệu trên volume. API đợi migration hoàn tất và Redis sẵn sàng. |
| [backend/app/main.py](../../backend/app/main.py), [db.py](../../backend/app/db.py) | Đăng ký router, middleware, xử lý lỗi và health check. SQLAlchemy quản lý pool và session. Dependency `get_db` commit cuối thao tác thành công và rollback khi gặp exception. |
| [backend/app/models.py](../../backend/app/models.py), [backend/migrations/versions](../../backend/migrations/versions) | Model khai báo bảng, cột và quan hệ. Migration chứa thêm DDL đặc thù PostgreSQL như exclusion constraint và trigger bảo vệ lịch sử. Chuỗi migration trong bản đối chiếu đến `0072_support_feedback.py`. Một số model quản trị nằm ngay trong module quản trị. |
| [backend/app/api.py](../../backend/app/api.py), [schemas.py](../../backend/app/schemas.py), [services.py](../../backend/app/services.py) | API lõi cho tài khoản và lịch, hợp đồng dữ liệu Pydantic và các hàm nghiệp vụ dùng chung. Mỗi module mở rộng như `payroll.py`, `incidents.py` hoặc `contracts.py` có router riêng. Mã truy vấn SQLAlchemy nằm trong router và service tương ứng. |
| [domain.py](../../backend/app/domain.py), [optimizer.py](../../backend/app/optimizer.py), [worker.py](../../backend/app/worker.py) | Luật thời gian và kiểm tra phân công, mô hình CP-SAT, nhận việc từ PostgreSQL. Worker còn xử lý quy tắc giao việc, nhắc hạn, email, push và dọn dữ liệu hết hạn theo cấu hình. |
| [frontend/src/main.tsx](../../frontend/src/main.tsx), [App.tsx](../../frontend/src/App.tsx) | Điểm vào React/Vite, nhà cung cấp trạng thái truy vấn, React Router, cổng đăng nhập và khung trang theo vai trò. |
| [frontend/src/pages](../../frontend/src/pages), [admin](../../frontend/src/admin), [components.tsx](../../frontend/src/components.tsx) | Màn hình nghiệp vụ, không gian quản trị riêng và component dùng chung. Các file CSS nằm cùng mã giao diện. Dự án sử dụng TailwindCSS qua Vite cùng CSS theo màn hình. |
| [api.ts](../../frontend/src/api.ts), [types.ts](../../frontend/src/types.ts), [workspace.ts](../../frontend/src/workspace.ts) | Gọi HTTP, quản lý phiên ở phía trình duyệt, kiểu TypeScript và ngữ cảnh đang làm việc. [Cấu hình Capacitor](../../frontend/capacitor.config.ts) kết nối giao diện với nền tảng di động. |

<a id="phan-quyen"></a>

## 2. Vai trò và phạm vi dữ liệu

| Tác nhân | Quyền trong nghiệp vụ | Ví dụ ranh giới |
|---|---|---|
| Nhân viên · `employee` | Khai báo rảnh, đăng ký ca, xem lịch đã công bố, chấm công, theo dõi công và phiếu lương của mình, giải trình sự cố liên quan. | Truy cập lịch chung chỉ nhận phần dữ liệu được phép chia sẻ. Hồ sơ riêng và phiếu lương của đồng nghiệp cần được bảo vệ ở API. |
| Nhân viên được ủy quyền | Vẫn mang vai trò `employee`. Grant cấp từng thao tác tại cơ sở hoặc bộ phận, chẳng hạn `attendance.review` hoặc `schedule.optimize`. | Quyền duyệt công của một bộ phận chỉ áp dụng với đối tượng trong bộ phận đó. Quyền xem lịch và quyền công bố lịch được xét riêng. Người tham gia yêu cầu phải có người duyệt độc lập. |
| Chủ cơ sở · `owner` | Quản lý các chi nhánh mình sở hữu, cấp grant, nhân sự, lịch, chính sách công/lương, hợp đồng và xử lý sự cố. | Khi chuyển từ chi nhánh A sang B, API kiểm tra lại quan hệ sở hữu trước khi trả dữ liệu B. Quyền tài chính có các endpoint dành riêng cho chủ cơ sở. |
| Quản trị nền tảng · `admin` | Quản lý metadata tài khoản/cơ sở, quyền nền tảng, cài đặt, doanh thu dịch vụ và tác vụ sao lưu qua cổng quản trị. Có ngoại lệ đọc danh sách đăng ký ca theo cơ sở. | Vai trò admin chịu cổng MFA theo cấu hình quản trị. API nghiệp vụ vẫn bảo vệ hồ sơ lương, hợp đồng, dữ liệu sinh trắc và quyền ghi lịch. |

`users.branch_id` ghi cơ sở gốc của tài khoản. `branch_ownerships` ghi chủ của từng cơ sở. `branch_access_grants` nối tài khoản với `branch_access_roles` và có thể giới hạn qua `department_id`. Quyền hiệu lực được tính riêng cho mỗi thao tác. Danh mục chức vụ có thể liên kết mẫu quyền, còn việc cấp mẫu cho người cụ thể cần một grant.

Một request có thể gửi `X-Branch-ID` để chọn ngữ cảnh. Backend kiểm tra JWT, phiên trong DB, tài khoản, chi nhánh, quyền thao tác và bản ghi đích. Với một requirement, đường kiểm tra là `requirements.shift_id → shifts.period_id → periods.branch_id`. Khi thay đổi lịch, `lock_branch` khóa hàng cơ sở rồi đọc lại phiên và quyền để xử lý trường hợp quyền vừa bị thu hồi. [Quy tắc quyền](ROLE-RULES.md) · [Bộ giải quyền](../../backend/app/authorization.py) · [Kiểm tra phạm vi và khóa](../../backend/app/services.py)

<a id="du-lieu"></a>

## 3. Thiết kế cơ sở dữ liệu

Các bảng có định danh kế thừa `Identity` dùng UUID dạng chuỗi 36 ký tự. Một số bảng liên kết dùng khóa ghép. Khoảng thời gian dùng UTC với quy ước nửa mở `[start_at, end_at)`. Ngày, tuần, tháng hiển thị và tính nghiệp vụ theo `Asia/Ho_Chi_Minh`. Phân công tính theo phút, công hưởng lương tính theo giây và số tiền ghi nhận bằng đồng Việt Nam.

### 3.1 Nhân sự và lịch làm việc

```mermaid
erDiagram
    organizations o|--o{ branches : gom
    branches ||--o{ employees : quan_ly
    users o|--o| employees : dang_nhap
    employees ||--o{ employee_skills : co
    skills ||--o{ employee_skills : dinh_nghia
    branches ||--o{ periods : mo_ky
    periods ||--o{ availability : thu_nhan
    employees ||--o{ availability : khai_bao
    periods ||--o{ shifts : gom_ca
    shifts ||--o{ requirements : can_nguoi
    shifts ||--o{ registrations : nhan_dang_ky
    employees ||--o{ registrations : chon_ca
    periods ||--o{ schedules : co_phien_ban
    schedules ||--o{ assignments : phan_cong
    requirements ||--o{ assignments : duoc_lap
    employees ||--o{ assignments : nhan_ca
    assignments ||--o| active_assignments : co_hieu_luc
```

| Thực thể | Quyết định thiết kế và tác dụng |
|---|---|
| Nhân viên và kỹ năng | `employees.user_id` có thể trống để tạo hồ sơ trước khi mời đăng nhập. Mã nhân viên duy nhất theo `(branch_id, code)`. Khóa ghép `employee_skills(employee_id, skill_id)` lưu một mức kỹ năng 1–5. |
| Kỳ, ca và nhu cầu | `periods` duy nhất theo `(branch_id, start_at)` và có hạn đăng ký. Một ca có giờ đầu/cuối cụ thể. Mỗi hàng `requirements` thuộc một ca, chứa số người cần và bản đồ JSONB từ mã kỹ năng tới mức tối thiểu. Một người đa kỹ năng chỉ lấp một vị trí trong ca. |
| Rảnh và nguyện vọng | `availability` lưu khoảng giờ rảnh theo người và kỳ. Một hàng `registrations` là cặp người–ca, dùng khóa chính ghép để ngăn đăng ký trùng. Người quản lý hoặc solver phân công riêng vào `assignments`. |
| Bản lịch | `schedules.revision` phân biệt các bản trong cùng kỳ. `version` phát hiện hai thao tác cùng sửa một bản. `input_revision` lưu phiên bản dữ liệu đầu vào. `publication_snapshot` lưu dữ liệu dùng khi công bố. |
| Bản đang hiệu lực | `assignments` duy nhất theo `(schedule_id, employee_id, shift_id)`. Khi công bố, `active_assignments` chứa đúng tập phân công hiệu lực của kỳ. PostgreSQL chặn hai khoảng giao nhau của cùng nhân viên bằng GiST trên `employee_id` và `tstzrange(start_at,end_at,'[)')`. |

Hai ca chạm nhau tại 14:00 có thể vượt qua kiểm tra giao khoảng và vẫn bị từ chối vì thiếu giờ nghỉ. Khoảng nghỉ tối thiểu, kỹ năng, giới hạn giờ và số lượng vị trí phải do luật nghiệp vụ kiểm tra. [Schema PostgreSQL ban đầu](../../backend/migrations/versions/0001_schema.sql) · [Luật phân công](../../backend/app/domain.py)

### 3.2 Chấm công và lương

```mermaid
erDiagram
    assignments ||--o{ attendance_sessions : can_cu_ca
    attendance_sessions ||--o{ attendance_events : ghi_nhan
    work_corrections o|--o| attendance_sessions : de_nghi_cong
    work_corrections ||--o{ work_decisions : quyet_dinh
    work_corrections ||--o| approved_work : duyet_cuoi
    employees ||--o{ approved_work : gio_thuc
    employees ||--o{ wage_rates : don_gia
    employees ||--o{ payrolls : phieu_thang
    payrolls ||--o{ payroll_payments : ghi_nhan_tra
    payroll_payments ||--o| payroll_payment_reversals : dao_chung_tu
```

Quan hệ giữa công và phiếu lương là quan hệ **tính toán**. Backend chọn các hàng `approved_work` giao tháng, tách theo ngày, rồi lưu mã nguồn công và đơn giá vào `payrolls.snapshot`. Sơ đồ chỉ vẽ quan hệ khóa ngoại. Khi tra một khoản lương, đọc ngày trong snapshot, truy `sources` về công đã duyệt, rồi theo `correction_id` tới đề nghị gốc và quyết định duyệt.

| Dữ liệu | Điều kiện toàn vẹn |
|---|---|
| Sự kiện vào/ra | `attendance_challenges` gắn phiên đăng nhập, mục đích và thời hạn. `attendance_events.server_time` ghi thời gian phía máy chủ. Index có điều kiện chỉ cho một `attendance_sessions` ở trạng thái `open` trên mỗi tài khoản. |
| Công được duyệt | Một `work_corrections` sinh tối đa một `approved_work`. Giờ kết thúc phải sau giờ bắt đầu. Khoảng nghỉ nếu có phải nằm trong khoảng công. Exclusion constraint chặn công đã duyệt trùng giờ cho cùng người. [Migration công thực](../../backend/migrations/versions/0014_approved_work.py) |
| Đơn giá và phiếu lương | `wage_rates` duy nhất theo người và ngày hiệu lực, dùng một trong hai trường `hourly_vnd`, `monthly_vnd`. `payrolls` duy nhất theo `(employee_id, month)`, có hai trạng thái `draft` và `approved`. Trigger bảo vệ phiếu đã chốt. [Migration lương](../../backend/migrations/versions/0015_payroll.py) |
| Chứng từ trả lương | `payroll_payments.payroll_id` trỏ thẳng tới phiếu lương. Khóa duy nhất theo phiếu và khóa chống lặp bảo vệ khi gửi lại yêu cầu. Khoản đã đảo có hàng trong `payroll_payment_reversals`. API tính `paid_vnd` từ chứng từ còn hiệu lực và `remaining_vnd = total_vnd − paid_vnd`. |

### 3.3 Các nhóm dữ liệu liên quan

| Nhóm | Bảng có vai trò trung tâm | Cách dùng |
|---|---|---|
| Hồ sơ và tuyển dụng | `recruitment_posts`, `candidates`, `candidate_events`, `profile_requests` | Tuyển thành công liên kết ứng viên với hồ sơ nhân viên. Việc cấp tài khoản thực hiện qua luồng mời. Thay đổi hồ sơ có yêu cầu và lịch sử riêng. |
| Hợp đồng và tài liệu | `employment_contracts`, `contract_revisions`, `private_files`, `signed_contract_pdfs` | Hợp đồng giữ con trỏ đến bản phát hành. Nội dung từng revision, tệp đính kèm và PDF ký có đường đọc được kiểm tra quyền. |
| Nghỉ phép và phê duyệt | `leave_requests`, `approval_definitions`, `approval_cases`, `approval_case_events` | Quy trình có phiên bản. Mỗi hồ sơ giữ các bước và người duyệt hiện tại. Quyết định trung gian chưa tạo công hoặc công bố lịch. |
| Công việc và truyền thông | `staff_tasks`, `task_rules`, `task_occurrences`, `internal_revisions`, `internal_reads`, `staff_messages` | Tách quy tắc giao việc lặp khỏi lần chạy. Bản tin phát hành và xác nhận đọc gắn đúng revision. Hội thoại kiểm tra thành viên. |
| Tài chính và thiệt hại | `incidents`, `incident_events`, `incident_collections`, `payroll_vouchers` | Phân biệt giá trị ước tính, đã xác minh và mức đề xuất/thỏa thuận. Khoản thu trực tiếp và chứng từ điều chỉnh lương đi qua thao tác có chủ đích và kiểm tra số tiền. |
| Quản trị và thuê bao | `platform_settings`, `admin_backup_jobs`, `platform_service_receipts`, `subscription_orders`, `branch_subscriptions` | Cài đặt hệ thống, sao lưu, doanh thu dịch vụ và thời hạn gói có nguồn dữ liệu riêng. Số tiền dịch vụ tách khỏi bảng lương nhân viên. |

<a id="backend"></a>

## 4. Backend FastAPI và hợp đồng API

Các endpoint nghiệp vụ bên dưới có tiền tố `/api/v1`. Trình tự xử lý điển hình là **router → kiểm tra phiên và quyền → kiểm tra đối tượng → service hoặc truy vấn SQLAlchemy → transaction PostgreSQL → phản hồi**. Với truy vấn danh sách, backend phải áp phạm vi trước khi đếm và phân trang. Với thao tác thay đổi lịch, server kiểm tra lại phiên bản và ràng buộc sau khi lấy khóa.

| Thao tác | Endpoint | Đầu vào hoặc kết quả đáng chú ý |
|---|---|---|
| Khôi phục ngữ cảnh | `POST /auth/refresh`, `GET /me` | Cookie refresh đổi lấy access token. `/me` trả vai trò, cơ sở, `permissions`, `permission_scopes` để dựng màn hình. |
| Lấy nhân viên | `GET /employees` | Phản hồi có `items`, `total`, `page`. Một số API khác, chẳng hạn `GET /periods`, trả mảng trực tiếp. Kiểu client ứng với từng endpoint. |
| Lưu rảnh và đăng ký | `PUT /periods/{pid}/availability/me`, `POST /shifts/{sid}/registrations/me` | Backend suy ra người thao tác từ phiên, kiểm tra kỳ và hạn đăng ký. QR đăng ký do `GET /periods/{pid}/registration-qr` tạo, trỏ tới trang khai báo rảnh. |
| Gán thủ công | `POST /schedules/{sid}/assignments` | Gửi `version`, `employee_id`, `requirement_id`, tùy chọn `locked`. Ca được xác định qua requirement. |
| Kiểm tra và công bố | `POST /schedules/{sid}/validate`, `POST /schedules/{sid}/publish` | Công bố nhận `version`, `input_revision` và header `Idempotency-Key`. Server kiểm toàn bộ nhu cầu trước khi ghi. |
| Tối ưu | `POST /schedules/{sid}/optimization-jobs`, `GET /optimization-jobs/{jid}`, `POST /optimization-jobs/{jid}/apply` | Gửi version nháp và chế độ `diagnostic`. Tạo job trả HTTP 202 kèm `id` và `status`. Áp dụng là một request ghi riêng. |
| Đổi ca | `POST /swap-requests`, `POST /swap-requests/{rid}/{action}` | Hai ID phân công, lý do và hành động theo vai trò. Người nhận đồng ý trước bước duyệt của quản lý độc lập. |
| Duyệt công | `POST /attendance/corrections/{cid}/{action}`, `GET /attendance/work` | Duyệt theo version và luồng phê duyệt. API đọc công tổng hợp chọn công đã duyệt trong phạm vi và khoảng thời gian yêu cầu. |
| Lương | `POST /payroll/preview`, `POST /payroll/generate`, `POST /payroll/{pid}/approve`, `POST /payroll/{pid}/payments` | Preview trả snapshot và fingerprint. Bước tạo/chốt kiểm dữ liệu hiện tại. Ghi nhận thanh toán có khóa chống lặp. |
| Sự cố | `POST /incidents`, `POST /incidents/{iid}/actions/{action}`, `POST /incidents/{iid}/collections` | Mỗi quyết định kiểm actor và version. Khoản thu yêu cầu hồ sơ đã giải quyết, có chứng từ và kiểm phần còn được thu. |

**Ví dụ hợp đồng công bố.** Giả sử quản lý đang xem nháp có `version = 4` và dữ liệu cơ sở có `revision = 12`. Client gửi JSON dưới đây cùng một `Idempotency-Key` dành cho lần xác nhận. Đây là giá trị minh họa.

```json
{"version": 4, "input_revision": 12}
```

Nếu một quản lý khác vừa đổi đăng ký hoặc sửa nháp làm lệch phiên bản, backend trả HTTP 409. Giao diện tải lại phiên bản hiện hành trước khi gửi quyết định mới. Nếu chỉ mất phản hồi sau khi công bố thành công, gửi lại cùng khóa và cùng nội dung cho phép server trả lại kết quả đã lưu. Dùng lại khóa cho nội dung khác trả 409. [Router lịch](../../backend/app/api.py) · [Schema đầu vào](../../backend/app/schemas.py)

Các lỗi được phân biệt để giao diện xử lý đúng. HTTP 401 dùng cho phiên hết hạn, 403 cho quyền, 404 cho đối tượng không thấy trong phạm vi, 422 cho dữ liệu sai, 429 cho giới hạn tần suất và 503 cho dịch vụ tạm gián đoạn. Lỗi Pydantic có `field_errors` với tên trường và thông báo. Middleware gắn `X-Request-ID` để đối chiếu log. Các hành động tài khoản hoặc email thuộc chính sách riêng tư trả 428 khi thiếu xác nhận phiên bản hiện hành. [Xử lý lỗi HTTP](../../backend/app/main.py) · [Xác nhận chính sách](../../backend/app/privacy.py)

<a id="frontend"></a>

## 5. Frontend React và bản đồ màn hình

Khi mở lại trang, frontend thử refresh phiên rồi truy vấn `/me`. Tài khoản admin vào `AdminWorkspace`. Owner và employee vào khung làm việc tương ứng với cơ sở và quyền hiệu lực. Màn hình dùng TanStack Query cho dữ liệu máy chủ, dùng state cục bộ cho bộ lọc, biểu mẫu và hộp thoại. Access token nằm trong bộ nhớ. Mã cơ sở đang chọn nằm ở `sessionStorage`. Khi thay đổi cơ sở, ứng dụng mở lại `/app`. Khi hết phiên, ứng dụng xóa token, ngữ cảnh cơ sở và cache truy vấn. [Điều hướng](../../frontend/src/App.tsx) · [HTTP client](../../frontend/src/api.ts)

| Màn hình hoặc route UI | API tiêu biểu | Bảng nguồn hoặc đích |
|---|---|---|
| `/employees` · [Danh sách nhân viên](../../frontend/src/pages/EmployeeDirectory.tsx) | `GET /employees`, `POST /employee-records/import-preview`, `POST /employee-records/import` | `employees`, `departments`, `catalog_entries`, các bảng liên quan theo dữ liệu nhập |
| `/availability`, `/my-schedule` · [Lịch nhân viên](../../frontend/src/pages/Employee.tsx) | `PUT /periods/{pid}/availability/me`, `GET /me/schedule` | Ghi `availability`. Đọc `active_assignments` của người đang đăng nhập. |
| `/shifts`, `/schedule` · [Lập lịch](../../frontend/src/pages/Schedule.tsx) | `GET /periods/{pid}/shifts`, `GET /periods/{pid}/schedules`, `POST /recommendations`, `POST /schedules/{sid}/publish` | `shifts`, `requirements`, `schedules`, `assignments`, `active_assignments`, `ai_usage` |
| `/approvals`, `/leave` · [Hộp duyệt](../../frontend/src/pages/Approvals.tsx) | `GET /approvals`, `POST /leave-requests/{rid}/{action}` | `leave_requests`, `leave_decisions`, `approval_cases`, `approval_case_events` |
| `/attendance` · [Bảng công](../../frontend/src/pages/AttendanceCalendar.tsx) và [chấm công thiết bị](../../frontend/src/AttendanceDevice.tsx) | `POST /attendance-device/challenge`, `POST /attendance-device/proof`, `GET /attendance/work` | `attendance_challenges`, `attendance_events`, `work_corrections`, `approved_work` |
| `/payroll` · [Bảng lương](../../frontend/src/pages/Payroll.tsx) | `GET /payroll`, `POST /payroll/preview`, `POST /payroll/{pid}/payments` | `approved_work`, `wage_rates`, `payrolls`, `payroll_payments` |
| `/incidents` · [Sự cố](../../frontend/src/pages/Incidents.tsx) | `GET /incidents`, `POST /incidents/{iid}/actions/{action}` | `incidents`, `incident_events`, `incident_collections` |
| `/recruitment/candidates`, `/contracts` · [Tuyển dụng](../../frontend/src/pages/Recruitment.tsx) và [hợp đồng](../../frontend/src/pages/Contracts.tsx) | `POST /recruitment/candidates/{cid}/hire`, `GET /contracts` | `candidates`, `employees`, `employment_contracts`, `contract_revisions` |
| `/tasks`, `/internal/bulletins` · [Công việc](../../frontend/src/pages/TaskDirectory.tsx) và [bản tin](../../frontend/src/pages/InternalPosts.tsx) | `GET /staff-tasks`, `GET /internal-posts`, `POST /internal-posts/{pid}/read` | `staff_tasks`, `internal_posts`, `internal_revisions`, `internal_reads` |
| `/reports` · [Thống kê phân công](../../frontend/src/pages/Reports.tsx) | `GET /reports` với `pid` | Phút phân công được cộng từ `active_assignments` của kỳ và giới hạn theo phạm vi người xem. |
| Không gian [Admin](../../frontend/src/admin/AdminWorkspace.tsx) | `GET /admin/overview`, `GET /admin/accounts`, `GET /admin/settings` | `users`, `branches`, `account_status_changes`, `platform_settings` |
| `/project-knowledge` · [Hỏi đáp](../../frontend/src/pages/ProjectKnowledge.tsx) | `POST /project-knowledge/query`, `POST /project-knowledge/stream` | Kho tài liệu hướng dẫn được cho phép trong backend. |
| Trợ lý KHub · [Góp ý và báo lỗi](../../frontend/src/SupportFeatures.tsx) | `POST /support/code`, `POST /support/feedback`, `GET /support/feedback` | `support_feedback` lưu phản hồi và ảnh tùy chọn. Mã đối chiếu có thời hạn 15 phút. Nhân viên xem lịch sử của mình, quyền xem xét ở cấp nền tảng do API quản trị kiểm tra. |

**Hành vi khi lỗi.** HTTP client gộp các lần refresh đồng thời vào một promise và có thể thử lại request nghiệp vụ sau khi cập nhật token. Khi trả 403, client thông báo ứng dụng nạp lại quyền. Trên màn hình nghiệp vụ, thao tác ghi cần phân biệt đang gửi, thành công, lỗi trường và xung đột phiên bản. Dữ liệu nháp trên form cần được giữ để người dùng xem lại khi có xung đột. Trên điện thoại, các luồng chấm công, xem lịch và xem phiếu cá nhân ưu tiên thao tác chạm và hồi đáp của server. Khả năng xác minh passkey, camera hoặc Wi-Fi phụ thuộc thiết bị và quyền truy cập thực tế.

<a id="nghiep-vu"></a>

## 6. Ba luồng nghiệp vụ xuyên suốt

### 6.1 Từ đăng ký ca đến công bố và đổi ca

1. Chủ cơ sở hoặc người có quyền mở kỳ, đặt hạn đăng ký, tạo ca và nhu cầu theo vị trí. Nhân viên quét QR đi tới `/availability`, đăng nhập và lưu giờ rảnh hoặc chọn ca mong muốn.
2. Khi lập nháp, backend lấy nhân viên của cơ sở rồi lọc người đang hoạt động, rảnh đủ toàn ca, đạt mọi mức kỹ năng và không trùng nghỉ phép đã duyệt. Bản đầu vào còn có phân công hiệu lực của các kỳ lân cận để kiểm tra thời gian nghỉ và giới hạn giờ qua biên tuần.
3. Quản lý gán tay hoặc áp kết quả solver. Mỗi cặp người–ca chỉ có một vị trí trong cùng phiên bản. Một nháp có thể hiển thị số vị trí còn thiếu. Thao tác công bố yêu cầu đủ toàn bộ nhu cầu.
4. Khi công bố, backend khóa cơ sở, so phiên bản và kiểm lại toàn lịch. Trong cùng transaction, nó lưu snapshot, chuyển bản cũ thành `superseded`, thay tập `active_assignments` của kỳ, ghi audit và thông báo. Nếu một bước lỗi, người đọc vẫn thấy bản hiệu lực trước đó.
5. Nhân viên thấy ca qua `GET /me/schedule`. Khi đề nghị đổi ca, người nhận đồng ý, sau đó người duyệt độc lập kiểm tra cả hai phân công với thời gian rảnh và luật hiện tại. Đổi thành công tạo bản lịch mới. Công bố bản khác có thể làm yêu cầu đổi dựa trên bản cũ hết hiệu lực. [Dịch vụ công bố](../../backend/app/services.py) · [Luồng đổi ca](../../backend/app/api.py)

### 6.2 Từ chấm công đến số tiền phải trả

1. Nhân viên mở màn hình chấm công. Backend cấp challenge gắn phiên và thao tác. Khi nhận proof, server kiểm thiết bị, thời hạn, việc đã dùng challenge và chính sách bằng chứng. Lần vào hợp lệ mở phiên. Khi ra, server ghi giờ kết thúc và gắn đề nghị công vào phiên chuyển `pending_review`. Phiên không thể hoàn tất có nhánh `abandoned`.
2. Luồng thiết bị và luồng bổ sung công thủ công cùng đi tới `work_corrections`. Quyết định độc lập ở bước cuối mới tạo `approved_work`. Nếu cơ sở bật quy đổi giờ ngoại lệ, giờ được chấp nhận và lý do có thể khác đề nghị gốc. Dấu giờ sự kiện và đề nghị gốc được giữ để đối soát.
3. Chủ cơ sở xem trước lương theo nhân viên và tháng. Backend tách giờ thực đã duyệt tại nửa đêm theo giờ Việt Nam, trừ khoảng nghỉ tương ứng, chọn đơn giá có hiệu lực từng ngày. Đơn giá tháng cần chính sách ngày/giờ công chuẩn. Với công tăng ca đã duyệt, dùng tỷ lệ được ghi nhận cho đoạn đó. Tính bằng `Decimal` và làm tròn tiền theo ngày trước khi cộng tháng.
4. Bước chốt kiểm lại snapshot và các đề nghị công/chứng từ còn chờ. Sau khi chốt, thanh toán được ghi bằng từng chứng từ riêng. Nhân viên chỉ xem phiếu của mình theo quyền và trạng thái phát hành/duyệt tương ứng. [Chấm công thiết bị](../../backend/app/attendance_device.py) · [Duyệt công](../../backend/app/attendance.py) · [Tính và ghi nhận lương](../../backend/app/payroll.py)

**Ví dụ qua ranh giới tháng.** Giả sử lịch phân công từ 22:00 ngày 30/11 tới 02:00 ngày 01/12. Công thực được duyệt từ 22:15 tới 01:45, nghỉ từ 23:45 tới 00:15. Với đơn giá minh họa 40.000 đồng/giờ, hệ số 1, mỗi tháng nhận 90 phút công và 60.000 đồng tiền công cơ bản cho ca này. Lịch vẫn ghi 4 giờ phân công. Nếu chưa duyệt công thì ca này chưa đóng góp thời gian vào phép tính lương.

### 6.3 Từ báo sự cố đến quyết định tài chính

Chủ cơ sở tạo hồ sơ `reported` và yêu cầu giải trình (`awaiting_response`). Nhân viên liên quan phản hồi (`responded`). Chủ xác minh giá trị và đưa mức đề xuất (`proposed`) không vượt thiệt hại đã xác minh. Nhân viên chấp thuận dẫn tới `resolved`, hoặc phản đối dẫn tới `disputed`. Chủ có thể kết thúc theo nhánh `no_liability` tại các trạng thái được phép. Mỗi bước lưu người thực hiện, lý do và version. Việc tạo hồ sơ chưa ghi nợ vào lương. Nếu có khoản thu hay chứng từ tài chính, backend kiểm điều kiện và số tiền còn lại để tránh ghi hai lần. [Nghiệp vụ sự cố](../../backend/app/incidents.py) · [Chứng từ lương](../../backend/app/payroll_finance.py)

<a id="toi-uu"></a>

## 7. OR-Tools, AI gợi ý và hỏi đáp hướng dẫn

**OR-Tools CP-SAT.** Một biến nhị phân biểu diễn việc chọn một người cho một nhu cầu của ca. Mô hình hạn chế mỗi người một vị trí mỗi ca, giữ phân công đã khóa, kiểm rảnh/kỹ năng, chồng giờ, thời gian nghỉ và giới hạn phút theo ngày/tuần. Chế độ thường đòi đủ định biên. Chế độ chẩn đoán cho phép chỉ ra thiếu bao nhiêu người. Solver ưu tiên giảm thiếu hụt trong chế độ này, sau đó tối ưu chênh lệch tải so với giờ mục tiêu cá nhân và số nguyện vọng được đáp ứng. [Mô hình tối ưu](../../backend/app/optimizer.py)

**Tác vụ nền.** Worker nhận hàng `jobs` bằng `FOR UPDATE SKIP LOCKED`, ghi lượt thử và thời hạn giữ việc. Việc giải chạy ngoài transaction giữ khóa. Khi ghi kết quả, worker kiểm tra lượt thử còn sở hữu job và so lại phiên bản. `completed` mô tả vòng đời tác vụ. Khả năng áp dụng còn tùy `solver_status`, version của nháp, dữ liệu hiện hành và kết quả validator. Kết quả `UNKNOWN` chưa đủ để kết luận vô nghiệm. Chỉ người có quyền mới áp dụng vào bản nháp. [Worker](../../backend/app/worker.py) · [Kiểm tra khi áp dụng](../../backend/app/api.py)

**AI gợi ý nhân viên.** `POST /recommendations` nhận `schedule_id` và `requirement_id`. Backend tính và giới hạn danh sách ứng viên hợp lệ, chấm điểm theo luật rồi mới gọi provider nếu được cấu hình. Model trả thứ tự cùng mã lý do. Backend kiểm tập ID, mã lý do và dữ liệu đầu vào sau lời gọi. Phản hồi hợp lệ mang `mode=online`. Khi thiếu dịch vụ hoặc kết quả sai hợp đồng, giao diện nhận `mode=fallback`. Cả hai nhánh chỉ cung cấp gợi ý cho quản lý. [Adapter AI](../../backend/app/ai.py) · [Hợp đồng AI của dự án](../operations/KHUB-AI-API.md)

**Điểm cần đối chiếu về quyền riêng tư.** Tài liệu thiết kế AI quy định dùng mã giả danh. Trong mã nguồn ở mốc trên, router dựng bản đồ nhận diện nhân viên và adapter có thể thêm `employee_code`, `employee_name` vào payload của provider bên cạnh bí danh ứng viên. Vì vậy thiết kế tối thiểu hóa dữ liệu và hành vi tạo payload hiện tại có khác biệt. Đây là kết quả đọc mã nguồn, chưa xác định dữ liệu thực tế đã truyền ở môi trường cụ thể. [Nơi tạo đầu vào](../../backend/app/api.py) · [Nơi dựng payload](../../backend/app/ai.py)

**RAG hướng dẫn.** Plan ban đầu đặt điều kiện G4 cho RAG nội quy. Sau đó dự án bổ sung riêng chức năng hỏi đáp hướng dẫn sử dụng KHub. API `/project-knowledge` truy xuất các tệp hướng dẫn nằm trong danh sách cho phép, trả trích dẫn hoặc trạng thái như `sources_only` và `no_evidence` tùy chứng cứ và cấu hình sinh câu trả lời. Tài liệu được truy xuất là dữ liệu tham khảo. Trợ lý hướng dẫn không có thao tác ghi lịch hoặc lương. [Phạm vi được chốt](../../plans/49-PROJECT-KNOWLEDGE-ACCEPTANCE.md) · [Mã truy xuất và trả lời](../../backend/app/project_knowledge.py)

<a id="kiem-chung"></a>

## 8. Vận hành và giới hạn kiểm chứng

Trong Compose chính, tiến trình migration có quyền cập nhật schema, còn API và worker dùng tài khoản chạy ứng dụng. `GET /api/health` kiểm tra kết nối DB, khả năng đọc `alembic_version` và Redis khi cấu hình yêu cầu. Nhật ký kết hợp mã request với trạng thái HTTP để tra sự cố. Khả năng khôi phục dữ liệu cần bằng chứng restore vào DB riêng. [Cấu hình Compose](../../compose.yaml) · [Health check và giới hạn quyền](../../backend/app/main.py) · [Vận hành Docker local](../operations/DOCKER-LOCAL.md)

| Câu hỏi nghiệm thu | Nơi đối chiếu |
|---|---|
| Nhân viên có thể vượt cơ sở hoặc tự duyệt không? | [Kiểm thử phạm vi cơ sở](../../backend/tests/test_branch_scope.py) và [quyền theo thao tác](../../backend/tests/test_action_permissions.py). Kiểm khóa và truy vấn bằng PostgreSQL. |
| Ca qua đêm, thiếu kỹ năng hoặc bản nháp lỗi có bị chặn trước khi công bố? | [Test luật và solver](../../backend/tests/test_domain_solver_ai.py), [hành trình AI–đổi ca–báo cáo](../../backend/tests/test_ai_acceptance.py) và [bộ kiểm tra độc lập](../../scripts/independent_validator.py). |
| Công qua ngày, công đã duyệt và số tiền truy vết được không? | [Test chấm công](../../backend/tests/test_attendance.py), [công thức lương](../../backend/tests/test_payroll_formulas.py) và [xử lý sự cố](../../backend/tests/test_incidents.py). |
| Gợi ý AI đã từng gọi được dịch vụ nào? | [Kết quả ghi ngày 04/12](../verification/ai-runtime-2026-12-04/results.json) lưu lượt trả `online` từ Gemini và Groq. Bằng chứng đó xác nhận kết nối tại lần thử, còn chất lượng xếp hạng cần được đánh giá riêng. |
| Thiết bị hoặc giao diện đã được thử trong điều kiện nào? | [Hồ sơ kiểm chứng](../verification), [hướng dẫn chấm công di động](../operations/MOBILE-WIFI-ATTENDANCE.md) và [STATUS](../../plans/STATUS.md) ghi riêng kiểm thử trình duyệt, dữ liệu giả lập và thiết bị thật. |

Bản thiết kế này được kiểm tra tĩnh với model, migration, router và màn hình. Việc chạy lại PostgreSQL, solver, thiết bị vật lý, dịch vụ AI hoặc triển khai Docker thuộc các lượt nghiệm thu riêng.

<a id="tu-dien"></a>

## Phụ lục. Danh mục bảng, khóa và cột trong mã nguồn

Danh mục dưới đây bao quát các bảng khai báo bằng SQLAlchemy trong `backend/app`, kể cả các bảng quản trị khai báo ngoài `models.py`. Mỗi cột được liệt kê một lần theo vai trò. Ký hiệu `→` chỉ khóa ngoại. Khóa chính ghép có nhiều tên trong cùng ô. Các kiểu, mặc định, chỉ mục có điều kiện và trigger chi tiết xem trong [model](../../backend/app/models.py) và [chuỗi migration](../../backend/migrations/versions). Bảng phiên bản nội bộ của Alembic do công cụ migration quản lý.

### A. Tổ chức, tài khoản và phân quyền

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `organizations` | `id` | `owner_id` → `users.id` | `name`, `active`, `version`, `created_at` |
| `branches` | `id` | `organization_id` → `organizations.id` | `name`, `address`, `province`, `ward`, `address_detail`, `onboarding_pending`, `wifi_ssid`, `wifi_bssid`, `active`, `revision`, `rest_minutes`, `daily_minutes`, `demo` |
| `branch_ownerships` | `branch_id` → `branches.id` | `user_id` → `users.id` | — |
| `users` | `id` | `branch_id` → `branches.id` | `admin_version`, `login`, `password_hash`, `role`, `name`, `active`, `mfa_secret`, `mfa_pending`, `mfa_pending_until`, `mfa_counter`, `mfa_recovery_hashes` |
| `branch_managements` | `branch_id` → `branches.id`, `user_id` → `users.id` | `granted_by` → `users.id` | `active`, `version`, `updated_at` |
| `branch_access_roles` | `id` | `branch_id` → `branches.id` | `name`, `description`, `permissions`, `active`, `version` |
| `branch_access_grants` | `id` | `branch_id` → `branches.id`, `role_id` → `branch_access_roles.id`, `user_id` → `users.id`, `department_id` → `departments.id`, `granted_by` → `users.id` | `active`, `version`, `updated_at` |
| `branch_access_events` | `id` | `branch_id` → `branches.id`, `actor_id` → `users.id` | `entity_kind`, `entity_id`, `version`, `reason`, `snapshot`, `created_at` |
| `auth_sessions` | `id` | `user_id` → `users.id` | `user_agent`, `created_at`, `refresh_hash`, `expires_at`, `revoked`, `mfa_verified` |
| `owner_activations` | `id` | `user_id` → `users.id`, `branch_id` → `branches.id`, `issued_by` → `users.id` | `token_hash`, `expires_at`, `consumed_at` |
| `account_invitations` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `issued_by` → `users.id` | `token_hash`, `expires_at`, `consumed_at`, `revoked` |
| `account_profiles` | `user_id` → `users.id` | — | `data`, `version` |
| `password_recoveries` | `id` | `user_id` → `users.id`, `branch_id` → `branches.id`, `issued_by` → `users.id` | `token_hash`, `expires_at`, `consumed_at`, `reason` |
| `password_email_resets` | `id` | `user_id` → `users.id` | `email`, `challenge_hash`, `code_hash`, `expires_at`, `sent_at`, `attempts`, `consumed_at` |
| `owner_email_verifications` | `id` | — | `email`, `challenge_hash`, `code_hash`, `password_hash`, `profile`, `expires_at`, `sent_at`, `started_at`, `attempts`, `sends`, `consumed_at` |
| `google_identities` | `subject` | `user_id` → `users.id` | `email`, `linked_at` |
| `google_flows` | `state_hash` | `user_id` → `users.id`, `session_id` → `auth_sessions.id` | `cookie_hash`, `nonce_hash`, `encrypted_verifier`, `purpose`, `stage`, `subject_verified`, `expires_at` |
| `privacy_acknowledgements` | `id` | — | `policy_version`, `purpose`, `created_at` |
| `owner_hrm_settings` | `branch_id` → `branches.id`, `section` | — | `version`, `values` |

### B. Nhân sự, danh mục, tuyển dụng và hợp đồng

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `employees` | `id` | `branch_id` → `branches.id`, `user_id` → `users.id`, `position_id` → `catalog_entries.id`, `level_id` → `catalog_entries.id`, `area_id` → `catalog_entries.id`, `department_id` → `departments.id` | `profile_data`, `code`, `name`, `position`, `active`, `weekly_minutes`, `target_minutes`, `version`, `employment_status` |
| `departments` | `id` | `organization_id` → `organizations.id` | `name`, `description`, `active`, `version` |
| `catalog_entries` | `id` | `branch_id` → `branches.id`, `access_role_id` → `branch_access_roles.id` | `kind`, `name`, `description`, `active`, `version`, `web_access` |
| `skills` | `id` | `branch_id` → `branches.id` | `name` |
| `employee_skills` | `employee_id` → `employees.id`, `skill_id` → `skills.id` | — | `level` |
| `profile_events` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `actor_id` → `users.id` | `before`, `after`, `reason`, `created_at` |
| `profile_requests` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `decided_by` → `users.id` | `name`, `employee_version`, `basic_changes`, `reason`, `status`, `version`, `decision_reason`, `created_at` |
| `employee_emails` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `invitation_id` → `account_invitations.id` | `recipient`, `payload`, `status`, `attempts`, `next_attempt_at`, `created_at`, `sent_at`, `error_code` |
| `recruitment_channels` | `id` | `branch_id` → `branches.id` | `name`, `active`, `version` |
| `recruitment_posts` | `id` | `branch_id` → `branches.id` | `title`, `position`, `description`, `slots`, `status`, `version`, `deleted`, `created_at` |
| `candidates` | `id` | `branch_id` → `branches.id`, `post_id` → `recruitment_posts.id`, `channel_id` → `recruitment_channels.id`, `employee_id` → `employees.id` | `name`, `email`, `notes`, `status`, `version`, `created_at` |
| `candidate_events` | `id` | `candidate_id` → `candidates.id`, `actor_id` → `users.id` | `action`, `reason`, `version`, `created_at` |
| `contract_templates` | `id` | `branch_id` → `branches.id` | `kind`, `active`, `version` |
| `contract_template_revisions` | `id` | `template_id` → `contract_templates.id`, `actor_id` → `users.id` | `revision`, `title`, `body`, `created_at` |
| `employment_contracts` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `parent_id` → `employment_contracts.id` | `code`, `kind`, `latest_revision`, `active_revision`, `ended`, `version`, `created_at` |
| `contract_revisions` | `id` | `contract_id` → `employment_contracts.id`, `template_revision_id` → `contract_template_revisions.id`, `actor_id` → `users.id` | `revision`, `title`, `body`, `details`, `start_at`, `end_at`, `created_at` |
| `contract_import_templates` | `branch_id` → `branches.id` | — | `data`, `sha256` |
| `contract_events` | `id` | `contract_id` → `employment_contracts.id`, `actor_id` → `users.id` | `revision`, `action`, `reason`, `version`, `created_at` |
| `branch_signing_certificates` | `branch_id` → `branches.id` | `updated_by` → `users.id` | `encrypted_bundle`, `fingerprint`, `subject`, `not_after`, `version` |
| `signed_contract_pdfs` | `revision_id` → `contract_revisions.id` | `branch_id` → `branches.id`, `actor_id` → `users.id` | `certificate_fingerprint`, `sha256`, `data`, `created_at` |
| `private_files` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `task_id` → `staff_tasks.id`, `contract_revision_id` → `contract_revisions.id`, `created_by` → `users.id` | `name`, `mime`, `size`, `sha256`, `data`, `version`, `created_at`, `expires_at`, `deleted_at` |

### C. Đăng ký, phân công và tối ưu ca

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `periods` | `id` | `branch_id` → `branches.id` | `start_at`, `end_at`, `deadline`, `registration_open` |
| `registration_policies` | `branch_id` → `branches.id` | — | `settings`, `version` |
| `registration_reviews` | `period_id` → `periods.id` | `actor_id` → `users.id` | `snapshot`, `created_at` |
| `availability` | `id` | `employee_id` → `employees.id`, `period_id` → `periods.id` | `start_at`, `end_at` |
| `shift_templates` | `id` | `branch_id` → `branches.id` | `name`, `start_minute`, `end_minute`, `requirements`, `version` |
| `shifts` | `id` | `period_id` → `periods.id` | `label`, `start_at`, `end_at`, `version` |
| `requirements` | `id` | `shift_id` → `shifts.id` | `label`, `headcount`, `skills` |
| `registrations` | `employee_id` → `employees.id`, `shift_id` → `shifts.id` | — | — |
| `schedules` | `id` | `period_id` → `periods.id` | `revision`, `version`, `input_revision`, `state`, `publication_snapshot`, `created_at` |
| `assignments` | `id` | `schedule_id` → `schedules.id`, `employee_id` → `employees.id`, `shift_id` → `shifts.id`, `requirement_id` → `requirements.id` | `locked` |
| `active_assignments` | `id` | `assignment_id` → `assignments.id`, `employee_id` → `employees.id`, `period_id` → `periods.id`, `branch_id` → `branches.id` | `start_at`, `end_at` |
| `swaps` | `id` | `branch_id` → `branches.id`, `requester_id` → `employees.id`, `recipient_id` → `employees.id`, `source_id` → `assignments.id`, `target_id` → `assignments.id` | `status`, `reason`, `version`, `created_at` |
| `jobs` | `id` | `branch_id` → `branches.id`, `schedule_id` → `schedules.id`, `owner_id` → `users.id` | `input_revision`, `schedule_version`, `status`, `snapshot`, `result`, `lease_until`, `attempts`, `created_at` |
| `ai_usage` | `id` | `branch_id` → `branches.id` | `mode`, `created_at` |

### D. Nghỉ phép, phê duyệt và chấm công

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `leave_types` | `id` | `branch_id` → `branches.id` | `name`, `paid`, `annual_minutes`, `active`, `version` |
| `leave_requests` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `type_id` → `leave_types.id`, `decided_by` → `users.id` | `start_at`, `end_at`, `minutes`, `year`, `paid`, `reason`, `status`, `version`, `decision_reason`, `created_at` |
| `leave_decisions` | `id` | `request_id` → `leave_requests.id`, `actor_id` → `users.id` | `action`, `reason`, `version`, `created_at` |
| `approval_definitions` | `id` | `branch_id` → `branches.id`, `actor_id` → `users.id` | `kind`, `version`, `active`, `steps`, `reason`, `created_at` |
| `approval_cases` | `id` | `branch_id` → `branches.id`, `definition_id` → `approval_definitions.id`, `employee_id` → `employees.id` | `kind`, `object_id`, `cycle`, `object_version`, `version`, `steps`, `blocked_users`, `current_step`, `current_reviewers`, `status`, `created_at` |
| `approval_case_events` | `id` | `case_id` → `approval_cases.id`, `actor_id` → `users.id` | `version`, `action`, `reason`, `snapshot`, `created_at` |
| `attendance_policies` | `id` | `branch_id` → `branches.id`, `actor_id` → `users.id` | `version`, `config`, `reason`, `created_at` |
| `attendance_credentials` | `id` | `user_id` → `users.id`, `branch_id` → `branches.id` | `public_key`, `sign_count`, `label`, `backed_up`, `created_at`, `revoked_at` |
| `attendance_challenges` | `id` | `user_id` → `users.id`, `branch_id` → `branches.id`, `auth_session_id` → `auth_sessions.id`, `assignment_id` → `assignments.id`, `attendance_session_id` → `attendance_sessions.id`, `policy_id` → `attendance_policies.id` | `purpose`, `nonce`, `face_session_id`, `expires_at`, `consumed_at` |
| `attendance_sessions` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `user_id` → `users.id`, `assignment_id` → `assignments.id`, `correction_id` → `work_corrections.id` | `start_at`, `end_at`, `status`, `version` |
| `attendance_events` | `id` | `session_id` → `attendance_sessions.id`, `challenge_id` → `attendance_challenges.id`, `credential_id` → `attendance_credentials.id`, `actor_id` → `users.id` | `kind`, `server_time`, `proof` |
| `attendance_faces` | `id` | `user_id` → `users.id`, `branch_id` → `branches.id`, `employee_id` → `employees.id`, `reviewer_id` → `users.id` | `image_encrypted`, `consent`, `status`, `version`, `reason`, `expires_at`, `created_at` |
| `work_corrections` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id` | `start_at`, `end_at`, `break_start`, `break_end`, `reason`, `details`, `status`, `version`, `created_at` |
| `work_decisions` | `id` | `correction_id` → `work_corrections.id`, `actor_id` → `users.id` | `action`, `reason`, `version`, `created_at` |
| `approved_work` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `correction_id` → `work_corrections.id`, `approved_by` → `users.id` | `overtime`, `start_at`, `end_at`, `break_start`, `break_end`, `created_at` |

### E. Lương, chứng từ và thiệt hại

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `wage_rates` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `created_by` → `users.id` | `effective_day`, `hourly_vnd`, `monthly_vnd`, `reason`, `created_at` |
| `payroll_policies` | `id` | `branch_id` → `branches.id`, `created_by` → `users.id` | `kind`, `version`, `effective_day`, `active`, `config`, `reference`, `reason`, `idempotency_key`, `created_at` |
| `payroll_policy_executions` | `id` | `policy_id` → `payroll_policies.id`, `created_by` → `users.id` | `month`, `fingerprint`, `results`, `created_at` |
| `kpi_assessments` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `created_by` → `users.id` | `month`, `reference`, `criteria`, `score_bps`, `note`, `status`, `version`, `idempotency_key`, `created_at` |
| `kpi_events` | `id` | `assessment_id` → `kpi_assessments.id`, `actor_id` → `users.id` | `action`, `reason`, `version`, `created_at` |
| `payroll_vouchers` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `incident_id` → `incidents.id`, `assessment_id` → `kpi_assessments.id`, `created_by` → `users.id` | `month`, `kind`, `amount_vnd`, `employer_vnd`, `reference`, `reason`, `details`, `status`, `version`, `idempotency_key`, `created_at` |
| `payroll_voucher_events` | `id` | `voucher_id` → `payroll_vouchers.id`, `actor_id` → `users.id` | `action`, `reason`, `checks`, `version`, `created_at` |
| `payrolls` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `created_by` → `users.id`, `approved_by` → `users.id` | `month`, `status`, `version`, `snapshot`, `total_vnd`, `created_at`, `approved_at` |
| `payroll_payments` | `id` | `payroll_id` → `payrolls.id`, `recorded_by` → `users.id` | `amount_vnd`, `method`, `reference`, `reason`, `idempotency_key`, `paid_at`, `created_at` |
| `payroll_payment_reversals` | `id` | `payment_id` → `payroll_payments.id`, `recorded_by` → `users.id` | `reason`, `created_at` |
| `payroll_access` | `branch_id` → `branches.id` | — | `plan_name`, `expires_at` |
| `payroll_deliveries` | `id` | `payroll_id` → `payrolls.id`, `notification_id` → `notifications.id` | `deadline`, `reminder_minutes`, `note`, `cancel_reason`, `status`, `created_at`, `confirmed_at`, `reminded_at` |
| `payroll_fund_configs` | `user_id` → `users.id` | — | `data`, `version` |
| `incidents` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `created_by` → `users.id` | `title`, `description`, `occurred_at`, `estimated_vnd`, `verified_vnd`, `agreed_vnd`, `status`, `version`, `created_at` |
| `incident_events` | `id` | `incident_id` → `incidents.id`, `actor_id` → `users.id` | `action`, `reason`, `version`, `created_at` |
| `incident_collections` | `id` | `incident_id` → `incidents.id`, `recorded_by` → `users.id` | `amount_vnd`, `reference`, `idempotency_key`, `created_at` |

### F. Công việc, giao tiếp và thông báo

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `task_rules` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `created_by` → `users.id` | `title`, `description`, `checklist`, `weekdays`, `run_time`, `due_minutes`, `next_run_at`, `active`, `version`, `last_result` |
| `task_occurrences` | `id` | `rule_id` → `task_rules.id`, `task_id` → `staff_tasks.id` | `run_at`, `status`, `created_at` |
| `staff_tasks` | `id` | `branch_id` → `branches.id`, `employee_id` → `employees.id`, `created_by` → `users.id` | `title`, `description`, `due_at`, `priority`, `require_photo`, `notify_completion`, `checklist`, `status`, `version`, `created_at` |
| `staff_task_events` | `id` | `task_id` → `staff_tasks.id`, `actor_id` → `users.id` | `action`, `reason`, `version`, `created_at` |
| `internal_posts` | `id` | `branch_id` → `branches.id` | `kind`, `latest_revision`, `active_revision`, `archived`, `version`, `created_at` |
| `internal_revisions` | `id` | `post_id` → `internal_posts.id`, `actor_id` → `users.id` | `revision`, `title`, `body`, `created_at` |
| `internal_publications` | `id` | `revision_id` → `internal_revisions.id`, `actor_id` → `users.id` | `created_at` |
| `internal_post_events` | `id` | `post_id` → `internal_posts.id`, `actor_id` → `users.id` | `revision`, `version`, `action`, `reason`, `created_at` |
| `internal_reads` | `id` | `revision_id` → `internal_revisions.id`, `user_id` → `users.id` | `created_at` |
| `branch_greetings` | `branch_id` → `branches.id` | — | `message`, `version` |
| `staff_conversations` | `id` | `branch_id` → `branches.id`, `created_by` → `users.id` | `title`, `members`, `direct_key`, `privacy`, `avatar_url`, `created_at` |
| `staff_messages` | `id` | `conversation_id` → `staff_conversations.id`, `sender_id` → `users.id` | `kind`, `payload`, `file_data`, `reminder_sent`, `body`, `client_key`, `created_at` |
| `staff_message_reads` | `user_id` → `users.id`, `message_id` → `staff_messages.id` | — | — |
| `staff_service_requests` | `id` | `branch_id` → `branches.id`, `user_id` → `users.id`, `decided_by` → `users.id` | `kind`, `amount_vnd`, `details`, `reason`, `status`, `decision_reason`, `version`, `client_key`, `created_at` |
| `notifications` | `id` | `source_message_id` → `staff_messages.id`, `user_id` → `users.id` | `message`, `read`, `created_at`, `event_key` |
| `push_devices` | `id` | `user_id` → `users.id`, `session_id` → `auth_sessions.id` | `platform`, `token_hash`, `token_cipher`, `active`, `created_at` |
| `push_deliveries` | `id` | `notification_id` → `notifications.id`, `device_id` → `push_devices.id` | `attempts`, `status`, `next_attempt_at`, `error_code` |

### G. Dịch vụ nền tảng và theo dõi thay đổi

| Bảng | Khóa chính | Khóa ngoại còn lại | Các cột còn lại |
|---|---|---|---|
| `subscription_orders` | `id` | `branch_id` → `branches.id`, `created_by` → `users.id` | `idempotency_key`, `plan_code`, `plan_name`, `months`, `amount_vnd`, `method`, `environment`, `merchant_id`, `status`, `provider_transaction_id`, `created_at`, `expires_at`, `paid_at`, `service_expires_at` |
| `branch_subscriptions` | `branch_id` → `branches.id`, `environment` | — | `plan_code`, `expires_at` |
| `platform_settings` | `id` | — | `version`, `data`, `updated_at` |
| `platform_settings_changes` | `id` | `actor_id` → `users.id` | `version`, `reason`, `changed_fields`, `created_at` |
| `account_status_changes` | `id` | `user_id` → `users.id`, `actor_id` → `users.id` | `active`, `version`, `reason`, `created_at` |
| `admin_backup_jobs` | `id` | `actor_id` → `users.id`, `session_id` → `auth_sessions.id` | `status`, `reason`, `created_at`, `finished_at`, `size_bytes`, `checksum`, `archive_checked`, `error_code` |
| `admin_backup_events` | `id` | `job_id` → `admin_backup_jobs.id` | `state`, `created_at` |
| `platform_service_receipts` | `id` | `organization_id` → `organizations.id`, `actor_id` → `users.id`, `reversal_of` → `platform_service_receipts.id` | `amount_vnd`, `reference`, `note`, `received_at`, `created_at` |
| `support_feedback` | `id` | `branch_id` → `branches.id`, `user_id` → `users.id` | `client_key`, `kind`, `description`, `image`, `image_hash`, `support_code`, `created_at` |
| `audit` | `id` | `branch_id` → `branches.id`, `actor_id` → `users.id` | `action`, `resource_id`, `created_at` |
| `idempotency` | `user_id` → `users.id`, `key` | — | `path`, `body_hash`, `response`, `created_at` |
