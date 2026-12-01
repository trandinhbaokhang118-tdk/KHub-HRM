# Không gian ứng dụng dành riêng cho nhân viên
Ngày28/11/2026. Tài liệu ý tưởng trước triển khai theo yêu cầu trực tiếp.

## Ý tưởng và ranh giới
Một trang đầu Hôm nay, ưu tiên điện thoại, giúp nhân viên biết đang làm ca nào, ca tiếp theo, ai cùng ca và việc cần gửi. Giữ React web/PWA, không app native. Employee thường dùng giao diện riêng; owner và employee có grant quản lý giữ workspace quản lý. Admin vẫn console riêng. Đăng nhập/đăng ký dùng luồng tài khoản hiện có, mã mời nhân viên không tự chọn role.

## Tính năng và nguồn
- Hôm nay: ca hiện tại theo UTC [start,end), ca sắp tới từ own active published assignments, hiển thị giờ Việt Nam. Không dùng nháp hoặc đánh đồng đang trong giờ ca với đã check-in.
- Lịch của tôi: lịch published cá nhân và yêu cầu đổi ca hiện hữu.
- Làm cùng ca: chỉ tên người cùng shift published active, không cung cấp email, lương, hồ sơ hay lịch ca khác.
- Yêu cầu: lối vào nghỉ phép/giải trình, đổi ca, đăng ký ca, điều chỉnh công và chỉnh hồ sơ. Chờ duyệt khác đã duyệt; backend quyết định quyền.
- Thông báo: GET own notifications và PATCH own read; lỗi có retry, không auto đánh dấu đọc.
- Nội quy/bản tin: API internal published, không nội dung nháp hoặc quy định tự bịa.
- Cá nhân: hồ sơ, hợp đồng/phiếu lương đã phát hành, tài khoản/MFA/đăng xuất theo quyền hiện có.

## Triển khai và nghiệm thu
Files: EmployeeHome.tsx/CSS (trang đầu và thông báo), App.tsx (route/nav/shell nhân viên), types.ts và api.py (coworker whitelist trong own schedule). Không thay role/schema. Desktop và điện thoại không tràn ngang; owner không đổi shell; employee không có duyệt/chốt/quản trị. Kiểm tra PG riêng own schedule/coworker không lộ draft/foreign, frontend checks. Các module đã tồn tại tái dùng trang thật, không dựng số liệu demo. Phiếu đăng ký7ngày và hạn mức nghỉ3ngày là task tồn riêng, không đánh dấu hoàn thành bởi UI này.

## Khung ứng dụng tách riêng
Theo phản hồi28/11, /employee là entry riêng cho employee thường; /app chuyển tới /employee. Header/nav riêng, bỏ sidebar quản lý ở employee-shell trên mọi trang con; owner/delegate/admin giữ khung hiện hữu. Browserdesktop đã xem, không tràn ngang.

## Lịch dạng thời khóa biểu28/11
MySchedulePage dùng ShiftWeekCalendar7cột ngày theo kỳ đang chọn; thẻ sáng/chiều/tối màu nhẹ, giờ/vịtrí/coworkers và xinđổica. Ca quađêm táchphầnhiểnthị theo giao interval UTCngàyHCM, không đổi assignment hoặc tínhđôigiờ. Cuộnngang trong vùng lịch trênmobile, ngàytrống ghi khôngcóphâncông khôngsuynghỉphép. Chỉlịchpublishedown; không kéo/thả tựghi lịch.

## Chọn đồng nghiệp để xin đổi ca
Tên đồng nghiệp cùng active shift trở thành nút; API ownschedule bổ sung teammates employee_id/name tốithiểu, swapoptions thêm employee_id. Bấm mở modal chỉtên/ca/giờ rồi Xin đổi ca → chọn ca khác chưa bắtđầu của đúngngười trong tuần + lýdobắtbuộc. Khôngtựnhậpgiờ thayca côngbố, khôngcho chọn cùngshift; ca hiện tại/đãbắtđầu khôngđổi. Không cóca phùhợp thì empty/khóagửi. Giữ quyền/sourceown/lifecycleawaitingrecipient→manager từ API hiệnhữu; đổi chỉ khi validate lại.

