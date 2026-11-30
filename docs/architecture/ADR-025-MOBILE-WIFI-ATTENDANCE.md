# ADR-025 — App nhân viên native bridge cho chấm công WiFi

30/11/2026; quyếtđịnh theo yêu cầu trực tiếp người dùng “web chỉ cấu hình wifi, chấm công sử dụng mobile và wifi công ty”. Thay baseline chỉweb/PWA tại plan39 cho luồngchấmcông. Giữ React/FastAPI/PostgreSQL và các xácthực hiệncó.

Chọn Capacitor8 vớiAndroid/iOS nativeWiFi plugin, webReactquaHTTPSorigin cùngAPP_ORIGIN để giữauthcookies/passkeyorigin. Chưa códomain/signingđượcchốt thìappfailclosed ởtrangcấuhìnhthiếu. Khôngdeployhoặcsửadomainngoàiworkspace.

Proof vào/ra bắtSSID+BSSIDkhớpbranch; nguồn làclientreportedkhôngattested. GPS/passkey/nonce/facevàreviewkhôngbỏ. Khôngtựverifiedpayroll. BranchSSIDlegacykhôngBSSID bịtừchối409, ownercầnbổsungMAC trước chấmcông. Thiếtbịthật vàassociateddomains/signing làgate nghiệmthu riêng.

Vận hành/giớihạn/test: docs/operations/MOBILE-WIFI-ATTENDANCE.md, plans/STATUS.md.
