# Email mời nhân viên

Khi owner thêm nhân viên hoặc xác nhận nhập Excel, hệ thống lưu hồ sơ và hàng đợi email trong cùng transaction. Worker gửi sau commit. Email chứa mã mời dùng một lần, hết hạn sau 7 ngày, để nhân viên tự đăng ký và đặt mật khẩu; không gửi mật khẩu sử dụng lâu dài.

## Cấu hình Gmail local

Điền trong `.env` (không commit file hoặc gửi secret trong chat):

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURITY=starttls
SMTP_FROM=your-address@gmail.com
SMTP_USERNAME=your-address@gmail.com
SMTP_PASSWORD=your-google-app-password
```

Tạo mật khẩu ứng dụng tại https://myaccount.google.com/apppasswords. Google có thể yêu cầu bật xác minh hai bước và tài khoản phải hỗ trợ mật khẩu ứng dụng. Xem hướng dẫn chính thức: https://support.google.com/accounts/answer/185833.

Khởi động lại backend và worker sau khi đổi `.env`; worker local chạy `./scripts/run-worker-local.ps1` từ PowerShell tại workspace. Không chạy thêm bản worker nếu đã có tiến trình cùng dự án. Docker API/worker đã dùng `env_file: .env`, cần khởi động lại để nạp cấu hình.

Đặt `ORIGIN` thành địa chỉ frontend mà nhân viên truy cập được; localhost chỉ truy cập trên máy đang chạy. Không tự công khai server chỉ để thử email.

## Trạng thái và vận hành

- `blocked`: chưa đủ cấu hình; hồ sơ vẫn được lưu, thư chờ cấu hình.
- `queued`: chờ worker gửi hoặc đang chờ thử lại.
- `sent`: máy chủ SMTP đã nhận thư; chưa chứng minh thư đã vào inbox.
- `failed`: thất bại sau 3 lần; sửa cấu hình rồi cấp lại mã mời.
- `cancelled`: mã bị thay thế, thu hồi, hết hạn, đã dùng hoặc nhân viên không còn đủ điều kiện.

UI cập nhật trạng thái mỗi 5 giây khi đang mở kết quả. Owner xem API `/api/v1/employee-records/email-status` trong đúng cơ sở. Payload mã mời được mã hóa bằng khóa Fernet hiện hữu; API trạng thái không trả mã/payload. Worker xóa payload sau gửi hoặc khi mã không còn hiệu lực. Khi thay khóa, cần tính đến thư đang chờ. Không ghi phản hồi SMTP chứa thông tin nhạy cảm vào log.

Hàng đợi có thể gửi lặp nếu SMTP nhận thư nhưng transaction đánh dấu thành công thất bại; không cam kết exactly-once. Cùng Message-ID giúp đối chiếu. Không tự gửi các dòng dữ liệu mẫu đến email bên ngoài để kiểm thử.
## Mẫu email KHub —02/12/2026
Mẫu tại backend/app/invitation_email_template.py có bản plain và HTML: tên cơ sở/người nhận/chức vụ/email, mã một lần, hạn giờ Việt Nam, CTA kích hoạt và hướng dẫn3bước. Dùng mã mời để tự đặt mật khẩu, không gửi mật khẩu dài hạn như ảnh tham chiếu. SMTP sender/worker/outbox/status giữ hiện có. Preview dùng dữ liệu tổng hợp tại docs/verification/manual-invitation-2026-12-02/email-preview.html; đây không phải thư đã gửi Gmail.
Kiểm local02/12: SMTP_PASSWORD chưa điền; chưa gửi thật. MFA_ENCRYPTION_KEY env trống nhưng development có fallback .run/mfa.key, không tạo/đổi khóa nếu đang có dữ liệu mã hóa. Không đưa secret vào Git/chat.