## Native mobile WiFi —30/11/2026
Yêu cầu trực tiếp thay baseline web/PWA: app nhânviên Android/iOS được phép thêm native bridge để đọcSSID/BSSID; webowner chỉ cấuhình. Capacitor8.6.3 táidùng React qua HTTPS origin cùng APP_ORIGIN, không tựdeploy. PluginAndroid xin vịtríchínhxác, kiểmWiFi active/noVPN, iOSNEHotspotNetwork+locationprecise+WiFientitlement. Khôngđọc bằng trìnhduyệt/fakeSSID. Backend bắt đối chiếuSSID/BSSID khi branch cóMACcấuhình, áp dụng proof vào/ra, evidence client_reported_match (khôngtuyênbố attested), giữpasskey/GPS/nonce/independentreview. Khôngtựlấygờlịchtínhlương.
Acceptance: PG missing/wrongSSID/wrongBSSID/checkout/replay/concurrency; nativecompileAndroid/iOS khi hostcótool; thiếtbịthật cấp/từchốiquyền/đổimạng/HTTPS/passkey cần nghiệmthu. Status ghi phầnchưa kiểmchứng, khôngcoi simulatorWiFi hoặcAPKshelllà chạyE2E.

## Icon APK chữ K cam và mở vải —01/12/2026
Yêu cầu trực tiếp: iconAndroid chữKcam trênnềnkem, vector drawablekhub_k vàadaptive/legacylauncherresource; thayCapacitorsplash mặcđịnh bằngK. MainActivity coldlaunch overlay6nếpgấp mởso le rotationY+fade850ms sau350ms, bỏchuyểnđộng khiAnimatorDurationScale0; khôi phụcActivitykhônglặp. NativeoverlaykhôngđụngAPI/DB/quyền/auth. Builddebugdemo bằngscript hiệncó, kếtquảchốtởSTATUS. Khôngđổilogo nguồn/brandweb toànapp.
01/12 brandedlaunch theo ảnhHRM: whitebackground/nativeKHubHRMcam38sp + subtitleQuảnlýnhânsựF&B15spgray, centerY52.5%, hold900msrồimởvảigiữreducedmotion. iOSLaunchScreenstoryboardcùngbrandlayout, XMLparseOKchưaXcode. KhôngcopyiPOS/textnguồn hoặcđổilogoweb; APKbuildkếtquảSTATUS.

## Hoàn thiện demo local —01/12/2026
Người dùng chọn chưa có HTTPS, ưu tiên demo local. Acceptance: bundle production dùng qua server loopback5175 + ADB reverse giữ origin5173; API no-store, gzip/cache public assets, route lazy; Android lỗi tải có retry, camera permission; release HTTP/missing URL bị chặn. Không suy ra Google native/push/iOS/WiFi thật hoặc load balancing đã nghiệm thu. Hướng dẫn thủ công: [MOBILE-LOCAL-FINALIZATION](../docs/operations/MOBILE-LOCAL-FINALIZATION.md); kết quả thực tế ở STATUS.

## Nhóm tin nhắn theo chi nhánh — 01/12/2026

Chọn nhân viên đang hoạt động theo ID, mã, tên và bộ phận. Chủ cơ sở chọn trong các chi nhánh đang hoạt động mà mình sở hữu. Nhân viên dùng chi nhánh của mình. Chọn tất cả áp dụng cho kết quả lọc, tối đa 49 người được thêm ngoài người tạo. Nhóm riêng tư chỉ hiện với thành viên. Nhóm công khai cho tài khoản đủ điều kiện trong chi nhánh xem và gửi tin, kể cả người chưa được thêm. Người tạo có thể đổi chế độ và cập nhật hoặc gỡ ảnh trong Cài đặt nhóm. Ảnh nhận JPG, PNG, WebP tối đa 2 MB và được thu nhỏ trước khi lưu. Backend kiểm tra quyền theo phiên, chi nhánh và nhóm cho từng thao tác. Kết quả kiểm thử ở STATUS.
