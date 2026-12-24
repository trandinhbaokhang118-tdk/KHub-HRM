# Backlog thực thi cho Agent

## Nghiên cứu iPOS và phạm vi sản phẩm — 07/10/2026

Xem [plan15](15-IPOS-PRODUCT-EXPANSION.md): T25–T30 cho nền tenant/quản lý ủy quyền và các nhóm HRM còn thiếu; P01–P08 cho phần mở rộng bán hàng. Các task này mới được hoạch định, chưa triển khai. UI cơ sở hiện hữu đã bổ sung tìm kiếm/lọc/số liệu theo API, bằng chứng ở docs/verification/IPOS-RESEARCH-UI-2026-10-07.md. [Plan16](16-ORDERING-POS-QR.md) thiết kế luồng POS/QR/bếp/thanh toán; chưa chọn phạm vi bán hàng, không tự triển khai chỉ vì có plan.

## T19–T24 chấm công và tài chính

Theo plan14: T19 attendance state/exception, T20 WebAuthn/vị trí, T21 camera/liveness adapter, T22 approved work/rates/payroll ngày-tháng, T23 payment/incident, T24 E2E/UAT. Cần credentials/RP HTTPS và adapter thật để kiểm chứng. Không dùng mock để đánh dấu verified.

Checkpoint07/10: lát cắt T19a exception→approvedwork, T22a rate/basic monthly payroll và T23a payment ledger đã có API/UI/schema0016 và kiểm chứng local; xem plan21/STATUS. T19 toàn check-in, T20/T21, T22 đủ policy/adjustments, T23b incident/collection, T24 device/provider/production UAT vẫn chưa done.


Task dưới đây chưa được thực hiện; thời lượng là ước lượng effort, không phải ngày lịch. Thực hiện theo phụ thuộc, mỗi task có đầu ra và bằng chứng cụ thể. Một Agent có thể làm tuần tự toàn bộ; không cần điều phối nhiều Agent để khởi động.

| Task | Phụ thuộc | Effort | Đầu ra | Điều kiện hoàn thành |
|---|---|---|---|---|
| T01 Phân tích và skeleton | Không | 12–16h | Biên bản/assumptions, sơ đồ, ADR, repo FE/BE, Compose, migrations đầu, seed | Use case hai vai trò; schema/contract thống nhất; app/DB health từ môi trường sạch |
| T02 Auth và scope | T01 | 10–14h | Login/logout/password, JWT/session, RBAC API/UI | Logout token không dùng tiếp; employee gọi admin/khác user bị chặn; secrets ngoài Git |
| T03 Nhân viên và kỹ năng | T02 | 8–10h | CRUD/search/archive, levels, form/table | Code trùng bị chặn; archive không mất history; API/type UI khớp |
| T04 Ca và đăng ký | T03 | 12–16h | Template, ca cụ thể/requirements, period/deadline, availability/preferences | Ca qua đêm, interval hợp nhất, đăng ký chỉ own và trong rảnh; khóa deadline |
| T05 Lịch thủ công và publish | T04 | 18–24h | Shared rules, draft version, active projection, validate/publish, audit | Overlap/skills/rest/hours bị chặn; publish atomic; stale 409; employee chỉ xem published |
| T06 Đổi ca | T05 | 10–14h | Request/recipient/manager state machine, transaction, UI | Sai actor/state bị chặn; concurrent approval không double-apply; rollback toàn bộ khi fail |
| T07 AI gợi ý | T05 | 10–14h | Eligibility/rule ranking, provider adapter, JSON validation, fallback, drawer | Fake provider test deterministic; unknown ID bị loại; smoke test online thật nếu có key; mode đúng |
| T08 Solver | T05 | 20–28h | Snapshot, CP-SAT, worker/lease, job status, preview/apply, diagnostic | Hard rules = 0; UNKNOWN phân biệt INFEASIBLE; stale không apply; worker không block API |
| T09 Thống kê và thông báo | T05–T06 | 8–10h | Giờ phân công, ca thiếu, tải, own reports, notification in-app | Đối chiếu số tay; superseded không đếm đôi; report scope đúng |
| T10 Đánh giá | T07–T09 | 16–20h | Seed datasets, greedy baseline, independent validator, AI rubric, raw results | Cùng input/config; đo latency/objective/bound, không bịa cải thiện; holdout tách tuning |
| T11 Vận hành và E2E | T02–T10 | 12–16h | E2E, Compose release, health/readiness, backup/restore | Clean start + migrate + seed + hai role journey + restore pass |
| T12 Báo cáo và bàn giao | Bắt đầu T01, chốt sau T11 | 28–36h | Chương, sơ đồ cuối, slide, user/admin guide, package manifest, demo | Mỗi R có bằng chứng; report không ghi giờ phân công là giờ công; không có secret trong package |
| T13 RAG optional | G4 đạt; T07/T11 nền | 12–16h | Ingest/query/citation/ACL/UI, benchmark | Không lộ nguồn; từ chối thiếu context; chưa đạt thì không bật release |

## Hợp đồng giao task

04/12: tiếp T07/T10/T11 và X01 được yêu cầu trực tiếp cho hỏi đáp tài liệu dự án bằng model local theo plan49. Bộ30case gợi ý,40case retrieval/security và runner PostgreSQL/Compose tách biệt; kết quả thật theo STATUS, không đánh dấu model hoặc Docker pass khi chỉ có source/fallback.

