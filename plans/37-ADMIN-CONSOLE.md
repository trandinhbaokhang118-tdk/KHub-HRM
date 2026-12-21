# Admin Console — 23/11/2026

Yêu cầu: thiết kế và mock UI admin riêng, báo cáo trực quan, chi tiết và phân quyền. Dùng product-ui-ux/skill dự án. Giả định giữ admin nền tảng theo ROLE-RULES: không đọc lương, hồ sơ nhân sự, nội dung hợp đồng của tenant. Không tạo DB/testDB/seed. Không đổi role qua UI khi chưa có API cho phép.

Acceptance: shell riêng responsive, overview với chart từ metadata được phép, drill-down doanh nghiệp/cơ sở, báo cáo theo module, ma trận role, MFA, export dữ liệu đang xem, search/filter/empty/error/loading. Luồng live dùng endpoint hiện có và giữ MFA gate; bản thiết kế độc lập qua entry Vite chỉ dành phát triển, dữ liệu minh họa không fallback vào live và không có trong dist chính. Preview tương tác bằng state, không mô phỏng ghi dữ liệu thành công. Verify typecheck/lint và browser 1440/390, tab navigation/filter/drilldown/export/overflow/error. Chưa chứng nhận DB runtime do người dùng tự tạo DB.

Files: frontend/src/admin/* (shell/charts/style/data design), frontend/admin-design.html (entry riêng), App.tsx thay admin header cũ bằng workspace; docs/STATUS/evidence. Không đổi backend/RBAC/schema.

Kết quả UI local: typecheck/lint pass; browser1440/390 và MFA/empty/error/retry fixture pass, ảnh đã xem. Không builddist/PG hoặc tạo dữ liệu. Evidence docs/verification/ADMIN-CONSOLE-2026-11-23.md.

## Mở rộng Admin cấp hệ thống —02/12/2026
Yêu cầu trực tiếp mở rộng admin trên owner/employee. Task AC02 (nối T02/T09/T11): dashboard nhiều biểu đồ độc lập, tài khoản tập trung, trạng thái có version/lý do/audit và thu hồi phiên; cài đặt singleton có version, nội dung trang chủ whitelist; vận hành DB và chính sách backup. File dự kiến admin/*, backend admin_operations/platform_settings, models/migrations0054–0055, main/security, LandingProduct, tests và evidence. Không thay dữ liệu nguồn hoặc tự deploy.
Acceptance: admin MFA mới đọc/ghi, owner/employee403, không đổi role/admin target, stale409, session bị khóa mất quyền, audit bất biến; cài đặt public chỉ homepage whitelist; biểu đồ không dùng thống kê giả; responsive390/1440 và form save/error/history. Backup policy lưu thật nhưng không đồng nghĩa worker tạo backup; diễn tập restore ở DB độc lập là nghiệm thu vận hành riêng. Tham khảo Carbon dashboard/chart types và PatternFly dashboard, không sao chép dữ liệu ví dụ vào live.

## Tạm tắt MFA local —02/12/2026
Theo yêu cầu trực tiếp: marker ignored .run/mfa-login-paused chỉ áp dụng APP_ENV=development, kiểm động mỗi request. Login password/Google bỏ OTP khi pause, không ghi mfa_verified=true giả. /me bổ sung mfa_required, admin UI/API dùng policy thống nhất. Xóa marker để bật lại; production luôn enforce dù có marker. Không xóa MFAsecret/recovery hoặc đổi role/quyền nghiệp vụ. Test fixture tách marker tmp để local pause không vô hiệu hóa test MFA mặc định.

02/12 đồng bộ brand theo ảnh: bỏ k-blue tự dựng, dùng BrandLogo/khub-wordmark approved trên nền trắngấm. Accent nút/nav/chart chính cam#b63d1c, hover#923015; semantic chartgreen/violet giữ phân biệt nhóm. Controls dùng SF/system token chung, fallback cùng stack cho entrypreview không nạp tokenapp. Acceptance logođúngsrc/loaded, navcam/fontstack, nooverflow3901440; không sửa artworknguồn hoặc backend/quyền.

02/12 ưu tiên dashboard: KPI đầu tiên Cầnxemxét rồi doanhnghiệp/tổngcơsở/cơsởhoạtđộng, đứng trước banner. Chữnhãn13–14px/phụ12px, heading16px, nút>=40/44mobile; trạngtháixanhlá/khóavàng, camchoaction/brand. Thêm3chart từmetadata thật: histogram nhómquymô, completeness từngtrường và matrix2×2 trạngthái doanhnghiệp/chủ. Không fabricatedtrends/uptime. Acceptance390/1024/1440 sốchart khớpfixture, ưu tiênđầu, nooverflow/noerrors, keyboard/regression.

## AC03: quản trị dữ liệu và biên tập trực quan —02/12/2026
Yêu cầu: thu nhập cần xác nhận nguồn, quyền CRUD theo tài nguyên chặt, nút backup có trạng thái thật, chỉnh trang công khai trực tiếp theo vùng và kéo thả đơn giản. Acceptance: role/session/object/version/origin recheck; không mở privatebusiness data, không harddeleteaudit; editor dùng chung renderer với public/preview, hover+focus/touch tools, reorder+keyboard, safe font/color/size enum/range và lưuversion/reason; backend từchối field lạ/HTMLCSSexec. Backup fixed destination/servercredentials không publicarchive, mật khẩu+lýdo và jobmetadata thật; kiểmarchive không giả restoreverified. Khôngrestore đèDB/deploy/cloudchanges. Thu nhập chưa có nguồnkhông hiểnthị sốgiả.

## AC04: tài khoản nhân viên và quyền tại cơ sở —02/12/2026
Theo yêu cầu trực tiếp bổ sung sau UI sidebar: tài khoản nhân viên có thêm/sửa/cập nhật/xóa quyền truy cập; nhóm cơ sở có thêm/sửa/ngừng hoạt động và cấp/thu hồi vai trò nghiệp vụ. Xóa là ngừng truy cập/hoạt động có thể xem xét mở lại, không hard-delete dữ liệu đang được lịch/công/lương tham chiếu. Không đổi role chính hoặc cấp admin qua UI.
Files: admin_resources.py/router, AdminAccounts/AdminBranches/AdminBranchAccess/AdminPagination/styles, ROLE-RULES/ADR028, test_admin_resources.py và browser verifier riêng. Dùng model hiện có, không đổi schema. Acceptance: admin MFA/live-session/origin; employee/owner403; whitelist hành động, target cùng doanh nghiệp, role cùng cơ sở; stale409/race một commit; thay quyền thu hồi phiên, audit bất biến; pagination tài khoản/lịch sử/cơ sở/vai trò/grants/candidates; màu đỏ nguy hiểm, xanh mở lại, điều hướng neutral và trạng thái selected rõ; browser390/1440 không overflow root. Metadata audit lý do5–50 ký tự theo giới hạn action80; lịch sử quyền lưu snapshot. Thực tế kiểm chứng theo STATUS/evidence, chưa coi là đã đạt trước khi chạy.

## AC05: thu nhập rõ kỳ và thời điểm —02/12/2026
Theo ảnh: thiết kế lại AdminRevenue ở overview và trang sổ thu; thẻ gross xanh lá/reversal vàng/net xanh dương, CTA cam và refresh xanh đậm. Bộ chọn kỳ có tháng trước/sau/tháng hiện tại, khoảng ngày đầu-cuối theo HCM, UTC+7 và giải thích ranh giới kỳ. Form bắt buộc ngày/giờ thu thực tế, preview ngày giờ/kỳ trước lưu, convert offset+07 rõ và từ chối tương lai; bảng hiện datetime gồm giờ/phút/giây, phân trang và empty state. Không thay cách tính tổng, backend/schema hay ghi chứng từ thật. Acceptance fixture390/1440 create/reverse/noerrors/nooverflow và assert23:45HCM→16:45Z, ESLint/typecheck/format/diff. Evidence thực theo STATUS.

## AC06 — Dashboard xu hướng ưu tiên biểu đồ —02/12/2026
Theo yêu cầu trực tiếp: đặt biểu đồ gross/reversal/net lên đầu trước KPI; bộ chọn ngày/tháng/quý/năm theoHCM, polling60s có toggle/refresh/cậpnhật timestamp; số và% tănggiảm so kỳtrước, nhậnđịnh theo dữliệu, nền thẻ khácmàu và badgewhite. API /admin/analytics readonly tổnghợp SQL theohour/day/month, periodUTC+7[start,end), partial so cùngcalendarposition capmonthend, null% khi base<=0; future buckets đánhnhãn chưađến thay vì kếtluận0. Totalsusers employee+owner khôngadmin/currentactive vàshareowners; chưaaccountcreationhistory nên khôngfakegrowthuser. KHubinternal khôngđạidiệnthịtrường.
AdminAnalytics/AdminConsole/AdminWorkspace/AdminDataCharts và admin_analytics.py/main cùngtests/verifier. Khôngmigration/schema/ghi dữliệu/nguồnngoài. Primarychartload independent metadata; secondaryIntersectionObserver, countuprAF850ms onlydata, reducedmotion immediate, screenshotfixture sốminhhọa. Acceptance PGboundary/leap/partial/auth, browser390/1440mode/delta/zero/future/keyboard/errorretry/nooverflow, types/lint/format. Thực tế STATUS.

## AC07 — Điều hành liên doanh nghiệp

Kiểm kê từ sidebar owner và plan32/44. Admin hiện có danh mục doanh nghiệp/cơ sở, tài khoản, quyền theo cơ sở, đăng ký ca, thu phí nền tảng, báo cáo, nhật ký, cấu hình và sao lưu. Lộ trình mở rộng theo từng nhóm:

| Nhóm owner | Mục điều hành admin dự kiến | Nguồn và tiêu chí |
|---|---|---|
| Nhân viên, tuyển dụng, hợp đồng, danh mục | Quy mô đội ngũ, tuyển dụng, hạn hợp đồng, danh mục theo cơ sở | Đếm theo trạng thái; chi tiết theo tài nguyên và quyền riêng |
| Lịch, chấm công, yêu cầu | Ca thiếu người, đăng ký, ngoại lệ, yêu cầu chờ | Phân biệt lịch phân công với công thực đã duyệt; giữ kiểm tra xung đột và audit |
| Công việc, truyền thông | Tiến độ, quá hạn, phạm vi thông báo | Tổng hợp theo cơ sở và kỳ, giữ quy trình phê duyệt |
| Lương, cấu hình lương, báo cáo | Kỳ lương, trạng thái chốt, chi phí lao động | Chỉ công đã duyệt dùng tính lương; truy cập tài chính cá nhân cần chính sách riêng |
| Thiết lập doanh nghiệp | Chính sách, cấu hình theo doanh nghiệp/cơ sở | Version, lý do, audit và kiểm tra scope cho từng thao tác |
| Nền tảng | Thu phí, tài khoản chủ, quyền, thương hiệu, backup | Sổ thu hiện có một nguồn phí dịch vụ; chỉ thêm nguồn và biểu đồ khi có ledger phân loại thật |

Triển khai theo thứ tự: nhóm sidebar và tách màn hiện có → tổng hợp liên doanh nghiệp có chọn scope → quyền đọc và ghi từng tài nguyên → nghiệm thu PostgreSQL theo role, đối tượng, audit và giao dịch đồng thời. Admin dùng định danh riêng, không mượn phiên owner. Dữ liệu lương, hợp đồng, sinh trắc cần chốt phạm vi đọc/ghi riêng theo ROLE-RULES. Mỗi mục mới chỉ đưa vào sidebar khi có luồng thật. UI dùng SF Pro Display với fallback hệ thống, xanh biển cho mục đang chọn và màu nút theo ý nghĩa thao tác.

## Bổ sung theo yêu cầu trực tiếp · ERR-196

[ADR-034](../docs/architecture/ADR-034-ADMIN-PROMOTION.md) bổ sung chọn chi nhánh và nhân viên, cấp lại quyền nghiệp vụ, nâng tài khoản cụ thể lên chủ cơ sở mới hoặc Admin, thu hồi Admin về vai trò gốc. Tiêu chí gồm chặn tự nâng quyền, thu hồi phiên cũ, tránh tạo trùng cơ sở khi gửi đồng thời và giữ chủ cũ.
