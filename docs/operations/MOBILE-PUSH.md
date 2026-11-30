# Thông báo điện thoại KHub

Banner trong ứng dụng hoạt động khi đăng nhập: polling 10 giây, kết quả duyệt và thay đổi từ bảng notifications; lịch published được kiểm tra mỗi 30 giây và nhắc lúc bắt đầu ca. Không tự ghi công. Thông báo cũ không bị phát lại hàng loạt; dữ liệu và lựa chọn thiết bị tách theo tài khoản.

Push ngoài ứng dụng dành cho bản Capacitor Android/iOS. Web/PWA hiện chỉ có banner khi đang mở. Chưa nghiệm thu push provider hoặc thiết bị thật; build APK thành công không chứng minh nhận push.

## Android / Firebase

1. Trong Firebase của bạn, thêm Android app với package `vn.khub.employee`; đặt cấu hình tải về tại `frontend/android/app/google-services.json` (đã ignore).
2. Bật FCM HTTP v1. Tạo service account có quyền gửi FCM; giữ JSON private ngoài Git. Trỏ `FCM_SERVICE_ACCOUNT_FILE` của backend/worker tới đường dẫn file. Không dùng biến VITE cho khóa.
3. Build lại sau `npx cap sync android`, cấu hình origin HTTPS theo MOBILE-WIFI-ATTENDANCE.md. Cài bản mới trên thiết bị, đăng nhập, mở Thông báo → Bật thông báo thiết bị và cấp quyền. Channel khub_updates có importance cao; người dùng có thể thay đổi trong cài đặt hệ điều hành.

## iOS / APNs

1. Trên macOS/Xcode bật Push Notifications capability cho bundle `vn.khub.employee`, chọn Apple team và provisioning có entitlement aps-environment đúng môi trường. Không tự bật production entitlement trong source dùng chung.
2. Tạo APNs authentication key trong Apple Developer, giữ `.p8` ngoài Git. Cấu hình backend/worker: `APNS_KEY_FILE`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC=vn.khub.employee`; `APNS_SANDBOX=true` cho development, false cho bản production phù hợp.
3. `npx cap sync ios`, build/sign bằng Xcode, cài thiết bị và cấp quyền qua màn Thông báo. AppDelegate đã chuyển registration callbacks tới Capacitor.

## Vận hành

- Migration 0047 thêm push_devices, push_deliveries và notifications.event_key; chạy migration trước API/worker. Không reset database.
- Worker hiện hữu (`scripts/run-worker-local.ps1` hoặc service worker trong compose) tạo nhắc ca mỗi khoảng 60 giây, chỉ từ active published projection. Cần worker luôn chạy để nhắc khi app đóng.
- Mount các khóa provider read-only vào container worker/API nếu dùng Docker; đường dẫn môi trường phải là đường dẫn bên trong container. Chưa thêm secret thật hoặc sửa hệ thống ngoài workspace.
- Token thiết bị mã hóa, gắn user và phiên; phiên thu hồi/hết hạn ngừng gửi. Chuyển tài khoản không phát thông báo của người trước. Nút Tắt thông báo vô hiệu thiết bị trên server.
- Gửi sau commit qua hàng đợi, khóa SKIP LOCKED, thử lại tối đa 5 lần. Nhà cung cấp chấp nhận gửi không bảo đảm thiết bị đã hiển thị; OS, mạng, chế độ tập trung và người dùng có thể chặn. Crash sau provider nhận nhưng trước commit có thể retry; dùng tag/collapse ID ổn định để giảm trùng.
- Thông báo có nội dung hồ sơ/lịch có thể hiện ở màn hình khóa theo quyền người dùng. Không gửi lý do riêng tư, số tiền hoặc giấy tờ trong payload; mở app để xem chi tiết.

## Nghiệm thu thật

Đăng nhập hai thiết bị/tài khoản; duyệt một yêu cầu rồi kiểm tra foreground banner và background/locked notification; bấm mở đúng màn. Công bố ca mới, kiểm tra nhắc giờ; đổi/hủy published trước giờ để chắc không gửi lịch cũ. Đăng xuất/thu hồi phiên, xác nhận không nhận thông báo mới. Kiểm tra token rotation, từ chối quyền và tắt kênh. Không dùng dữ liệu giả để kết luận nghiệm thu provider.

Nguồn: [Capacitor Push](https://next.capacitorjs.com/docs/apis/push-notifications), [FCM HTTP v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api), [APNs](https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns).
