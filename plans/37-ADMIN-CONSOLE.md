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
