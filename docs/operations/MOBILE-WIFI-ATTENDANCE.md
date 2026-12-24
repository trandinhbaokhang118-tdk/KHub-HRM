# Chấm công WiFi bằng app điện thoại

## Kiểm tra điều kiện chạy —03/12/2026

Chạy từ workspace: `powershell -NoProfile -File scripts/check-mobile-attendance.ps1`.
Thêm `-CheckDevices` để kiểm tra điện thoại Android qua ADB (có thể khởi động daemon ADB). Script không sync, cài app, sửa cấu hình, đọc database hoặc in ID thiết bị. Ready=False có thể là chưa kiểm chứng, không đồng nghĩa lỗi sản phẩm.

Kết quả tại máy phát triển ngày03/12: có adb/Java/dependencies/APK debug. Android assets hiện dùng HTTP localhost cho emulator; chưa cấu hình HTTPS điện thoại thật. ADB ngoài sandbox chạy thành công nhưng không có thiết bị/emulator kết nối. Chưa kiểm tra Java version compatibility, độ mới APK hoặc chức năng trên điện thoại.

### Đã có trong source

- `frontend/src/native-wifi.ts`, plugin Java/Swift: đọc SSID và BSSID của điểm phát; website thường không đọc được qua native bridge.
- `frontend/src/AttendanceDevice.tsx`: GPS, passkey và đọc lại WiFi trong luồng gửi công.
- `backend/app/attendance_device.py`: so WiFi theo branch, GPS mới/accuracy/radius, challenge/passkey/server time; công vẫn cần quy trình duyệt.
- Owner `/settings/wifi`: lưu SSID/BSSID; policy GPS có tọa độ/bán kính/accuracy riêng. Backend có test WiFi vào/ra trong `backend/tests/test_attendance_device.py`; lượt này chưa chạy lại PostgreSQL.

### Thứ tự để sử dụng thật

1. Chuẩn bị điện thoại Android hoặc iPhone, WiFi tại cơ sở và origin HTTPS do bạn kiểm soát. Android thử trước được trên Windows; iOS cần Mac/Xcode/signing.
2. Xác định **SSID=tên mạng**, **BSSID=MAC radio điểm phát**, **GPS=tọa độ cơ sở**. Không lấy MAC riêng tư của điện thoại hoặc nhầm MAC WAN/LAN trên tem router. Nếu có nhiều điểm phát/băng tần, baseline hiện chỉ lưu một BSSID/branch; chọn đúng radio để thử, chưa nghiệm thu roaming.
3. Chủ cơ sở lưu WiFi tại `/settings/wifi`, thiết lập policy vị trí trong chấm công thiết bị: tọa độ thật, bán kính và accuracy phù hợp; radius phải lớn hơn accuracy. Chuẩn bị nhân viên có ca published và đồng ý thông báo thu thập.
4. Cấu hình HTTPS/APP_ORIGIN/passkey association theo mục bên dưới, sync và build app. APK emulator HTTP hiện có không chứng minh cấu hình này. Không tự public server hoặc điền domain/signing giả.
5. Cài app lên điện thoại thật, kết nối WiFi cơ sở, cấp vị trí chính xác, bật Location Services và đăng ký passkey. Thử check-in/out rồi duyệt công bằng người có quyền.
6. Nghiệm thu: đúng mạng/vị trí thành công; sai SSID/BSSID, tắt WiFi, từ chối quyền, GPS cũ/kém chính xác/ngoài bán kính, nonce replay bị từ chối; checkout không trùng; công chưa duyệt chưa vào lương. Ghi bằng chứng không chứa định danh cá nhân hoặc SSID/MAC thật vào Git.

Acceptance của bước chuẩn bị này: script chạy được, chỉ ra cấu hình emulator và thiết bị kết nối, không thay dữ liệu. Acceptance chạy thật vẫn chờ HTTPS, cấu hình cơ sở và điện thoại; WiFi/GPS client không phải attestation chống giả mạo.

