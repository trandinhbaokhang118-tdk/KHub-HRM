# Khub HRM — ứng dụng chấm công nhân viên trên điện thoại

30/11/2026. Yêu cầu trực tiếp, nguồn tham chiếu read-only `asset/user_chamcong` gồm13ảnh. Kế thừa plan14/23/39, T19–T24. Không dùng ảnh nguồn làm assets hoặc sao chép nội dung tài khoản.

Thiết kế riêng: nền giấy ấm KHub, cam đất cho hành động chấm công, xanh lá dịu cho công đã duyệt, chữ Be Vietnam Pro. Trang Hôm nay có ngày/đồng hồ thiết bị, CTA vào/ra, ca công bố và công việc thật. Điều hướng dưới Hôm nay/Tiện ích/Thông báo/Cá nhân. Không dùng cảnh/banner hoặc bộ icon minh họa của app tham chiếu.

Phạm vi thực thi: React/PWA hiện có, tên cài đặt Khub HRM; không native APK/IPA hoặc store. Employee thường giữ shell riêng; owner/delegate/admin không thay quyền/shell. Route attendance của employee mở trang3tab Chấm công/Bảng công/Yêu cầu. Reuse AttendanceCapture(passkey/GPS/camera), AttendanceCalendar và AttendancePage corrections; không tự duyệt, không sửa timestamps/proof backend, không coi giờ ca là check-in. Thu gọn cài đặt thiết bị vào disclosure dễ mở; lý do lỗi/thiếu cấu hình, khôngca, offline vẫn hiển thị thật.

Files dự kiến: EmployeeMobile.tsx/CSS (home/nav/tác vụ/cá nhân/attendance), EmployeeHome (tái dùng thông báo), App route/header cho employee, AttendanceDevice compactmode, AttendancePage hideCapture, MobileApp/manifest/index tên app. Không schema/API mới. Bản tin/thông báo là in-app; không thêm chat, referral, ví hoặc tự tăng lương từ ảnh.

Acceptance: mobile360/390/desktop1440 khôngoverflow toàntrang, hitarea44, bottomsafearea; điều hướng thật khôngcheCTA, loading/empty/error/retry. Home lấy open_session từ backend; caquađêm phânbiệt côngthực. Tab chấm công cóhướngdẫn cấuhình/khôngprovider khôngbypass; formbổsung gửi1POSTawareUTC/chờduyệt. Ownerkhôngđổishell. PWA name/startURL/iconkhớpKHub, khôngcacheAPI/offlinequeue. Typecheck/lint/browserfixture; khôngchứngnhậnthiếtbịthậttừmock. Giữ nguồn và tài liệu upload, ghi STATUS/evidence và giới hạn HTTPS/UAT thực.

## Phần tiếp theo được yêu cầu trực tiếp

Người dùng yêu cầu code tiếp những ảnh còn thiếu trước khi tự test. Phạm vi mới thay các loại trừ chat/API/schema ở baseline phía trên: [ADR026](../docs/architecture/ADR-026-EMPLOYEE-MOBILE-SERVICES.md). Backend employee_mobile/models/migration0044/routepolicy; frontend EmployeeServices, EmployeeMobile, App, AttendanceDevice, HeaderTools và CSS. Chat cá nhân/nhóm có dữ liệu thật, lịch sử ca và modal sau checkin/out thành công, chia sẻ, yêu cầu tạm ứng/trao đổi lương/góp ý có owner xử lý, lịch sử đơn giá own, đổi chi nhánh và nền. Không triển khai tự tăng/giữ/trừ lương hoặc referral thưởng khi chưa có policy. Acceptance quyền private/scope/replay/race/khôngảnhhưởngpayroll bằng PG và checksfrontend; deviceUAT để người dùng thực hiện sau như yêu cầu. Không ghi mẫu tài chính vào DBứngdụng.

## Chỉnh home theo home_user và ảnh check-in/out
30/11: mobileCTA khôngmũitên/mởbottomsheetassignment+WiFi/BSSID/map/Đồngý; statusopenserverđổiCheck-outca; checkoutproofthànhcôngmởkếtquảfullviewport. Khôngbypasssecurity/côngtựduyệt. Tiêuchífit4tiles2x2/navigate/thànhcôngserver/thấtbạigiữtrạngthái, bằngchứngSTATUS.

## Tin nhắn vận hành theo asset/tinnhan30/11
Trangmessagesheaderownkhônglegacybrand, operationentryđầu, actionnew/group/channel; operationsAPIreadprojectionownnotices/ownattendance/serviceRequestsown-hoặcownerbranch/owncorrections/activepublishedrevisions. Poll15s, filter5nhóm/readownnotice/retry/linkdetail; khôngsửanộidungnguồn hoặcgọipollingpush. Backendscope/privatedraft kiểmPG, khôngmigrations.
