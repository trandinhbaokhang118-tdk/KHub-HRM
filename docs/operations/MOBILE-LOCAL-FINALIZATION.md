# Demo mobile local và phần cần làm thủ công

## Chạy demo

Trong thư mục `D:\KLTN`, mở API bằng launcher hiện có, rồi chạy:

```powershell
npm --prefix frontend run build
node scripts/serve-mobile-demo.mjs
```

Giữ terminal server mở. Server chỉ lắng nghe `127.0.0.1:5175`, phục vụ bundle production với gzip/cache cho file tĩnh và chuyển `/api` sang API cổng 8000. Dữ liệu API không được cache. Đây là server demo local.

Mở máy ảo Android, ở terminal khác chạy:

```powershell
.\scripts\build-android-demo.ps1
.\scripts\run-android-demo.ps1
```

Nếu APK mới đã được build thì chỉ cần lệnh thứ hai. ADB chuyển cổng 5173 trong app sang cổng 5175 trên máy tính, giữ origin khớp `APP_ORIGIN`. Nếu dùng Vite dev cổng 5173, chạy `run-android-demo.ps1 -WebPort 5173`.

## Bạn cần làm thủ công

1. **Docker:** mở Docker Desktop, chờ Engine running. Không reset hoặc xóa volume. Sau đó báo lại để kiểm Redis, Nginx và hai API. Có thể chạy `.\scripts\run-cache-checks.ps1` khi đã cấu hình database test riêng trong `TEST_DATABASE_URL` của `.env`. Không chạy đồng thời test khác trên cùng database. Script này chỉ kiểm Redis/security, chưa chứng minh cân bằng tải.
2. **Thử tài khoản và chấm công:** tự đăng nhập tài khoản test; thử vào/ra ca đã được công bố, cấp quyền vị trí chính xác, camera và passkey. Máy ảo mô phỏng mạng WiFi; cần Android thật để kiểm WiFi công ty. Không gửi mật khẩu hoặc SSID/MAC thật lên chat.
3. **Google, nếu cần:** tạo OAuth Web client và điền client ID/secret trong `.env` local. Native còn cần triển khai luồng trình duyệt hệ thống và trao phiên an toàn về app; điền key chưa đủ hoàn thành native Google. Demo local dùng mật khẩu trước.
4. **Push, nếu cần:** tải `google-services.json` từ Firebase cho package `vn.khub.employee`, đặt tại `frontend/android/app/google-services.json`; cấu hình service account FCM trên backend. Không commit secret/keystore. iOS cần APNs, Team ID, profile và Mac hoặc dịch vụ build phù hợp.
5. **Sau demo:** chuẩn bị tên miền HTTPS, Android assetlinks với SHA256 của chứng thư ký; iOS cần Associated Domains/AASA và signing. Không đưa cấu hình HTTP demo vào release.

## Thay đổi trong workspace

- Các trang quản lý tải theo route khi cần.
- Android có quyền camera; iOS có mô tả quyền camera/Face ID.
- Android có màn mất kết nối và nút Thử lại sau tối đa 20 giây chờ tải trang.
- Release guard từ chối config thiếu URL hoặc dùng HTTP.
- Nginx bật gzip và cache font công khai 7 ngày; API vẫn theo chính sách no-store.

Kết quả kiểm chứng thực tế nằm trong `plans/STATUS.md`. File APK, bundle và config tồn tại chưa chứng minh đăng nhập/chấm công đầu cuối, push hoặc bản iOS đã được nghiệm thu.
