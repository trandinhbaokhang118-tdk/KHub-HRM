# ADR-025 — App nhân viên native bridge cho chấm công WiFi

30/11/2026; quyếtđịnh theo yêu cầu trực tiếp người dùng “web chỉ cấu hình wifi, chấm công sử dụng mobile và wifi công ty”. Thay baseline chỉweb/PWA tại plan39 cho luồngchấmcông. Giữ React/FastAPI/PostgreSQL và các xácthực hiệncó.

Chọn Capacitor8 vớiAndroid/iOS nativeWiFi plugin, webReactquaHTTPSorigin cùngAPP_ORIGIN để giữauthcookies/passkeyorigin. Chưa códomain/signingđượcchốt thìappfailclosed ởtrangcấuhìnhthiếu. Khôngdeployhoặcsửadomainngoàiworkspace.

Proof vào/ra bắtSSID+BSSIDkhớpbranch; nguồn làclientreportedkhôngattested. GPS/passkey/nonce/facevàreviewkhôngbỏ. Khôngtựverifiedpayroll. BranchSSIDlegacykhôngBSSID bịtừchối409, ownercầnbổsungMAC trước chấmcông. Thiếtbịthật vàassociateddomains/signing làgate nghiệmthu riêng.

Vận hành/giớihạn/test: docs/operations/MOBILE-WIFI-ATTENDANCE.md, plans/STATUS.md.

## Quyền thiết bị và xác minh chấm công

Nhân viên có hồ sơ hoạt động tại cơ sở được xem wifi_name, wifi_bssid, tọa độ và bán kính đã cấu hình của chính cơ sở đó qua GET /api/v1/attendance-device/status. Safari hiển thị cấu hình cơ sở. Chỉ hiển thị Wi-Fi thiết bị khi đọc được từ ứng dụng. Kiểm tra vị trí trong Quyền thiết bị hiển thị tọa độ và sai số cục bộ, không gửi kết quả kiểm tra này lên máy chủ.

Quét QR tại quầy dùng mã và vị trí theo chính sách hiện hành, không cần đăng ký passkey. Quản lý passkey và thiết lập khuôn mặt nằm trong Xác minh chấm công tại /employee/account?view=verification. Giữ kiểm tra xác thực của phương thức Wi-Fi.
