# Khub HRM — ứng dụng chấm công nhân viên trên điện thoại

30/11/2026. Yêu cầu trực tiếp, nguồn tham chiếu read-only `asset/user_chamcong` gồm13ảnh. Kế thừa plan14/23/39, T19–T24. Không dùng ảnh nguồn làm assets hoặc sao chép nội dung tài khoản.

Thiết kế riêng: nền giấy ấm KHub, cam đất cho hành động chấm công, xanh lá dịu cho công đã duyệt, chữ Be Vietnam Pro. Trang Hôm nay có ngày/đồng hồ thiết bị, CTA vào/ra, ca công bố và công việc thật. Điều hướng dưới Hôm nay/Tiện ích/Thông báo/Cá nhân. Không dùng cảnh/banner hoặc bộ icon minh họa của app tham chiếu.

Phạm vi thực thi: React/PWA hiện có, tên cài đặt Khub HRM; không native APK/IPA hoặc store. Employee thường giữ shell riêng; owner/delegate/admin không thay quyền/shell. Route attendance của employee mở trang3tab Chấm công/Bảng công/Yêu cầu. Reuse AttendanceCapture(passkey/GPS/camera), AttendanceCalendar và AttendancePage corrections; không tự duyệt, không sửa timestamps/proof backend, không coi giờ ca là check-in. Thu gọn cài đặt thiết bị vào disclosure dễ mở; lý do lỗi/thiếu cấu hình, khôngca, offline vẫn hiển thị thật.

Files dự kiến: EmployeeMobile.tsx/CSS (home/nav/tác vụ/cá nhân/attendance), EmployeeHome (tái dùng thông báo), App route/header cho employee, AttendanceDevice compactmode, AttendancePage hideCapture, MobileApp/manifest/index tên app. Không schema/API mới. Bản tin/thông báo là in-app; không thêm chat, referral, ví hoặc tự tăng lương từ ảnh.

Acceptance: mobile360/390/desktop1440 khôngoverflow toàntrang, hitarea44, bottomsafearea; điều hướng thật khôngcheCTA, loading/empty/error/retry. Home lấy open_session từ backend; caquađêm phânbiệt côngthực. Tab chấm công cóhướngdẫn cấuhình/khôngprovider khôngbypass; formbổsung gửi1POSTawareUTC/chờduyệt. Ownerkhôngđổishell. PWA name/startURL/iconkhớpKHub, khôngcacheAPI/offlinequeue. Typecheck/lint/browserfixture; khôngchứngnhậnthiếtbịthậttừmock. Giữ nguồn và tài liệu upload, ghi STATUS/evidence và giới hạn HTTPS/UAT thực.

30/11 bổ sung: trên viewport mobile, employee shell ẩn thanh thương hiệu/tài khoản cũ dùng chung ở mọi route; bottom navigation và header riêng của nội dung trang vẫn hoạt động. Desktop giữ header hiện hành. Kết quả ma trận route thực tế xem [STATUS](STATUS.md) và [evidence](../docs/verification/employee-header-mobile-2026-11-30/results.json).

## Phần tiếp theo được yêu cầu trực tiếp

Người dùng yêu cầu code tiếp những ảnh còn thiếu trước khi tự test. Phạm vi mới thay các loại trừ chat/API/schema ở baseline phía trên: [ADR026](../docs/architecture/ADR-026-EMPLOYEE-MOBILE-SERVICES.md). Backend employee_mobile/models/migration0044/routepolicy; frontend EmployeeServices, EmployeeMobile, App, AttendanceDevice, HeaderTools và CSS. Chat cá nhân/nhóm có dữ liệu thật, lịch sử ca và modal sau checkin/out thành công, chia sẻ, yêu cầu tạm ứng/trao đổi lương/góp ý có owner xử lý, lịch sử đơn giá own, đổi chi nhánh và nền. Không triển khai tự tăng/giữ/trừ lương hoặc referral thưởng khi chưa có policy. Acceptance quyền private/scope/replay/race/khôngảnhhưởngpayroll bằng PG và checksfrontend; deviceUAT để người dùng thực hiện sau như yêu cầu. Không ghi mẫu tài chính vào DBứngdụng.

## Chỉnh home theo home_user và ảnh check-in/out
30/11: mobileCTA khôngmũitên/mởbottomsheetassignment+WiFi/BSSID/map/Đồngý; statusopenserverđổiCheck-outca; checkoutproofthànhcôngmởkếtquảfullviewport. Khôngbypasssecurity/côngtựduyệt. Tiêuchífit4tiles2x2/navigate/thànhcôngserver/thấtbạigiữtrạngthái, bằngchứngSTATUS.

## Tin nhắn vận hành theo asset/tinnhan30/11
Trangmessagesheaderownkhônglegacybrand, operationentryđầu, actionnew/group/channel; operationsAPIreadprojectionownnotices/ownattendance/serviceRequestsown-hoặcownerbranch/owncorrections/activepublishedrevisions. Poll15s, filter5nhóm/readownnotice/retry/linkdetail; khôngsửanộidungnguồn hoặcgọipollingpush. Backendscope/privatedraft kiểmPG, khôngmigrations.


