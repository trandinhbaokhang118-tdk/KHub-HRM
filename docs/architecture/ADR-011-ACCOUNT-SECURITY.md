# ADR-011 — MFA và khôi phục tài khoản

Ngày 07/10/2026. Đã triển khai API/schema0012–0013 và UI; kiểm chứng trình duyệt MFA/onboarding vẫn chưa hoàn tất.

Admin phải bật TOTP và có session đã xác minh MFA trước khi truy cập quản trị. Không tạo thêm vai trò. Secret TOTP được mã hóa Fernet bằng MFA_ENCRYPTION_KEY riêng; PostgreSQL lưu ciphertext, không lưu seed rõ. Khóa phát triển nằm ngoài Git trong .run/mfa.key; production phải đặt secret riêng và backup khóa trong nơi hạn chế quyền. Mất khóa không thể giải mã secret và không được bỏ qua xác thực.

Setup yêu cầu mật khẩu hiện tại và tạo pending seed có hạn10phút. Confirm kiểm tra TOTP6số theo RFC6238, chu kỳ30giây, dung sai một bước. User row lock và counter chỉ tăng ngăn dùng lại mã đã chấp nhận;10mã khôi phục ngẫu nhiên chỉ lưu hash, dùng một lần. Bật MFA thu hồi session khác. Refresh giữ mức xác minh của session; login mới cần OTP hoặc backup code.

Owner cấp mã khôi phục mật khẩu cho employee thuộc cơ sở đang chọn; admin đã xác minh MFA cấp cho owner. Yêu cầu mật khẩu hiện tại và lý do; không tự cấp cho mình. Mã có hạn30phút, chỉ lưu hash, cấp lại vô hiệu mã chưa dùng trước đó. Redeem kiểm tra lại issuer/target/scope và thu hồi tất cả session của target; không tắt MFA. Không gửi email/SMS tự động và không gọi đây là khôi phục email self-service. Owner activation riêng có hạn48giờ, owner tự đặt mật khẩu, không nhận mật khẩu mẫu.

Admin bootstrap là thao tác operator riêng, từ chối nếu đã có admin; không nâng quyền tài khoản hiện hữu. Không cấp quyền xem dữ liệu vận hành employee/lịch cho admin từ việc có quyền metadata doanh nghiệp.

Giới hạn còn lại: chưa có email provider; chưa có quy trình operator phục hồi khi mất cả authenticator và backup codes; chưa diễn tập xoay khóa MFA; chưa nghiệm thu admin MFA trên điện thoại thật. Nguồn kỹ thuật: [RFC6238](https://www.rfc-editor.org/rfc/rfc6238), [Fernet](https://cryptography.io/en/latest/fernet/).
