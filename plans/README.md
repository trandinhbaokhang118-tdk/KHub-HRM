# Kế hoạch khóa luận quản lý nhân viên F&B

[Hỏi đáp dự án local và nghiệm thu lõi](49-PROJECT-KNOWLEDGE-ACCEPTANCE.md): yêu cầu04/12 hoàn tất AI, đánh giá, PostgreSQL và Docker; RAG theo10ảnh nguồn, trạng thái thực và giới hạn model trong STATUS.

[Hoàn thiện chức năng còn thiếu và hướng dẫn thủ công](35-COMPLETE-REMAINING-HRM.md): B01–B07, kết quả thực tế trong STATUS; dịch vụ và thiết bị thật nghiệm thu riêng.

[Phân quyền và hoàn thiện từng trang](34-STRICT-PERMISSIONS-PAGE-COMPLETENESS.md): gate tuần tự A01–A14 theo yêu cầu18/11; trạng thái thực trong STATUS.

[Đối chiếu phân quyền và pgAdmin](33-PERMISSION-COMPARISON-PGADMIN.md): so sánh iPOS/KHub, kết nối chỉ đọc database hiện có, schema/FK và kiểm chứng quyền thực tế; không tự đổi mô hình role.

[Rà soát thao tác đối tượng — 15/11/2026](31-OBJECT-ACTION-HARDENING.md): form, quan hệ nhân viên, draft khoảng rảnh, ngữ cảnh tuần, phản hồi lỗi và focus modal; kiểm chứng thực trong STATUS/evidence.

[Khởi tạo chi nhánh hai bước](30-BRANCH-ONBOARDING.md): đối chiếu ảnh14/11, địa chỉ tách trường, hướng dẫn/Wi-Fi/QR web và kiểm tra cấu hình. Trạng thái thực, migration và giới hạn provider theo STATUS.

[Landing sản phẩm HRM — 14/11/2026](../docs/ux/KHUB-LANDING-RULES.md): quy tắc học từ iPOS, đối chiếu trước/sau và phạm vi quy trình F&B. Hướng mới thay landing chỉ nhận diện trong plan28; kết quả thực theo STATUS.

[Hoàn thiện checklist](29-COMPLETION-EXECUTION.md): thứ tự thực thi từ09/11, kết quả đánh giá scheduler và module Sự cố ở checkpoint13/11. Trạng thái thực xem STATUS; chưa hoàn tất toàn bộ đề tài.

[Landing storytelling KHub](28-LANDING-STORYTELLING.md) ghi phạm vi13/10, cuộn ngang, cảnh3D, preview sản phẩm và nghiệm thu browser.

[Rà soát luồng trang và bảo mật](26-WORKFLOW-SECURITY-REVIEW.md) ghi lát cắt 12/10, acceptance phiên/timeout/rate limit/database và giới hạn kiểm chứng.

[UI sạch và skeleton](24-CLEAN-UI-SKELETON.md) ghi tải theo vùng dữ liệu, reduced-motion và kiểm chứng lỗi/retry.
[Mobile và PWA](23-MOBILE-PWA.md) ghi layout điện thoại, cài màn hình chính, chính sách offline và nghiệm thu.
[Trang công khai và tài khoản](22-PUBLIC-AND-ACCESS-UI.md) ghi route, UI/UX, chuyển động Three.js/GSAP, skill tham khảo và giới hạn nghiệm thu.

## Nghiên cứu và mở rộng 07/10/2026

**Phạm vi đã chốt:** theo trao đổi tiếp theo và yêu cầu “tiến hành làm ngay”, triển khai web app HRM nhiều cơ sở, tham khảo iPOS HRM. Đặt món/POS/KDS/kho/CRM/kế toán ở hướng mở rộng, không triển khai trong đợt HRM này. Quản lý cơ sở dùng grant theo ADR-009, giữ ba role chính.

Lát cắt đã thực thi mới: [nghỉ phép](17-LEAVE-AND-STAFF-OPERATIONS.md), [giao việc/checklist](18-TASKS-AND-CHECKLISTS.md); trạng thái và phần còn thiếu ở [STATUS](STATUS.md).

[Các lựa chọn hosting, khuôn mặt và AI](20-PROVIDER-OPTIONS.md) ghi phương án đề xuất để người dùng chọn, chưa phải cấu hình production đã nghiệm thu.

[Công điều chỉnh và lương cơ bản](21-ACTUAL-WORK-AND-BASIC-PAYROLL.md) ghi lát cắt thực thi T19a/T22a/T23a và giới hạn còn lại của chấm công/payroll.

[Nghiên cứu iPOS](../docs/research/IPOS-2026-10-07.md) và [plan phát triển](15-IPOS-PRODUCT-EXPANSION.md) ghi yêu cầu mới. Có ma trận HRM và thiết kế mở rộng POS/QR/KDS/kho/CRM/Booking/kế toán. Phạm vi triển khai toàn hệ sinh thái đang được làm rõ; các module đó chưa có code. Các mô tả ngoài phạm vi cũ là baseline lịch sử, không phủ nhận yêu cầu trực tiếp mới.

