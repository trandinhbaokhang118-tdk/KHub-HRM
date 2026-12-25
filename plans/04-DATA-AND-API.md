# Thiết kế dữ liệu và API

## Nhật ký nhân viên 18/12/2026

GET `/api/v1/employee-records/{eid}/activity?page=1` dành cho chủ cơ sở. Kiểm tra nhân viên trong chi nhánh hiện hành rồi lọc audit theo chi nhánh, đối tượng và loại sự kiện được phép. Trả total và tối đa 30 items gồm id, section, label, created_at, mới nhất trước. Không trả giá trị lương hay giấy tờ. Nhật ký ghi nhận thao tác lưu, không suy diễn mức thay đổi.

Khi tạo ca phát sinh hoặc thêm người vào một ca, API kiểm tra giờ rảnh đã đăng ký phủ đủ từ đầu đến cuối ca, kể cả khi bật Tăng ca. Nếu người vừa chọn thiếu giờ rảnh, phản hồi 422 nêu tên và khung giờ ca theo giờ Việt Nam, kèm danh sách vi phạm. Phản hồi cũng nêu giờ rảnh đã lưu trong ngày của ca, hoặc báo ngày chưa có giờ rảnh. Yêu cầu bị từ chối được hoàn tác toàn bộ.

## Cấu hình ca làm việc cố định

Migration 0076 thêm settings vào shift_templates. API tạo/sửa mẫu kiểm tra bộ phận cùng doanh nghiệp, khoảng nghỉ nằm trong ca kể cả qua đêm và giới hạn phút đi muộn/về sớm. Mẫu theo chi nhánh đang chọn, trường settings tùy chọn cho client cũ. Trạng thái hoạt động kiểm soát nút Dùng mẫu và thứ tự sắp danh mục. Các tùy chọn nghỉ, bộ phận, chấm công và tăng ca hiện lưu ở mẫu, không đổi quy tắc phân công, công thực hoặc tính lương.


## So sánh phương án xếp ca

Migration 0075 thêm chức vụ tùy chọn cho nhu cầu ca. Yêu cầu được kiểm tra trong cùng chi nhánh khi ghi ca hoặc mẫu ca. Kết quả tác vụ tối ưu bổ sung current_shortage và employee_hours, gồm phút mục tiêu, đăng ký rảnh, phân công hiện tại và đề xuất. Kết quả cũ có thể thiếu các trường mới.


## Thêm nhân viên vào ca hiện có — 08/12/2026

`POST /schedules/{sid}/additional-assignments` nhận version, requirement_id, employee_ids và Idempotency-Key. Chỉ ghi draft đúng cơ sở dưới branch lock. Số vị trí tăng theo số đã phân công nếu cần và lưu trong schedules.staffing_overrides của revision (migration 0074). Kiểm tra chung áp dụng trước commit; solver và gợi ý đọc cùng nhu cầu. Ca phát sinh mới được thêm trên bản nháp điều chỉnh khi lịch công bố trước đó có snapshot, lịch công bố vẫn dùng cấu trúc ca đã chốt.


## Thêm ca phát sinh từ lịch tuần

POST /periods/{pid}/extra-shifts nhận tên ca, khoảng thời gian và từ 1 đến 50 nhân viên thuộc chi nhánh. Yêu cầu quyền schedule.write và Idempotency-Key. API tạo ca có is_extra, vị trí và các phân công khóa trong cùng giao dịch của lịch nháp. Mọi vi phạm quy tắc phân ca hủy toàn bộ giao dịch. Lịch đã công bố được bảo vệ theo quy tắc thêm ca hiện hành.

18/11 S09 migration0023 internal_posts/revisions/publications/reads/post_events. GET/POST internal-posts(kind/q/page/include_archived), GET/PUT/{id}, POST/{id}/publish|archive vớiversion/reason; archive toggle cóversion. POST/{id}/read nhậnrevision, ownemployee+activepublishedonly,idempotent; stale409, foreign/draft404. GET/{id}/receipts manager-only/page30 trên rosteractive. Events reasonmanager-only, revisions/publications/reads/events append-onlyDB. KhôngHTMLthựcthi/filepublic.

18/11 S08 migration0022 task_rules/task_occurrences. GET/POST task-rules, PUT/{id}, GET/{id}/runs, POST/{id}/run với version; manager-only/scoped. Ruleweekdays0Monday..6Sunday, run_timeHH:mm HCM,due_minutes1..1440,next_run_atUTC. Worker liveauthority, branch-firstlocks, uniqueoccurrence; skipoverdue và pauseinvalid. staff-tasks GET thêm minebool cho scopeown kểcảdelegate. KhôngphụthuộcAI/chữkýsố/ảnhupload.

