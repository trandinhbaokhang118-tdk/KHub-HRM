# Mobile và cài ứng dụng Ca Mộc

Giao diện React/Vite dùng cùng URL và cùng quyền trên desktop/điện thoại. Manifest cho mở ở chế độ standalone, icon192/512 có vùng an toàn maskable, icon180 cho iPhone. Không có app native hoặc tích hợp Face ID từ thay đổi này.

## Cài đặt

Mở địa chỉ HTTPS đã triển khai. Trong Hồ sơ & chính sách hoặc /help, dùng Cài ứng dụng khi trình duyệt cung cấp prompt. Android có thể cài từ menu; iPhone dùng Chia sẻ → Thêm vào màn hình chính. Nếu trình duyệt từ chối prompt, hướng dẫn menu vẫn còn. Không xác nhận đã cài chỉ từ nút bấm.

## Offline và cập nhật

SW đăng ký ở bản production trong secure context, không chạy ở Vite dev. Chỉ cache /offline.html và hai icon công khai. API /api và /api/*, POST, upload, font/bundle, hồ sơ, lịch và lương không được SW cache. Khi mất mạng và tải trang mới, hiện trang kết nối lại; không cho xử lý nghiệp vụ offline hoặc queue thao tác. Đổi phiên bản CACHE khi thay nội dung offline. SW mới chờ kích hoạt theo vòng đời trình duyệt, không skipWaiting hay reload form đang nhập.

Nginx có exact location cho sw.js và manifest để trả MIME/no-cache/404 đúng; security headers giữ nguyên. Không yêu cầu DB migration. Docker/nginx trên môi trường đích chưa được chạy kiểm chứng trong lượt này.

## Nghiệm thu còn lại

Cài và mở từ màn hình chính trên Android/iPhone thật qua HTTPS; bàn phím mềm, notch/safe area, xoay màn hình, thay mạng; chấm công bằng thiết bị/vị trí/khuôn mặt vẫn là tích hợp riêng chưa hoàn thiện. PWA không chứng nhận chống gian lận hoặc production toàn hệ thống.