Trước làm: đọc `AGENTS.md`, plan liên quan, mã hiện hữu, trạng thái task. Xác định giả định, file dự kiến đổi, test chứng minh hành vi. Khi làm: triển khai lát cắt UI→API→DB nhỏ, sửa đúng scope, update migration/types theo contract. Sau làm: ghi command và kết quả thật, lỗi còn tồn tại, ảnh/trace UI nếu có, cập nhật STATUS và ma trận R. Không chỉ ghi “đã xong”.

Definition of Ready: có ID yêu cầu, actor, rule, input/output, dependency và dữ liệu kiểm thử. Definition of Done: chạy được use case, có xử lý lỗi/quyền, check phù hợp đã pass, docs bị ảnh hưởng cập nhật, không có placeholder/mock che phần bắt buộc. Không viết tests chỉ so chữ tài liệu hoặc lặp logic implementation.

## Prompt khởi động

```text
Đọc AGENTS.md, plans/README.md và dùng skill ở
.agents/skills/karpathy-thesis-planning/SKILL.md.
Thực hiện T01 trong plans/10-AGENT-BACKLOG.md.
Giữ đúng stack và phạm vi tờ nhiệm vụ, ghi nhãn giả định chưa xác minh.
Hoàn thành skeleton chạy được cùng tài liệu thiết kế ban đầu và bằng chứng kiểm tra.
Cập nhật plans/STATUS.md; chưa chuyển task thành done nếu thiếu điều kiện nghiệm thu.
```

## Prompt tiếp tục

```text
Đọc AGENTS.md và plans/STATUS.md, chọn task ready tiếp theo trong backlog.
Đọc các plan liên quan, kiểm tra code hiện có và nêu ngắn gọn phạm vi thay đổi.
Triển khai đến khi điều kiện nghiệm thu task đạt; báo command/result thực tế,
rủi ro còn lại và cập nhật trạng thái. Không mở rộng RAG nếu G4 chưa đạt.
```

## Checkpoint khi context dài

Ghi task đang làm, file đã đổi, quyết định mới, checks đã chạy, failure còn lại và bước kế tiếp vào STATUS trước bàn giao phiên. Không ghi key/token/PII. Agent tiếp theo đọc file và xác minh state thật, không coi ghi chú “pass” là thay cho artifact/log cần thiết.

## T14–T18: phạm vi mới

Xem [plan nhiều cơ sở và QR](13-MULTI-BRANCH-AND-QR.md). T14 chờ ý nghĩa cấp và ánh xạ manager cũ; sau đó T15 cơ sở/quản lý, T16 lịch theo scope, T17 QR, T18 E2E/bàn giao. Không tự nâng tài khoản hiện tại thành chủ chuỗi.

## Thanh toán nâng cấp gói —03/12/2026
Theo yêu cầu trực tiếp, P01–P05 trong plan45 là lát cắt billing mới. P01–P04 có code local, PostgreSQL/browser fixture đạt; provider sandbox/LIVE và triển khai chưa nghiệm thu. Xem plans/45-SUBSCRIPTION-PAYMENTS.md và STATUS, không suy tích hợp thật từ fixtures.

## Chức vụ theo ảnh —04/12/2026
Lát cắt A13 theo yêu cầu trực tiếp, plan48/ADR031: UI CRUD và mẫu quyền, PostgreSQL/browser kiểm chứng trong STATUS. Chưa deploy/migrate production.

## Hồ sơ cá nhân/nhân viên theo ảnh —04/12/2026
Theo yêu cầu trực tiếp, lát cắt hồ sơ plan51: trang chi tiết dùng chung, private identity và DateInput. Không triển khai chuyển hồ sơ khác chi nhánh khi chưa có workflow; không thay luật lương/lịch/RBAC. Kết quả và evidence tại STATUS.

## Checkbox và chính sách bảo mật —05/12/2026
Yêu cầu trực tiếp: plan52, trang/checkbox web+mobile+native, gate authentication/email, minimal receipt migration0068. Không gộp marketing/sinh trắc hoặc giả pháp nhân. Đối chiếu pháp luật/nội bộ trong docs/operations/PRIVACY-LEGAL-REVIEW-2026-12-05.md; nghiệmthu thực tại STATUS.

### 25/12/2026 · Liên kết hồ sơ bằng mã mời

Theo yêu cầu mới, giữ tài khoản hiện tại và cho phép thêm nơi làm việc bằng mã mời. Tiêu chí gồm phân biệt hồ sơ chưa liên kết, từ chối mã sai hoặc hết hạn, xác nhận bằng tài khoản nhận mã, vào chi nhánh mới và chuyển về chi nhánh cũ. Không chuyển hay sao chép dữ liệu nhân viên.

### 25/12/2026 · Nhiều công ty cùng chủ

Mở rộng T15 theo ADR-035. Một đăng nhập có thể giữ hai việc làm, tạo hai công ty và thêm chi nhánh cho công ty thứ hai. Danh mục của công ty thứ nhất không được chứa chi nhánh công ty thứ hai. Gửi đồng thời hai lần cùng tên chỉ tạo một công ty. Áp dụng cả với tài khoản ban đầu là chủ hoặc nhân viên.