## Nhịp hover/chọn xanh dương cho Tin nhắn
Trang Tin nhắn và Tin nhắn vận hành dùng cùng nhịp hover/chọn với thẻ lối tắt trang chủ: chuyển màu 150ms, nền xanh nhạt/viền xanh khi rê và nút lọc đang chọn dùng xanh dương đậm. Đồng bộ màu icon, liên kết, focus ring và nút phụ trong phạm vi trang này; giữ hiệu ứng nhẹ, không dịch vị trí. Tôn trọng reduced-motion. CSS scoped `.hrm-messages`; các trang còn lại không đổi.

## Trung tâm yêu cầu nhân viên —30/11/2026

Theo yêu cầu và 4 ảnh: lối tắt Yêu cầu ở trang chủ mở Trung tâm yêu cầu; Tác vụ bỏ nhóm yêu cầu trùng, giữ nhóm Công việc được giao. Trung tâm gom trạng thái own từ bổ sung công, nghỉ, đổi ca, hồ sơ, tạm ứng, điều chỉnh lương, góp ý và yêu cầu dịch vụ; có lọc tất cả/chờ duyệt và danh mục form theo nhóm. Form bổ sung công tái dùng attendance corrections; leave/swap/profile/advance/salary review/feedback dùng luồng hiện hữu. Đi muộn/về sớm/ra ngoài/nhờ làm thay/xoay ca tạo `StaffServiceRequest` có loại/ngày/giờ/lý do để chủ cơ sở xử lý, không tự sửa công hoặc lịch. `details` JSONB và kind mới qua migration0045; GET `/mobile/my-requests` chỉ trả dữ liệu của nhân viên gọi, tối đa200, không cho owner gọi route. Form dùng hierarchy chữ hệ thống, chữ tối, trạng thái màu có nhãn. Cần giữ history, quyền riêng tư, idempotency và kiểm tra interval thời gian; PostgreSQL là nguồn trạng thái thật.

## Thông báo nổi và push khi đóng app —30/11/2026
Người dùng xác nhận cả foreground/background. ADR027 mở rộng baselineinapp: bannerKHub/nội dungđộng/link/nhắcca published; nativeCapacitorFCM/APNs, đăngkýtokenprivategắnphiên, queuePostgreSQLretryworkerhiệnhữu/migration0047. Web/PWAchỉforeground, nativecầnprovider/signing/OSpermission. Khôngtriểnkhaihoặctựgửi tới người dùng khi chưa có cấu hình. Hướngdẫn docs/operations/MOBILE-PUSH.md; kiểmchứngthực tếSTATUS.

## Chủ cơ sở mobile theo ba ảnh —02/12/2026
Yêu cầu trực tiếp mở rộng shell owner mobile: notice WiFi lần vào khi chưa cấu hình, form theo ảnh và lưu xong trở home có banner. Dùng endpoint attendance-setup hiện hữu; native capture thật, web nhập tay. Scope desktop/quyền không đổi. Acceptance360/390: notice → form → một PUT thành công → home/banner, khôngoverflow, error giữ form; không dùng SSID/PII tham chiếu làm dữ liệu thật. Font SF Pro Display hệ thống, chưa có file font đi kèm. Kết quả và giới hạn ở STATUS/evidence owner-mobile-wifi-2026-12-02.
02/12: Tài khoản mobile quản lý dùng chung /employee/account và MobileAccount với nhân viên; owner bottomnav chuyển đúng trang tài khoản, hồ sơ owner vẫn /account/profile. Shell mobile scoped không ảnh hưởng desktop. Acceptance rows/locale/profile/navigation/nooverflow360/390 theo STATUS và ERR103.
## Yêu cầu chủ cơ sở mobile —02/12/2026
Theo4ảnh: tại /approvals <=700px, hai chế độ tổng quát theo loại (số lượng, >) và chi tiết từng item. Bộ lọc bottomsheet theo web: chi nhánh hiện tại/chờ duyệt/loại/tên/ngày gửi, draft→Apply, cancel giữ filters. Không bịa phòng ban hoặc status khác khi API chưa hỗ trợ. Mutation giữ confirmation và version backend. Desktop giữ bảng. Evidence thực tế STATUS và owner-approvals-2026-12-02.
02/12: Tài khoản mobile manager shell phủ cả3route con security/notifications/bulletins; header mobile chung backaccount/home cho owner/employee, ẩn legacychrome. Panel account vẫn dùng chung, scope profile owner giữ nguyên. Acceptance và kiểm chứng ERR107/STATUS.
02/12 badge messages: aggregate scoped server unread + readreceipts/migration0053, chungroleemployee/manager/owner. Mobile menu đếm unreadchat và noticevậnhành,0hide,99+,trắng/redorange. Poll10s; readchat explicit loadedIDs; khôngghi read bằng GET. Adminplatform ngoài messaging. Acceptance/check/legacy hạnchế STATUS.

### Lọc lịch sử Trung tâm yêu cầu — 06/12/2026

Giao diện gọi GET `/mobile/my-requests` với `kind`, `status` và `page` (bắt đầu từ 1). API lọc theo quyền, loại và trạng thái trước khi giới hạn từng nguồn, hợp nhất theo thời điểm gửi và trả tối đa 30 dòng cùng `has_more`. Chờ phê duyệt gồm pending, awaiting_recipient và awaiting_manager. Gọi không có `page` vẫn trả mảng tương thích với client cũ.
