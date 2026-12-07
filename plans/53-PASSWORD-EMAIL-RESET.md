# Quên mật khẩu bằng mã email —05/12/2026

Theo ba ảnh người dùng: /forgot-password nhập email → gửi mã → mã sáu số + mật khẩu mới/nhập lại → xác nhận → về đăng nhập. Dùng thương hiệu KHub, email HTML/plaintext, thông báo thư rác và gửi lại sau60giây. Giữ mức tối thiểu12ký tự của khôi phục hiện hữu, có chữ/số/ký tự đặc biệt; MFA không bị tắt.

Migration0069 chứa challenge hash/codeHMAC/email/account/expiry/attempts; không lưu mã plaintext. Mã5phút/5lần thử/một lần dùng, mã mới thay mã cũ; khóa hàng để chỉ một xác nhận thắng. Origin/privacy/rate limit, thu hồi mọi AuthSession và recovery grant cũ trong cùng transaction. Không tự đăng nhập sau đổi mật khẩu. Tài khoản admin tiếp tục quy trình khôi phục riêng; chỉ email đăng nhập duy nhất được dùng, không tự coi email hồ sơ chưa xác minh là quyền khôi phục.

Cùng response/SMTP path cho email không có account; mã của email không khớp tài khoản không thể đổi mật khẩu. SMTP không sẵn sàng/lỗi trả503, không giả gửi thành công. Không gửi thư thật trong test. SMTP VPS cần cấu hình riêng trước UAT nhận thư, không đưa credential vào Git/chat.

Acceptance: PostgreSQL expiry/attempts/resend/replay/concurrent confirm/session revocation/MFA retention/SMTP rollback; UI1440/390 email/code/password mismatch/error/success/cooldown; TypeScript/ESLint/Ruff. Trạng thái thực và evidence trong STATUS.

## Bố cục rút gọn và xác nhận chính sách — 07/12/2026

Theo yêu cầu, hai bước Quên mật khẩu và Gửi lại mã không yêu cầu checkbox hoặc header đồng ý chính sách. Điều kiện origin, rate limit, mã hết hạn/dùng một lần và độ dài mật khẩu giữ nguyên. Bước nhập mã bỏ nút Đổi email, hiển thị Gửi lại mã dạng liên kết màu xanh căn giữa, giữ thời gian chờ 60 giây. Giao diện rút gọn để vừa viewport thông thường; vẫn cho cuộn khi chiều cao quá nhỏ hoặc có nhiều thông báo.
