# Chấm công WiFi bằng app điện thoại

Yêu cầu30/11: web owner cấu hìnhSSID/BSSID; app nhânviên đọcWiFi củađiệnthoại. Các project native nằm `frontend/android` và `frontend/ios`. Capacitor8 táidùng React từ HTTPS origin; không lưu credential ởconfig và không chấpnhận HTTP.

## Chuẩn bị URL và liên kết ứng dụng

1. Máy chủ HTTPS phải truycậpđược từđiệnthoại và khớp backend `APP_ORIGIN`. Không dùng localhost của máy tính trên điện thoại.
2. Trong PowerShell tại frontend, đặt `$env:KHUB_MOBILE_ORIGIN='https://ten-mien-cua-ban'`, chạy `npx cap sync`. Không nhập URL không sở hữu/kiểmsoát vì origin này được cấp nativebridge. Nếu chưa đặtURL, app chỉ hiện trang chưa cấuhình, khônggiả appđãkếtnối.
3. Android: khai báo domain ownership qua `/.well-known/assetlinks.json` của domain với package `vn.khub.employee` và SHA256 signingcertificate thật. Đây điều kiện passkey trong WebView; không bỏ passkey để né thiếu liên kết. Bật WebAuthentication WebKit trong MainActivity; máy cần WebView có hỗtrợ. Build `.\gradlew.bat assembleDebug` trong frontend/android; APK output app/build/outputs/apk/debug/app-debug.apk.
4. iOS cần Mac/Xcode, Apple signing profile có Access WiFi Information, Associated Domains `webcredentials:<domain>`, và AASA của domain chứa AppleTeamID+bundleID thật. Source plugin/storyboard/entitlement đã có, không điền TeamID/domain giả. Build và install bằng Xcode sau `npx cap sync ios` trên Mac. Windows không compile/sign iOS.

## Quyền và thử trên điện thoại thật

Kết nối WiFi côngty và bật vịtríchínhxác choKHub (Android bậtLocationServices). Android không nhận mạngcellular/VPN; plugin trả lỗi nếuthiếuquyền/SSIDẩn/BSSIDredacted. iOS fetchCurrent chỉ trả mạng khiđủpermission/entitlement. Web khônggọiAPI native.

Webowner lưu đúngSSID+BSSIDđiểmphát. AppđọcWiFi trướcchallenge và đọc lần nữa ngaytrướcproof. Branch chưađủSSID/MAC bịtừchối409; backend so sánh với branchcủaactor dướibranchlock, từchốithiếu/saiSSID/BSSID; giữpasskeynonce/GPS/facepolicyvàduyệtcôngđộclập. SSIDsochínhxác, MACnormalcase. Mộtbranchmộtđiểmphát theo UIhiện tại, roamingrouterkhácBSSID bịtừchối.

Mạng từclient là tínhiệubổsung `client_reported_match`, không phảiattestationchốngappgiả. Không đưaSSID/MACraw vàoauditproof. KhôngtựduyệtlươngvìkhớpWiFi. Thiếtbịroot/appgiả cần threatmodel/attestation hoặcgatewayphíaserver trước khiđưara camkếtchốnggianlận.

Test thật: permissiondeny/preciseoff/noWiFi/wrongWiFi/reconnect/VPN/roaming/in-out/timeout/replay. Khôngcoi PGpayloadfixture hoặc APKkhởitạo làđãpass trênđiệnthoại.

Nguồn: https://capacitorjs.com/docs/plugins/android ; https://capacitorjs.com/docs/plugins/ios ; https://developer.android.com/identity/sign-in/credential-manager-webview ; https://developer.apple.com/documentation/authenticationservices/supporting-passkeys/ .

## Android Emulator Demo

Tại thư mục D:\KLTN:

1. Chạy API và Vite bằng launcher dự án. Vite cần port5173, API8000.
2. Build: `.\scripts\build-android-demo.ps1`.
3. Mở Android Studio → Device Manager → Pixel (hoặc AVD hiệncó).
4. Sau khi Android khởi động xong, chạy `.\scripts\run-android-demo.ps1`. Nếu IDkhác5554 dùng `-Device emulator-5556` theo `adb devices`.

APK: `artifacts/KHub-Android-Emulator-Demo.apk`. Bảndebug kết nối `http://localhost:5173` qua `adb reverse tcp:5173 tcp:5173`; khôngphảibảnHTTPSpháthành. ConfigcleartextnàychỉđượcphéppackageDebug, preReleaseBuild chặn nếu vẫn đểemulatorHTTP. `KHUB_EMULATOR_DEMO=1` làbiếnbuild, không làcờbypassbackend.

Đăngnhập bằng tài khoản test của bạn. Khôngtựđiềntài khoản/mật khẩu hoặcseedgiờcông. PasskeyWebView/WiFiquyền/GPS cần thửtừngtrạngthái; máyảo cóWiFimôphỏng khôngchứngnhận WiFicôngtythật. Không tựthayWiFi cơsởthật bằngWiFiảo đểcho testpass. Luồnggửicôngvẫnbắtca/phùhợp/passkey/GPS/WiFi vàduyệt.