Nguồn nền tảng: [Android WifiInfo](https://developer.android.com/reference/android/net/wifi/WifiInfo), [Apple WiFi API overview](https://developer.apple.com/documentation/technotes/tn3111-ios-wifi-api-overview), [WiFi entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.networking.wifi-info).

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


## Safari nhập thủ công và chuẩn bị iOS —02/12/2026

Safari: owner mở `/settings/wifi`, chọn chi nhánh, nhập SSID và BSSID do quản trị mạng cung cấp, bấm Lưu. BSSID cần đúng radio/băng tần; MAC WAN/LAN trên nhãn router và MAC riêng tư của iPhone không thay thế BSSID. Form chấp nhận dấu gạch ngang và chuẩn hóa thành dấu hai chấm/chữ hoa, kiểm tra 6 cặp hex. Lưu cấu hình không xác minh mạng đang kết nối hoặc tạo giờ công. Không cho nhân viên nhập BSSID vào proof để vượt kiểm tra native.

App iOS: nút lấy WiFi có trạng thái đang đọc, chỉ điền khi native trả dữ liệu hợp lệ; vẫn cho sửa tay trước Lưu. Plugin báo rõ khi tắt dịch vụ vị trí/thiếu quyền/thiếu precise location, chặn đọc đồng thời và kết thúc yêu cầu sau 30 giây nếu chưa có kết quả. Kết quả callback cũ không được ghi vào yêu cầu mới.

Chuẩn bị trên Windows: tiếp tục phát triển React/Swift source; không chạy `cap sync` khi chưa chọn HTTPS origin thật. Chuyển repo sang Mac (không chép node_modules), trong frontend chạy `npm ci`, đặt `KHUB_MOBILE_ORIGIN` thành origin HTTPS do bạn kiểm soát rồi chạy `npx cap sync ios` và `npx cap open ios`. Trong Xcode chọn Apple Team/signing, bật Access WiFi Information, kiểm tra Associated Domains/AASA và passkey theo phần đầu tài liệu. Cài lên iPhone thật để thử permission deny/precise off/location services off/không WiFi/đúng WiFi/đọc lại/check-in/out. Không coi build source trên Windows hoặc fixture browser là nghiệm thu iOS.

### Android 1.1 trên khub.io.vn

Dùng KHUB_MOBILE_ORIGIN=https://khub.io.vn, KHUB_EMULATOR_DEMO=0, cap sync android và assembleRelease. Ký APK bằng khóa riêng lưu ngoài repo. Khi đổi chứng thư phải đồng bộ SHA-256 ở frontend/public/.well-known/assetlinks.json và origin Android của backend/app/attendance_device.py. Kiểm tra apksigner verify --print-certs và nội dung HTTPS trước khi cài. Chỉ dùng tài khoản thử khi kiểm tra chấm công trên VPS.

### Xác nhận tại cơ sở trên trình duyệt

Áp dụng migration 0090 trước khi chạy API mới. Ứng dụng native tiếp tục kiểm tra Wi-Fi. Trên web, khi chấm công thiết bị đã bật, nhân viên đăng ký passkey, chọn ca và tạo mã. Chủ cơ sở vào Cài đặt → Chấm công → Xác nhận có mặt tại cơ sở, kiểm tra trực tiếp người và đúng lượt vào/ra rồi nhập 8 số từ màn hình nhân viên. Không nhận mã qua tin nhắn. Mỗi mã gắn với một lượt, một phiên đăng nhập và có hạn 3 phút tính cả bước xác minh cuối. Không dùng mã để phê duyệt giờ lương.

Nhân viên hoàn tất passkey, camera nếu bắt buộc và vị trí. Giờ trên máy chủ lúc hoàn tất là giờ được ghi nhận. Khi Windows báo vị trí thiếu chính xác, thử iPhone có quyền vị trí chính xác hoặc gửi đề nghị bổ sung công để đối chiếu. Không nới bán kính để thử. Nếu chủ cơ sở vắng mặt thì dùng yêu cầu bổ sung công. Rủi ro còn lại gồm thông đồng, chuyển tiếp mã và vị trí giả. Kiểm tra thiết bị thực trước khi vận hành.

### Máy hiển thị mã cho nhân viên tự chấm công

Khi cơ sở có máy tại quầy còn hiệu lực và bật QR, chủ cơ sở có thể mở **Điểm danh nhân viên → Mã tại quầy** trên mọi hồ sơ trình duyệt đã đăng nhập, kể cả InPrivate. Các phiên xem cùng mã của chi nhánh đang chọn qua `GET /api/v1/attendance-device/owner-display`. Xem mã không thay thế máy cố định, không cấp cookie ghép máy và không gia hạn kích hoạt. Khi đăng xuất, đóng cả tab xem mã trên máy cá nhân. Chỉ máy cố định đã ghép mới tiếp tục lấy mã mà không cần phiên đăng nhập.

Sau khi áp dụng migration 0091, bật chấm công thiết bị và cài đúng tọa độ, bán kính, độ chính xác. Trên trình duyệt riêng ở máy cố định tại quầy, chủ cơ sở vào Cài đặt → Chấm công → Máy hiển thị mã tại quầy, xác nhận mật khẩu. Không lưu mật khẩu trên máy dùng chung. Lưu đường dẫn /clock-display, đăng xuất và kiểm tra tài khoản chủ không còn truy cập được. Mở lại đường dẫn bằng chính trình duyệt đã ghép. Không chiếu mã ra ngoài cơ sở. Không dùng trình duyệt riêng tư tự xóa cookie. Mỗi cơ sở chỉ có một máy hiển thị đang hoạt động, tối đa 90 ngày. Khi đổi hoặc mất máy, chọn Thu hồi máy hoặc Thay máy hiển thị.

Nhân viên quét QR bằng Camera iPhone hoặc nút Quét QR tại quầy trong KHub, hoặc nhập 4 số đang hiện khi vào và ra ca. Từ migration 0094, quét QR hoặc nhập đủ bốn số sẽ tự gửi, không cần đăng ký hay xác minh passkey. Hai mã đổi đồng thời theo chu kỳ 60 giây của máy chủ, dùng chung cho người có mặt. Tối đa 3 lượt gửi mã mỗi tài khoản mỗi phút. Sau khi mã hợp lệ, mỗi người có tối đa 90 giây để hoàn tất xác minh riêng. Vẫn kiểm tra phiên, ca công bố, vị trí và khuôn mặt theo cấu hình. Wi-Fi và đối chiếu trực tiếp vẫn cần passkey. Ứng dụng native giữ Wi-Fi. Không ghi công ngoại tuyến. Khi chưa có máy hiển thị hoạt động, web dùng lại quy trình đối chiếu trực tiếp. Giờ công cần duyệt riêng.

Không coi mã là bằng chứng tuyệt đối. Người tại quầy có thể chuyển tiếp mã cho người khác. Giữ máy trong khu vực nhân viên, bảo vệ hồ sơ trình duyệt, không cho điều khiển từ xa. Không hạ độ chính xác GPS để xử lý máy tính thiếu định vị. Dùng điện thoại hoặc quy trình công ngoại lệ.


### Chọn cách chấm công

Từ trang chủ nhân viên chọn Chấm công QR rồi Quét mã hoặc Nhập mã. Cách cũ là Wi-Fi trên app native hoặc đối chiếu trực tiếp 8 số trên web. Chủ cơ sở quản lý tại /attendance-qr hoặc Tác vụ → Chấm công QR. Admin vào Vận hành cơ sở → Chấm công QR để xem trạng thái ghép và thời hạn. API quản trị không trả mã đang dùng, bí mật của thiết bị hay dữ liệu cá nhân nhân viên. Trạng thái đã kích hoạt không chứng minh máy đang trực tuyến.

### Điểm danh theo vai trò

- Nhân viên mở Tác vụ → Điểm danh hoặc `/attendance?tab=qr`, quét QR hay nhập đủ bốn chữ số. Đổi phương thức để quay lại cách cũ.
- Chủ cơ sở vào Cài đặt → Chấm công → Máy hiển thị mã tại quầy để ghép máy. Mã tại quầy hiển thị khi máy đã ghép đúng cơ sở. Chỉ mở màn hình riêng `/clock-display` khi để máy tại quầy, tránh để lộ phiên quản lý.
- Điểm danh nhân viên đọc GET `/attendance-device/roll-call?day=YYYY-MM-DD` theo cơ sở của chủ. Mỗi phân công đang công bố lấy phiên thiết bị gần nhất. Ca tính theo ngày bắt đầu tại Việt Nam, kể cả qua đêm. Thiếu giờ ra không dùng giờ đóng phiên tự động làm giờ ra. Đây không phải dữ liệu công đã duyệt.
- Admin có MFA xem GET `/admin/clock-summary?day=YYYY-MM-DD` theo chủ, cơ sở và lượt ca. Trạng thái ghép máy là hiện tại. Không trả tên nhân viên, dữ liệu xác thực, mã hoặc vị trí.

### Quyền thiết bị

Nhân viên mở Tài khoản → Quyền thiết bị. Trạng thái trình duyệt không hỗ trợ truy vấn sẽ hiện Chưa kiểm tra. Chọn thử ảnh và PDF không tải lên máy chủ. Kiểm tra camera đóng luồng ngay, kiểm tra GPS đối chiếu độ chính xác cấu hình tại máy và không ghi công. Passkey của tài khoản đếm các khóa còn hiệu lực, khả năng xác thực của máy kiểm tra riêng. Khi đổi quyền hệ điều hành, quay lại trang và bấm làm mới.

### Lấy tọa độ cơ sở

Tại cơ sở, chủ mở Cài đặt → Chấm công → Cấu hình chấm công → Lấy vị trí hiện tại. Cho phép định vị chính xác. Kiểm tra sai số và chỉnh tọa độ nếu cần trước khi lưu chính sách bằng mật khẩu. Từ chối quyền hoặc không lấy được vị trí sẽ giữ nguyên hai ô. Trên máy tính, vị trí có thể lệch xa cơ sở nên ưu tiên dùng điện thoại tại điểm chấm công.

### Chỉ dùng vị trí

Trong Cài đặt → Chấm công → Cấu hình chấm công, bật chấm công thiết bị, chọn Chỉ dùng vị trí, đặt tâm bằng nút Lấy vị trí hiện tại hoặc sửa tọa độ. Có thể kiểm tra điểm trên bản đồ. Chọn bán kính và sai số chấp nhận theo mét, xác nhận lưu. Giao diện mặc định chọn chế độ này cho thiết lập mới, chính sách cũ cần chủ chủ động đổi.

Nhân viên đã đăng nhập chọn ca được phân công và bấm Vào ca hoặc Ra ca. POST /attendance-device/location kiểm tra phiên, cơ sở, chính sách và phiên bản hiện tại, vị trí mới và độ chính xác, khoảng cách từ tâm không vượt bán kính. Không yêu cầu QR, Wi-Fi, passkey hoặc camera. Máy chủ lưu khoảng cách theo nhóm và độ chính xác thay vì tọa độ cá nhân trong sự kiện. Vị trí thiết bị có thể bị giả mạo. Khi ra ca công chờ duyệt độc lập trước tính lương.

### Bản đồ và hiện diện trong ca

Chủ cơ sở mở Cài đặt → Chấm công → Cấu hình chấm công. Chọn vị trí hiện tại, chạm bản đồ hoặc kéo tâm. Bản đồ dùng ô ảnh OpenStreetMap, vòng xanh cập nhật khi đổi bán kính 20–2.000 m. Có thể nhập tọa độ nếu mất kết nối bản đồ. Dịch vụ bản đồ nhận thông tin vùng bản đồ chủ đang xem, không nhận tọa độ kiểm tra của nhân viên từ KHub.

Trong chế độ Chỉ dùng vị trí, bật Theo dõi hiện diện trong ca. Mặc định tắt. Chọn thời gian giữa các lần kiểm tra 1–60 phút và thời gian cho phép ra ngoài 1–120 phút. Để thử nhanh chọn 1 và 1. Nhân viên xác nhận thông báo trước khi vào ca mới. Dùng cùng phiên đăng nhập, bật vị trí chính xác, giữ Safari ở phía trước. Chạm kiểm tra lại nếu cần. Khi mở lại trang KHub kiểm tra phiên trước khi lấy vị trí. Không bảo đảm theo dõi khi khóa máy, đổi ứng dụng hoặc mất mạng. Khi ra ca, hết ca theo lịch hoặc đổi chính sách, các mẫu của phiên cũ không được nhận.

Chủ xem Điểm danh nhân viên tại /attendance-qr. Trạng thái theo ca, danh sách làm mới mỗi 15 giây khi mở. Kiểm tra định kỳ với thời gian dao động, khi phát hiện ở ngoài kiểm tra lại tối đa mỗi phút. Chỉ xác nhận ở ngoài khi khoảng cách trừ sai số lớn hơn bán kính. Cảnh báo trong thông báo KHub của chủ sau mẫu xác nhận đủ thời gian tính từ lần đầu ở ngoài. Không suy diễn thời gian giữa các lần đo là bằng chứng tuyệt đối. Đơn ra ngoài đã duyệt tạm miễn kiểm tra. Trễ mẫu quá 60 giây sau hạn hoặc sai số quá lớn sẽ mất xác minh, không gửi cảnh báo ra ngoài từ dữ liệu cũ.

GET và POST /attendance-device/shift-presence giới hạn theo phiên, người dùng, cơ sở, phân công đang hiệu lực. Bảng shift_presence chỉ giữ trạng thái gần nhất theo ca và thời điểm, không lưu chuỗi tọa độ. Thông báo không đổi giờ công, lương hay tự động xử phạt. Không dùng GPS làm bằng chứng duy nhất về hiệu quả làm việc.
