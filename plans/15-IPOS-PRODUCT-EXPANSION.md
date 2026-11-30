# Phát triển theo hướng iPOS

## Phạm vi thực thi đã chốt

Người dùng lo đặt món làm rộng đề tài, đồng ý tiến hành theo đề xuất HRM nhiều cơ sở. T25–T30 và plan14 là phạm vi thực thi. P01–P08 giữ tham khảo, chưa triển khai. ADR-009 chọn quản lý cơ sở bằng grant cho employee, giữ role employee/owner/admin, thay đề xuất thêm role thứ tư trong phần hoạch định bên dưới.

Yêu cầu trực tiếp 07/10/2026: nghiên cứu iPOS, mở rộng tính năng, code sạch và nâng chất lượng thị giác. Nguồn và khoảng trống ở [nghiên cứu](../docs/research/IPOS-2026-10-07.md). Người dùng đang tìm hiểu luồng đặt món; chưa chốt việc triển khai toàn hệ sinh thái hay riêng HRM. Thu thập và thiết kế cả hai; triển khai phần HRM độc lập trong lúc xác định phạm vi POS.

## Quyết định cần giữ

- Tờ nhiệm vụ nhân sự vẫn là baseline để bảo vệ; tài liệu bổ sung phải đánh dấu yêu cầu sản phẩm mở rộng.
- Giữ modular monolith FastAPI/PostgreSQL, React/Vite/Tailwind; worker hiện có nhận job nặng. Không thêm microservices để khớp hình thức hệ sinh thái thương mại.
- Phân biệt system admin (người vận hành nền tảng), owner (khách hàng sở hữu doanh nghiệp), branch manager (được ủy quyền), employee. Role manager và tenant organization cần ADR/migration riêng; code hiện vẫn có ba role.
- POS cần customer, cashier, kitchen capability riêng; không cấp chúng bằng tên role HRM. Permission = actor + tenant + branch + operation + object + state.
- Không sao chép logo, giao diện hoặc source iPOS; học năng lực và xây design system của sản phẩm mình.

## Lộ trình và dependency

| Task | Phụ thuộc | Lát cắt E2E | Gate |
|---|---|---|---|
| T25 | Quyền hiện có | Tenant + mời/giao quyền manager + thu hồi | ADR, migration/backfill, JWT quyền sống, test PostgreSQL cross-tenant/revoke/race |
| T26 | T25 | Onboarding/bộ phận/hồ sơ/chuyển cơ sở | Employee có membership theo khoảng hiệu lực; lịch cũ giữ nguyên; UI/API/DB đồng nhất |
| T27 | T25/T26 | Nghỉ phép + inbox duyệt | Ledger quota, chống duyệt lặp, lịch/solver đọc nghỉ đã duyệt |
| T19–T21 | T25/T26, plan14 | Attendance và xác thực | Local event/exception trước; HTTPS/provider/device UAT mới chứng nhận xác thực thật |
| T22–T24 | Công đã duyệt, plan14 | Lương/phiếu/thanh toán/incident | Decimal, rate effective, khóa kỳ immutable; xuất/tổng ngày-tháng khớp; quyền tài chính độc lập |
| T28 | T25/T26 | Giao việc/checklist/lặp lại/ảnh | Private upload, job dedupe, quyền nhận/duyệt, mobile completion |
| T29 | T25/T26 | Nội quy, hợp đồng, nội bộ | ACL tệp, retention, version, xác nhận đọc; mẫu pháp lý được khách xác nhận |
| T30 | T19–T29 | Báo cáo/entitlement/handoff HRM | Restore schema hiện hành, UAT phone, Docker/HTTPS, provider và hướng dẫn vận hành thật |
| P01 | Chốt phạm vi POS, T25 | Menu/topping/combo/giá/kênh | Catalog dùng chung/override cơ sở; không sửa giá lịch sử đơn |
| P02 | P01 | Bàn/đơn/POS/QR | State machine, món snapshot, idempotency; QR không cấp quyền thanh toán |
| P03 | P02 | Bếp/bar/KDS | Send/accept/cook/ready/served, event order, reconnect; giới hạn sửa sau bắt đầu chế biến |
| P04 | P02/P03 | Thu tiền/chốt ca/hoàn tiền | Decimal, payment ledger, signed webhook, callback dedupe, settlement; không tin redirect client |
| P05 | P01/P04 | Kho/mua hàng/công thức/giá vốn | Stock ledger, quy đổi, hủy/chuyển/kiểm kê, transaction; không trừ kho hai lần |
| P06 | P02/P04 | Booking/CRM/loyalty/voucher | Capacity booking, consent khách, points ledger, voucher atomic/replay protection |
| P07 | P04/P05 | Accounting/thuế/hóa đơn | Chart of accounts, balanced journal, khóa kỳ; review chuyên môn và provider hợp đồng |
| P08 | P02–P07 | Online/đối tác/thiết bị/offline | Sandbox đối tác, printer gateway, offline conflict/recovery, end-to-end reconciliations |

