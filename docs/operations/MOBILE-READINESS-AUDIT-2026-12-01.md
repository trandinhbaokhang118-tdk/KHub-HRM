# Rà soát mobile, cache và cân bằng tải —01/12/2026

Kết luận: APK debug đã build/cài được; chưa hoàn tất nghiệm thu mobile production. Cache có cơ chế an toàn, chưa có bằng chứng tối ưu tốc độ hoặc khả năng chịu tải production.

## Mobile

| Hạng mục | Kết quả |
|---|---|
| APK Android debug, icon/splash/bridge WiFi | Có build thành công trước đây; chưa nghiệm thu toàn chuỗi startup→login→check-in→check-out trên thiết bị thật |
| Bản hiện tại | Demo remote WebView http://localhost:5173 qua adb reverse; dùng Vite, không đóng gói toàn giao diện để chạy độc lập |
| HTTPS/domain/passkey association | Chưa cấu hình thật; APP_ORIGIN hiện non-HTTPS; cần assetlinks/AASA và certificate/team/domain thật |
| iOS | Có project/plugin, chưa build/ký/Xcode; entitlement hiện chỉ WiFi, thiếu associated domains/push theo chức năng cần bật |
| Camera/GPS/quyền | WiFi/location có khai báo; camera usage description iOS chưa có, Android CAMERA chưa khai báo; phải kiểm thử cấp/từ chối quyền và provider thật trước nghiệm thu camera |
| Google login | Client ID/secret chưa cấu hình; code redirect trong WebView, chưa luồng system browser/deep-link trả phiên native |
| Push | Có plugin/code nhưng thiếu Firebase/APNs cấu hình; không chứng nhận push thực |
| Offline | Trang thông báo mất kết nối, không có offline attendance queue; không giả ghi công offline |
| Release guard | Chặn HTTP emulator nhưng chưa chặn hoàn toàn cấu hình thiếu server URL; cần gate release riêng trước phát hành |

## Cache và load balance

- Nginx có least_conn, DNS Docker resolve, keepalive32, request/body/connection/time limits; không retry mutation qua replica khác. Compose khai báo2replica API. Đây cấu hình, chưa chứng minh runtime/failover.
- Local API dùng một tiến trình Uvicorn; APK demo đi qua Vite proxy, không qua Nginx load balancer. REDIS_URL local chưa cấu hình.
- Docker engine không có pipe dockerDesktopLinuxEngine trong lượt kiểm tra. compose config --quiet pass chỉ syntax. Không reset/startDocker hoặc sửa hạ tầng ngoài workspace.
- Redis cache skills/templatesTTL60s, branch/revision/kind, giới hạn128KiB; kiểm quyền trước hit, fallback DB khi cache lỗi. Không cache danh tính/quyền/lương/công/quyết định.
- API no-store; Nginx assets hash immutable1year; HTML/sw/manifest no-cache. Service worker chỉ lưu offline page/icons, không API/PII. ReactQuery staleTime15s, refetch focus off; đây cache memory, không phải Redis cache mọi request.
- App có nhiều page import eager trong App.tsx; module AttendanceCamera nặng được lazy riêng. Cần build production cuối và đo bundle/cold-load trước khi chọn tách bundle. File dist cũ không được dùng làm kết quả build hôm nay.

## Kiểm chứng thực tế lượt này

- node --test scripts/tests/mobile-pwa.test.mjs:5/5passed, không cache API/private/mutation, không lưu trang riêng tư khi offline.
- PostgreSQL riêng khub_mobile_audit_test: test_request_security.py12passed1skipped79.57s, test-results/mobile-cache-audit.xml. Bao gồm cache isolation/revision/livepermission/fallback, limiter atomic/failclosed, request guards. Redis thật skip vì không TEST_REDIS_URL. Hai cảnh báo dependency deprecation.
- docker version/composeps: không kết nối engine; composeconfigquiet exit0. Không có smoke2replica hoặc benchmark tải trong lượt này.
- npm run build đang chạy, chưa gọi pass khi còn transforming. Ghi kết quả cuối ở STATUS.

## Thứ tự hoàn thiện

1. Chốt targetdemoAndroid vs release; cấu hình origin thật, startup/loading/error có retry, nghiệm thu login/check-in/out/permissions/replay trên máy thật hoặc emulator có nhãn mô phỏng.
2. Hoàn thiện camera permissions, Google native flow, push signing/config và release guards theo chức năng thực sự dùng.
3. Chạy Nginx+2API+Redis trong môi trường đủRAM; test shared limiter/cache, revoke permission, cache revision, Redis outage và failover mà không replay writes.
4. Đo cold/warm load và p95/errorrate ở tải đã định nghĩa bằng dữ liệu test riêng; tối ưu eagerimports/bundle và fetch trùng từ số đo. Không thêm cache công/lương để che lỗi tải.

Các bước trên chưa được chứng nhận hoàn thành bởi việc build APK.
## Theo dõi sau audit: chọn demo local

Người dùng xác nhận chưa có HTTPS, ưu tiên demo local. Đã sửa camera permissions, guard release thiếu URL, trang lỗi tải native, tách route lazy, thêm server loopback cho bundle production và gzip/font cache Nginx. Vì vậy các dòng thiếu cấu hình tương ứng trong bảng trên là ảnh chụp trạng thái trước sửa; kết quả build/kiểm chứng mới theo STATUS và MOBILE-LOCAL-FINALIZATION.md. Chưa bổ sung native Google handoff, credentials push hoặc nghiệm thu iOS/WiFi thiết bị thật. Không suy ra hai API đã hoạt động từ cấu hình Compose.
