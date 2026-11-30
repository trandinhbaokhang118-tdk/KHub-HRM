# Mobile và PWA — 07/10/2026

Phạm vi: hoàn thiện phần nhỏ của UI hiện có, không thay nghiệp vụ/quyền hoặc gọi các tích hợp chưa có là hoàn thành. Dùng mobile-principles và product-ui-ux.

Acceptance: màn hình 360px không tràn toàn trang; bảng/lịch được cuộn trong vùng riêng; form chữ 16px và vùng bấm chính 44px; menu khóa cuộn nền, có đóng/Escape và Tab qua cả chọn cơ sở; safe area và modal không vượt chiều cao màn hình. Settings/help hướng dẫn cài màn hình chính và dùng prompt thật khi trình duyệt hỗ trợ.

PWA: manifest + icon192/512 và apple180; SW chỉ đăng ký production/secure context; chỉ cache trang mất mạng và icon công khai. Không cache API/hồ sơ/lương, không queue gửi offline, không tự reload form khi cập nhật. HTTPS đích và UAT Android/iPhone thật còn chờ triển khai.

Kiểm chứng: typecheck/lint/tests/build; browser public và owner trên mobile; preview production kiểm tra manifest, icon, SW/cache. Kết quả thực ghi trong docs/verification/MOBILE-PWA-2026-10-07.md và STATUS.