Không ước lượng ngày hoàn thành toàn hệ sinh thái khi chưa có policy/gói sản phẩm/thiết bị và độ sâu nghiệp vụ. Không gọi một tab UI có dữ liệu mẫu là module hoàn thành.

## Thiết kế dữ liệu mở rộng

`organizations`, `organization_memberships`, `branch_memberships` có effective range/capabilities là nền tảng đề xuất. Owner đang dùng `branch_ownerships`; migration không tự nâng demo owner thành platform admin. Chính sách quản lý tài chính phải được owner giao rõ. Admin không đọc mặc nhiên mặt/phiếu lương/dữ liệu kinh doanh; hỗ trợ đặc biệt cần lý do, thời hạn và audit.

HRM tách `leave_ledger`, `attendance_events/sessions/approvals`, `device_credentials`, `pay_rates/payroll_runs/lines/payments`, `incidents/resolutions`, `tasks/task_runs/evidence`, `contracts/versions`. Tiền dùng Decimal với currency; timezone UTC interval, UI HCM; tệp private không chung thư mục public.

POS đề xuất `menu_items/variants/modifiers/price_versions`, `tables`, `orders/order_lines/order_events`, `kitchen_tickets`, `payments/refunds/settlements`, `stock_movements/recipes/purchase_orders`, `customers/consents/loyalty_entries`, `reservations`, `journals/journal_lines`. Mỗi module có migration/DTO/service/router riêng; không viết tất cả vào main.py.

## UI/UX và hiệu ứng

Owner: overview chuỗi → chọn cơ sở → nhân viên/lịch/công/lương/việc. Manager: chỉ cơ sở và capability được giao. Employee: hôm nay, chấm công, lịch, việc, phiếu lương. Admin: doanh nghiệp, tài khoản, gói, sức khỏe dịch vụ/audit. Customer QR: menu → giỏ → kiểm tra đơn → thanh toán/trạng thái.

Giữ xanh đậm/kem/mint, thêm vàng và tím có nhãn cho quyền; trạng thái cần chữ/icon. Thẻ và số liệu có cấp bậc, không bóng/ring quá dày. Dùng focus-within duy nhất cho search; button không nhảy vị trí khi hover. Không dùng màu trang trí làm cấp quyền. Typography 14–16px body, hit target 44px, bảng có flow mobile thay vì thu nhỏ toàn bộ desktop.

Loading skeleton có kích thước ổn định, báo lỗi thật/retry, zero-data có CTA thật, submit disabled chống lặp và thông báo thành công. Animation cup đăng nhập giữ ngắn; chỉ trạng thái trang thay đổi mới chạy transition, reduced-motion bỏ transform. Không đưa hiệu ứng vào lúc kiểm tra tiền/duyệt công khiến người dùng bỏ sót thông tin.

## Chuẩn sạch và nghiệm thu

Không thêm dependency khi HTML/CSS và component hiện có đủ. Đọc code rồi sửa theo module; DTO/types/OpenAPI/migration/docs cùng task. Không giữ menu dead-end. Status ghi `planned`, `implemented_local`, `verified_local`, `production_verified` có chứng cứ riêng. Không dùng phần trăm hoàn thành chung giữa khóa luận và toàn hệ sinh thái.

Checks mỗi lát cắt: lint/typecheck, test invariant/backend thật khi có thay đổi quyền/DB, browser desktop/mobile keyboard/loading/error; production build. Release: clean Compose, migrations mới/cũ, least-privilege runtime, backup/restore schema mới, HTTPS, monitoring, UAT tại cơ sở và nghiệm thu integration thật. Chỉ gate cuối cho phép nói deploy-ready.