18/11 S07: GET attendance/corrections thêm month optionalYYYY-MM, lọc giao interval [start,end) thángHCM trước count/pagination; invalidmonth422. Không đổi lifecycle/quyền/côngthực, khôngschema. Bảng/CSV từ GET attendance/work approvedmanual, không lấy giờ lịch.

18/11 S05 migration0021: contract_templates + immutablecontract_template_revisions, employment_contracts + immutablecontract_revisions/events. Owner GET/POST contract-templates, PUT/{id}, GET/{id}/versions; GET/POST contracts, GET/{id}, POST/{id}/revisions|publish|end. Employee GETownpublished và GET/{id}/versions/{number}/export (filename/contentTXT), draft404; delegate chỉown, admin403. Root active_revision projection đổiatomic dưới branchlock/version, contentappend-only DBtrigger; phụlục cùngemployee/parentmain/containedperiod. Không filepublic/chữký số hoặc tựáp financialpolicy.

18/11 S04/ADR-016: migration0020 thêm recruitment_channels/posts/candidates/candidate_events. `/recruitment/channels` GET/POST, PUT/{id}; `/posts` GET(page/page_size/q/status)/POST, PUT/{id}; `/candidates` GET(page/q/status/post_id)/POST, GET/PUT/{id}, POST/{id}/transition hoặc /hire. Manager-only/scoped; candidate email nullable normalized unique/post; version, history, immutable hired link. Hire nhận code/target_minutes/weekly_minutes/reason/version, derive name/position server-side, transaction branchlock và chỉ tiêu. Không tự account/email/AI tuyển dụng.

18/11 S03: GET employees thêm active/has_account bool optional và skill_id scoped; filter trước count/pagination, thứ tự stable theo active/name/id. DELETE `/employees/{id}/account-invitation` manager-only scoped, branch lock, revoke tất cả mã chưa dùng, trả ok/revoked; không xóa hồ sơ/tài khoản và không tự gửi thông báo ngoài. Không migration.

18/11 S02: GET `/api/v1/approvals?kind=all|leave|attendance|swap&page=1` cho owner/delegated manager trong cơ sở, loại yêu cầu tự duyệt. Trả items, total theo filter, counts từng loại trên toàn tập, page/page_size30. Items có kind/id/version/name/recipient_name/label/start_at/end_at/target_label/target_start_at/target_end_at/reason/created_at; target nullable cho nghỉ/công. Chỉ pending nghỉ/công và awaiting_manager đổi ca. Ghi quyết định vẫn qua API domain hiện có, version và locks; không migration. Evidence SIDEBAR-HRM-2026-11-18.

Bổ sung14/10 theo [ADR-014](../docs/architecture/ADR-014-PUBLIC-AGGREGATES.md): GET /api/v1/public/metrics chỉ7trường tổng hợp whitelist, không filters/record/cơ sở/cá nhân; response và định nghĩa ngày/giờ ở ADR, không thay actor/scope APIs nghiệp vụ. Không migration; frontend PublicMetrics type đi cùng contract.

## Schema logic

Tất cả ID dùng UUID, thời gian nghiệp vụ dùng `timestamptz`, audit timestamp UTC. Các bảng thuộc phạm vi cơ sở có FK/constraint chống tham chiếu khác cơ sở; unique ghép gồm scope tương ứng. Đây là schema định hướng, cần migration và kiểm thử thật khi triển khai.

