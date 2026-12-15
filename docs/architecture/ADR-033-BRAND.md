# ADR-033 · Thưởng giới thiệu và lịch sử thương hiệu

Ngày 16/12/2026. Bổ sung ADR-029 theo yêu cầu chủ sản phẩm.

- Mã gắn chi nhánh, chủ nhận thưởng được ghi khi xác thực email đăng ký mới. Khóa chính referrals.customer_id giới hạn một lượt trên mỗi tài khoản được mời. Máy chủ không nhận mã bổ sung sau đăng ký.
- Giao dịch xác nhận đơn thật khóa dòng giới thiệu và chi nhánh nhận thưởng. Gói còn hạn cộng ba tháng lịch đồng thời với PayrollAccess. Nếu chưa có gói còn hạn, earned_at giữ quyền chờ và applied_at được ghi khi mua bất kỳ gói thật nào. Khóa chi nhánh tuần tự hóa các lần mua và cộng thưởng. Không tự trừ thưởng khi phát sinh yêu cầu hoàn tiền, cần đối soát.
- Hủy tại KHub đóng thời hạn đơn. Khoản chuyển đến sau khi hủy được đưa vào đối soát. Mỗi chi nhánh giữ đơn riêng, không có giao dịch gộp.
- API /brand dùng quyền owner và kiểm tra quyền sở hữu tại cơ sở dữ liệu. Thống kê giới thiệu không trả danh tính khách mới. Nhật ký không sao chép nội dung request. Các mã thao tác được tách khỏi ghi chú quản trị. Nhật ký mặc định cho API ghi dữ liệu dùng SQLAlchemy khi thiếu sự kiện nghiệp vụ tại chi nhánh. Không bao gồm mọi thao tác đọc, công việc nền, SQL chạy ngoài ứng dụng hoặc thao tác chưa từng ghi trước khi phát hành.
- Migration 0078 thêm mã, bảng referrals và thời điểm hủy. Kiểm thử ở backend/tests/test_subscription_payments.py và scripts/verify-brand-account.mjs.