## Quyết định mới: role và giờ thực

Ba vai trò nhân viên/chủ cơ sở/quản trị viên thay cấp1/2/3. Xem [rule quyền](../docs/architecture/ROLE-RULES.md) và [chấm công, lương, thiệt hại](14-ATTENDANCE-PAYROLL-INCIDENTS.md). Ownership/quản lý cơ sở đã triển khai; các module tài chính/chấm công vẫn là kế hoạch.


Bộ kế hoạch dành cho Trần Đình Bảo Khang, đề tài **Thiết kế và xây dựng hệ thống quản lý nhân viên cho các cơ sở kinh doanh đồ ăn – thức uống**, GVHD ThS. Đỗ Hoàng Nam. Lập ngày 05/10/2026. Đây là kế hoạch thiết kế và triển khai; chưa phải hệ thống đã xây dựng hay kết quả thực nghiệm.

Hướng đề xuất: website quản lý ca làm có phân quyền, lịch không trùng, tối ưu có thể giải thích, giao diện quản lý trên desktop và nhân viên trên điện thoại. Hoàn thành chức năng trong tờ nhiệm vụ trước; RAG hỏi đáp quy định là phần mở rộng, có cổng quyết định theo tiến độ.

## Thứ tự đọc

1. [Nguồn và phạm vi](00-SOURCES-AND-SCOPE.md): nội dung bắt buộc, đề xuất, giả định.
2. [Yêu cầu và nghiệm thu](01-REQUIREMENTS.md): ma trận truy vết và phân quyền.
3. [Workflow nghiệp vụ](02-WORKFLOWS.md): đăng ký, lập lịch, công bố, đổi ca.
4. [Kiến trúc](03-ARCHITECTURE.md), [dữ liệu và API](04-DATA-AND-API.md).
5. [Tối ưu và AI](05-SCHEDULING-AND-AI.md), [RAG](06-RAG.md).
6. [UI/UX](07-UI-UX.md), [cấu trúc file](08-REPOSITORY.md).
7. [Lộ trình](09-ROADMAP.md), [backlog Agent](10-AGENT-BACKLOG.md).
8. [Kiểm thử và đánh giá](11-VALIDATION.md), [báo cáo và bàn giao](12-THESIS-AND-HANDOVER.md).

Agent triển khai đọc thêm [AGENTS.md](../AGENTS.md) và [skill hoạch định](../.agents/skills/karpathy-thesis-planning/SKILL.md). Skill ở phạm vi dự án; không thay đổi cài đặt skill toàn máy.

## Quyết định trọng tâm

- Giữ React + Vite + TailwindCSS, FastAPI, PostgreSQL + SQLAlchemy, JWT/RBAC, OR-Tools và Docker đúng tờ nhiệm vụ.
- Monolith có module rõ ràng, một database; thêm worker riêng cho solver để không chặn API.
- AI API hỗ trợ giải thích/gợi ý trên tập nhân viên đã kiểm tra. Backend và OR-Tools chịu trách nhiệm tính hợp lệ; người quản lý phê duyệt công bố.
- Thống kê **giờ được phân công**, không gọi là giờ công thực tế khi chưa có chấm công.
- Phạm vi triển khai mặc định một doanh nghiệp, một cơ sở; mô hình có `business_id`, `branch_id` để không phải sửa toàn bộ dữ liệu nếu mở rộng. Đa doanh nghiệp và đa cơ sở vận hành đầy đủ chưa thuộc MVP.
- Ngân sách thời gian dự kiến 20–25 giờ/tuần cho một sinh viên; cần điều chỉnh sau tuần khảo sát. Không có cam kết điểm số hay hiệu năng trước thực nghiệm.

## Việc bắt đầu

Trong 05–09/10: xác minh yêu cầu với GVHD, khảo sát 1–2 cơ sở nếu tiếp cận được, lập biên bản giả định nếu chưa khảo sát, dựng wireframe hai vai trò và chạy thử mô hình ca qua đêm. Khi triển khai, bắt đầu task T01 trong backlog; không triển khai tất cả module cùng lúc.

## Mở rộng theo yêu cầu 06/10/2026

[Plan nhiều cơ sở, quản lý ba cấp và QR](13-MULTI-BRANCH-AND-QR.md) mở rộng mặc định một cơ sở/hai vai trò. Phân cấp đang chờ chốt, chưa triển khai.

## Bảo vệ request và giảm tải 08/10/2026

[Plan25 Redis/load balance](25-SECURITY-REDIS-LOAD-BALANCE.md), [ADR-013](../docs/architecture/ADR-013-REDIS-API-REPLICAS.md) và [hướng dẫn vận hành](../docs/operations/SECURITY-REDIS-LOAD-BALANCE.md). Phạm vi theo yêu cầu trực tiếp; trạng thái kiểm chứng theo STATUS, không suy ra production từ plan.