| Bảng | Trường chính | Bất biến |
|---|---|---|
| businesses, branches | name, timezone, business_id | MVP seed một business/branch |
| users | login, password_hash, role, status, business_id | Unique login theo policy; không lưu mật khẩu gốc |
| auth_sessions | user_id, refresh_hash, expires_at, revoked_at | Refresh rotation và thu hồi phiên |
| employees | user_id?, branch_id, code, name, employment_status, weekly_limit_minutes | Code unique trong business; archive giữ lịch sử |
| skills, employee_skills | skill_id, employee_id, level | Unique cặp; FK phạm vi nhất quán |
| availability_intervals | employee_id, start_at, end_at | start < end; hợp nhất khoảng rảnh, không nhân đôi phút |
| scheduling_periods | branch_id, week_start, deadline, registration_status, input_version | Một đợt theo tuần/cơ sở; policy snapshot |
| shift_templates | branch_id, label, local_start, duration_minutes | Template không thay thế ca đã tạo |
| shifts | period_id, start_at, end_at, total_required, version | Ngày kết thúc cụ thể; thay đổi tăng input_version |
| shift_requirements | shift_id, role_key, headcount | Nhu cầu nhóm vị trí cộng lại = total_required |
| requirement_skills | requirement_id, skill_id, min_level | Một vị trí có thể cần nhiều kỹ năng |
| shift_registrations | employee_id, shift_id, preference | Unique cặp; không tự tạo assignment |
| schedule_versions | period_id, revision, state, base_version_id, input_version, policy_snapshot | Published bất biến; một bản active mỗi period |
| assignments | schedule_version_id, employee_id, shift_id, requirement_id, locked | Unique người/ca/version; requirement thuộc ca |
| active_assignments | assignment_id, employee_id, branch_id, start_at, end_at | Projection lịch đang có hiệu lực; constraint overlap theo employee |
| swap_requests | requester_id, recipient_id, source_assignment_id, target_assignment_id, status, version | Chuyển trạng thái có actor hợp lệ |
| optimization_jobs | snapshot, hash, status, solver_status, lease, result, metrics | Không apply output stale |
| ai_recommendation_runs | shift_id, input_hash, provider, mode, response_ids, latency, validation_result | Không ghi PII prompt không cần thiết |
| notifications, audit_events | actor_id, resource_type, resource_id, action, before/after summary | Append-only ở tầng ứng dụng; che thông tin nhạy cảm |

Một assignment lấp một vị trí của requirement; người nhiều kỹ năng không được tính nhiều lần vào nhiều vị trí trong cùng ca. Nếu ca yêu cầu “mỗi nhân viên đều biết an toàn thực phẩm”, gắn kỹ năng đó lên mọi requirement; không chỉ tạo một vị trí kỹ năng riêng rồi xem ca đã đạt.

Giờ làm tuần tính phần giao của interval với tuần địa phương, đổi UTC trước xử lý; ca qua ranh giới tuần chia phút đúng tuần. Nghỉ giữa ca và lịch tuần liền kề phải được tải khi validate/solve. Phân loại giờ nghỉ trong ca cần policy riêng; mặc định duration là giờ phân công, không khẳng định giờ trả lương.

## ERD trọng tâm

```mermaid
erDiagram
    BRANCH ||--o{ EMPLOYEE : employs
    EMPLOYEE ||--o{ EMPLOYEE_SKILL : has
    SKILL ||--o{ EMPLOYEE_SKILL : defines
    EMPLOYEE ||--o{ AVAILABILITY_INTERVAL : declares
    SCHEDULING_PERIOD ||--o{ SHIFT : contains
    SHIFT ||--o{ SHIFT_REQUIREMENT : needs
    SHIFT_REQUIREMENT ||--o{ REQUIREMENT_SKILL : requires
    SCHEDULING_PERIOD ||--o{ SCHEDULE_VERSION : revisions
    SCHEDULE_VERSION ||--o{ ASSIGNMENT : contains
    EMPLOYEE ||--o{ ASSIGNMENT : receives
    SHIFT_REQUIREMENT ||--o{ ASSIGNMENT : fills
```

## Chống trùng tại DB

