# ADR-029 — Thanh toán gói chi nhánh bằng SePay hosted checkout

Ngày 03/12/2026. Quyết định phạm vi theo yêu cầu trực tiếp: dùng bảng giá hiện tại, tích hợp tham khảo LifeSync AI; đổi gói ngay không hoàn/bù tiền gói cũ. Trạng thái thực thi/kiểm chứng xem STATUS.

KHub dùng FastAPI/SQLAlchemy/PostgreSQL hiện có, không thêm billing microservice hoặc mang NestJS/Prisma/Stripe từ LifeSync sang. Backend ký hosted checkout SePay, giữ snapshot đơn hàng, actor và branch; frontend không tự cấp quyền hoặc gửi tổng tiền làm nguồn tin cậy.

IPN server-to-server được xác thực bằng secret độc lập, kiểm chi tiết thanh toán và unique transaction theo môi trường. Branch lock trước order lock, atomic order + entitlement + audit. Sandbox tách khóa subscription theo môi trường và không thay `PayrollAccess`. Production nối entitlement trả phí vào quyền payroll hiện hữu; không tuyên bố mọi giới hạn thương mại đã được enforce trên toàn bộ HRM.

Gia hạn cùng gói giữ phần hạn còn lại; đổi gói tính lại từ lúc xác nhận. Thời hạn tháng theo lịch Việt Nam, lưu UTC. Giao dịch void/nhân sự tăng quá gói đưa vào đối soát, không tự hoàn tiền hoặc xóa ledger. Chưa hỗ trợ recurring charge, hoàn tiền tự động và màn đối soát.

Không tái sử dụng callback merchant đang phục vụ LifeSync bằng cách ghi đè IPN. Cần cấu hình KHub riêng hoặc thiết kế router dùng chung sau khi kiểm tra tài khoản thực. Credentials server-only, không đưa vào frontend/Git/prompt. Hướng dẫn thao tác: [SePay subscriptions](../operations/SEPAY-SUBSCRIPTIONS.md).