## Thương hiệu KHub — 13/10/2026

[Plan27 KHub](27-KHUB-BRAND.md) và [quy chuẩn nhận diện](../docs/branding/KHUB.md). Trạng thái thực theo STATUS và evidence kiểm chứng, không suy production từ rebrand.


## Mô hình nhân viên trang tài khoản — 13/10/2026

[Plan28](28-AUTH-WORKFORCE-VILLAGE.md) thay ly café bằng sa bàn nhân viên chuyển động; trạng thái và bằng chứng theo STATUS.

[Triển khai toàn bộ sidebar HRM](32-HRM-SIDEBAR-EXECUTION.md): yêu cầu18/11, 14 nhóm theo ảnh; nghiệm thu tuần tự, không chuyển mục khi mục trước chưa đạt. Trạng thái thực trong STATUS.

[Đổi tên kỹ thuật KHub](36-KHUB-TECHNICAL-NAMING.md): cấu hình, SQL roles, namespace và hướng dẫn tạo database thủ công; trạng thái theo STATUS.

[Admin Console riêng](37-ADMIN-CONSOLE.md): giao diện nền tảng và bản thiết kế độc lập; trạng thái theo STATUS.

[Đối chiếu iPOS trực tiếp theo từng trang](38-IPOS-PAGE-BY-PAGE.md): yêu cầu23/11, bắt đầu bảng lương chi nhánh, tuần tự theo gate plan32; kết quả thực ở STATUS.

[Ứng dụng nhân viên riêng](39-EMPLOYEE-APP.md): ý tưởng, tính năng/nguồn dữ liệu, ranh giới quyền và triển khai28/11.
[Danh sách nhân viên và nhập Excel](40-EMPLOYEE-DIRECTORY-EXCEL.md): bảng theo ảnh, form hồ sơ và preview/commit atomic; đơn giá PARTTIMEgiờ/FULLTIMEtháng, trạng thái thực trong STATUS.

[Khub HRM mobile](43-KHUB-HRM-MOBILE.md): giao diện nhân viên/chấm công điện thoại theo13ảnhthamchiếu, màu vàbốcụcKHub; kếtquảtheoSTATUS.

30/11 native attendance đượcngườidùngủyquyền: Android/iOS Capacitor8.6.3 dự ánfrontend/android vàfrontend/ios, đọcWiFi bằngnativeAPI. Scope ngoại lệbaseline39PWA đượcghi ADR025. Chưa tựdeploy/domain/signing hoặc coiAPKshell thànhappchạythật. Vậnhành: docs/operations/MOBILE-WIFI-ATTENDANCE.md.
[Cài đặt chủ cơ sở theo ảnh](44-OWNER-SETTINGS.md): sáu nhóm, cấu hình và các enforcement đã nối; phần chưa hỗ trợ/policy chờ xác nhận, bằng chứng ở STATUS.

[Thanh toán nâng cấp gói SePay](45-SUBSCRIPTION-PAYMENTS.md): yêu cầu ngân hàng/thẻ quốc tế 03/12; acceptance checkout/IPN/đơn hàng/quyền dịch vụ, đang xác định tích hợp SePay cũ và chốt giá/policy.

[Duyệt lịch và cấu hình đăng ký theo ảnh](47-REGISTRATION-REVIEW-CONFIGURATION.md): ngày/tuần/tháng, giờ, ca và quyền; kết quả theo STATUS.

[Danh mục Chức vụ theo ảnh](48-POSITIONS-CATALOG.md): bảng/form/mẫu quyền CMS, logic CRUD/lọc/phân trang và giữ quyền hồ sơ độc lập; kết quả trong STATUS.

[AI API KHub — tài liệu tích hợp](../docs/operations/KHUB-AI-API.md): system prompt gợi ý nhân viên theo luật KHub, contract JSON/validation, dữ liệu giả danh; độc lập RAG hướng dẫn và không phải fine-tuning. Kết quả kiểm chứng ở STATUS.

[Nhóm chat, tác vụ và kết quả chấm công](50-CHAT-ACTIONS-ATTENDANCE-RECEIPT.md): ba ảnh tham chiếu04/12, migration0066, quyền tệp/bình chọn/nhắc hẹn và kiểm chứng responsive.

[Hồ sơ cá nhân và giấy tờ theo ảnh](51-PROFILE-DETAIL-IDENTITY-DATES.md): trang chi tiết chung, CCCD/hộ chiếu riêng tư và DateInput gõ/chọn nhanh; kiểm chứng trong STATUS.

[Chính sách bảo mật web/mobile](52-PRIVACY-POLICY-ACKNOWLEDGEMENT.md): trang công khai, checkbox trước tài khoản/email, phiên bản backend và đối chiếu pháp luật05/12/2026; kết quả trong STATUS.

[Quên mật khẩu qua mã email](53-PASSWORD-EMAIL-RESET.md): hai bước email/mã/mật khẩu mới, giới hạn mã và điều kiện SMTP; trạng thái thực trong STATUS.
