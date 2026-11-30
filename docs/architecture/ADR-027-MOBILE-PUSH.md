# ADR-027: thông báo nhân viên khi mở và đóng app

30/11/2026, theo yêu cầu trực tiếp người dùng. Mở rộng baseline chỉ in-app của plan43/ADR026.

Giữ monolith/PostgreSQL/worker hiện có. Banner React hiển thị khi app mở; native Capacitor nhận FCM Android và APNs iOS. Bảng notifications là nguồn; push_deliveries unique theo notification/device làm hàng đợi sau commit, retry giới hạn và SKIP LOCKED. Không thêm microservice hoặc tự động hóa Codex.

Đăng ký chỉ actor employee hiện hành, token mã hóa và gắn phiên. Worker kiểm tra user/phiên/thiết bị trước gửi. Nhắc ca dựa active published projection, key duy nhất theo assignment và giờ bắt đầu, không tính là chấm công. Không nhúng khóa provider trong frontend/Git, không tự tạo Firebase/Apple account, ký app hoặc deploy.

Giới hạn: chưa có credentials hoặc nghiệm thu thiết bị thật. Push ngoài app cần build native mới, quyền OS, cấu hình provider và worker. Web/PWA chưa có Web Push. At-least-once retry có thể lặp khi crash; collapse/tag giảm trùng, không tuyên bố exactly-once trên thiết bị.