Đề xuất dùng extension `btree_gist` và exclusion constraint trên `active_assignments`: cùng employee không có `tstzrange(start_at,end_at,'[)')` giao nhau. [PostgreSQL mô tả range và exclusion constraint](https://www.postgresql.org/docs/17/rangetypes.html). Constraint này bảo vệ overlap trong lịch active, không kiểm tra kỹ năng/thời gian nghỉ; các điều kiện đó ở validation service + transaction khóa scope phù hợp.

Không đặt constraint chống trùng xuyên mọi phiên bản lịch: bản lịch sử có cùng interval là hợp lệ. Khi công bố, khóa period và nhân viên bị ảnh hưởng theo thứ tự ID, thay active projection trong một transaction, kiểm tra lại constraints, rồi commit audit/notification. Nếu mở đa cơ sở, employee identity phải dùng chung để chống trùng xuyên cơ sở; chưa tuyên bố hỗ trợ khi chưa test.

## Hợp đồng REST `/api/v1`

| Endpoint | Hành động / điều kiện |
|---|---|
| POST /auth/login, /refresh, /logout; PUT /auth/password | Tạo/xoay/thu hồi session; đổi password cần password hiện tại |
| GET /me | Identity, quyền và scope |
| GET/POST /employees; GET/PATCH/DELETE /employees/{id} | Tìm kiếm phân trang; PATCH version; DELETE archive |
| GET/POST /skills; PUT /employees/{id}/skills | Quản lý kỹ năng với version |
| GET/PUT /me/availability | Đọc/ghi toàn bộ khoảng theo period; validate deadline |
| GET/POST /shift-templates; GET/POST /periods/{id}/shifts | Template và ca cụ thể |
| POST/DELETE /shifts/{id}/registrations/me | Đăng ký/hủy mong muốn trước khóa |
| GET/POST /periods/{id}/schedules | Danh sách/tạo draft |
| POST/DELETE /schedules/{id}/assignments | Gán/bỏ gán draft; expected_version |
| POST /schedules/{id}/validate | Trả violations, thiếu vị trí, metrics |
| POST /schedules/{id}/publish | Version + input_version + idempotency key; transaction |
| GET /me/schedule | Chỉ lịch công bố còn hiệu lực |
| GET /swap-requests/events | SSE theo JWT và cơ sở đang chọn. Sau commit, báo `swap` cho hai bên và người có quyền duyệt tại cơ sở. Không gửi nội dung yêu cầu. Client tải lại qua API có phân quyền khi nhận sự kiện hoặc kết nối lại. |
| POST /swap-requests; POST /swap-requests/{id}/accept, /approve, /reject, /cancel | Actor + state + expected_version |
| POST /shifts/{id}/recommendations | Ứng viên hợp lệ, rule score, AI explanation, mode |
| POST /schedules/{id}/optimization-jobs; GET /optimization-jobs/{id} | 202 job ID; status/solver_status tách riêng |
| POST /optimization-jobs/{id}/apply | Preview → apply draft, validate lại; không tự publish |
| GET /reports/allocation; GET /me/reports | Khoảng ngày, version đang hiệu lực, phút và ca |
| GET/PATCH /notifications | Chỉ của actor; đánh dấu đã đọc |

Pydantic tách request/response/internal; không serialize password/session hash. Pagination `page`, `page_size` có giới hạn; sorting allowlist. Mã lỗi thống nhất: 401 phiên không hợp lệ, 403 thiếu quyền, 404 tài nguyên không nhìn thấy, 409 stale/duplicate/state conflict, 422 dữ liệu/rule vi phạm; không trả SQL error thô.

Payload lỗi dạng `{code, message, field_errors, violations, request_id}`. Violation gồm `rule`, employee/shift ID trong scope được xem, lý do tiếng Việt, hành động gợi ý. OpenAPI là contract; frontend types cập nhật từ schema để giảm lệch.

## Đăng ký tài khoản bằng mã mời — ADR-007

Migration `0004_account_invitations` bổ sung bảng account_invitations: branch_id, employee_id, issued_by, token_hash unique, expires_at, consumed_at, revoked. Chỉ lưu SHA-256 của mã ngẫu nhiên; mã thô trả một lần cho quản lý.

- `POST /employees/{id}/account-invitation`: manager cùng cơ sở, nhân viên active chưa có tài khoản; mã 7 ngày, cấp lại thu hồi mã cũ.
- `POST /auth/register`: invitation, login, password; kiểm tra Origin, giới hạn attempts, payload không được có role/scope. Role luôn employee và liên kết hồ sơ có sẵn.
- Khóa branch rồi khóa invitation/employee trong transaction; hai request nhận cùng mã chỉ một request thành công. Username trùng không tiêu thụ mã. Kiểm tra lại trạng thái người cấp mã và nhân viên trước commit.

Kiểm chứng PostgreSQL thật: `backend/tests/test_account_registration.py`. GET ngoài /auth/ với JWT hợp lệ dùng hạn mức theo tài khoản, chung giữa các phiên. Các yêu cầu khác vẫn giới hạn theo IP. Redis chia sẻ bộ đếm ở production. Nginx điều tiết theo IP với 20 yêu cầu API mỗi giây, xếp hàng sau burst 30 và từ chối khi vượt burst 100. Đăng nhập giữ giới hạn riêng. Xem backend/tests/test_request_security.py.

## API sidebar HRM bổ sung18/11/2026
- /approvals inbox manager, quyết định qua endpoint domain hiệncó/version.
- /recruitment/{channels,posts,candidates}: pipeline manager, /candidates/{id}/hire branchlock→Employee chưaaccount.
- /contract-templates và /contracts: owner version/publish/end; employeeownpublished/privateTXT.
- /task-rules và /tasks?mine=true: recurrence occurrenceunique/liveauthority, worker khôngduyệthoànthành.
- /internal-posts: immutable revisions/publications/reads/events; read đúngactiveversion, receiptsmanager.
- /payroll/{vouchers,kpi,company,outstanding}: owner financial, employeeown; voucher version/idempotency/independentlegalchecks; payroll snapshotnguồn đãduyệt.
- /hr-reports/{personnel,hourly,attendance,devices,punctuality,salary,fund,raises,tasks,staffing}?month=YYYY-MM: manager;3loạifinancialowneronly; nguồn/notes/availability/columns/items/totals, chưa data thiết bị là unavailable.
- /payroll-policies?kind=&page=: owner appendonlyversion/effective/active; /{id}/preview?month= và /{id}/apply có fingerprint/version, branchlock, executionunique. Configonlykinds khôngphátsinhtiền tựđộng.
- /catalog?kind=position|level|area&q=&page=: managerread/ownerwrite; PUT /catalog/employees/{eid} expectedversion + FKscope/kind và giữreferencearchived cũ. GET /employees?catalog_id= filtertrướccount/page.
- /settings-snapshot?pid=: manager, policy+registration cùng branchlock/revision đểkhôngghépphiênbảnmới với inputcũ. /policy và /periods/{pid} mutation trảrevisionmới.
Migrations0020–0026 cóởsource; kếtquảlocal/PG/browser/finalbuild ghiSTATUS/evidence, khôngtựchứngnhậnproduction hoặc provider thực.

30/11 staff-tasks: GET thêm q(max120 literalwildcardsescaped), due_from/due_to(date HCM ngàycuốiinclusive), employee_id, priority low/medium/high, kết hợp scope trước total/page30. POST/DTO thêm priority,require_photo,notify_completion default medium/false/true; migration0040. submit yêu cầu private image chưadeleted/chưaexpired nếu bật. approve terminal notify creator trongapp khi bật. Không nới quyền hoặc độc lậpduyệt, không công khai file.

30/11 attendance-setup mởrộng wifi_bssid nullable input, outputstring. Normalize aa-bb→AA:BB,6octets; explicitMACphảiđủSSIDpair hoặcblankboth, legacyomittedtươngthích. Migration0043 thêmstring17defaultempty. Notificationowner trongtransaction/audit/version; khônggửi ra ngoài/khôngxácthực mạng. Quyền owner/object/live-session giữ. Xem plan30/STATUS.

30/11 API nativewifi: attendance-device/status thêm wifi_required theo branchBSSID, Proof.wifi gồm ssid/bssid/platformandroid|ios; proof khớpSSIDexact/MACcaseinsensitive dướibranchlock, thiếu/sai403. Events chỉlưu wifi=client_reported_match+platform, khôngrawSSIDMAC. Cópasskey/GPS/noncevàfacepolicygiữ; khôngattestation/autoapprove. ChưacấuhìnhMAC giữnghiệpvụcũ, cầnownerlưuMAC đểbậtluồng WiFi. ADR025/vậnhành MOBILE-WIFI-ATTENDANCE.
30/11 nativeWiFi chốtpolicy theo yêu cầu mới: proof vào/ra luônbắtWiFiphone; branchthiếuSSID/BSSID→409 (không fallbacklegacy), missing/wrongnetwork403. Statuswifi_required=true vàwifi_configured. Điều này thay ghi chú tươngthíchWifiGateởtrên; clientproof vẫnnotattested, khôngtựapprove.

## Sao chép lịch sang tuần khác

POST /periods/{pid}/copy-schedule yêu cầu schedule.write và Idempotency-Key. Body có source_period_id, department_id tùy chọn và include_extra mặc định false. Tuần đích đã tạo, cùng cơ sở, sau tuần nguồn và chưa công bố. Ưu tiên lịch nháp nguồn, sau đó đến lịch công bố. Tái sử dụng ca đích cùng loại, tên và mốc giờ tương ứng khi vị trí khớp. Tạo ca còn thiếu có phân công thuộc phạm vi lọc. Giữ phân công đích và bỏ qua phân công trùng. Ghi bản nháp, ca, phân công và audit trong một giao dịch sau khi kiểm quy tắc của tuần đích. Kết quả gồm schedule_id, copied_assignments và created_shifts.

## Yêu cầu ca cá nhân

Migration 0101 thêm shift_requests. GET /me/shift-requests?week=YYYY-MM-DD trả yêu cầu cá nhân trong bảy ngày từ đầu tuần Việt Nam. POST /me/shift-requests nhận start_at, end_at, note và requirement_id tùy chọn. Máy chủ xác định hồ sơ từ phiên đăng nhập. GET /shift-requests trả yêu cầu chờ duyệt mọi tuần trong chi nhánh cho chủ. POST /shift-requests/{rid}/decision nhận decision approved hoặc rejected. Khóa chi nhánh và kiểm tra trạng thái pending, ghi audit và thông báo trong cùng giao dịch. SSE shift-request gửi tín hiệu sau commit, trình duyệt tải lại dữ liệu qua API có kiểm tra quyền.
