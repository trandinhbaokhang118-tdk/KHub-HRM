# Sự cố và giải trình

Module `/incidents`, migration0017. Chủ cơ sở lập hồ sơ cho nhân viên đang hoạt động có tài khoản trong cơ sở; nhân viên chỉ thấy hồ sơ liên quan đến mình. Quản lý được ủy quyền không mặc nhiên được xem hồ sơ đồng nghiệp hoặc ghi nhận thu tiền. Admin không tham gia nghiệp vụ cơ sở.

Luồng: đã ghi nhận → yêu cầu giải trình → nhân viên giải trình → chủ cơ sở đề xuất (thiệt hại xác minh và số đề xuất riêng) → nhân viên đồng ý hoặc tranh chấp. Nếu không có trách nhiệm, chủ cơ sở kết thúc hồ sơ với số xác nhận0. Hồ sơ tranh chấp không cho ghi nhận thu; bản hiện tại chưa có quy trình mở lại/phúc tra quyết định đã kết thúc.

Chỉ sau nhân viên xác nhận mới ghi nhận khoản thực tế đã thu. Reference duy nhất theo hồ sơ; retry cùng key/body không ghi hai lần; nội dung khác cùng key trả409. Không được thu vượt số còn lại. API khóa cơ sở, trigger PostgreSQL khóa hồ sơ/kiểm tra số dư khi INSERT; lịch sử và collection không UPDATE/DELETE. Các khoản này không tạo PayrollPayment và không sửa phiếu lương.

Đây là hồ sơ và sổ ghi nhận, không chuyển tiền, không tự phạt/trừ lương, không xác định tính hợp pháp của một yêu cầu bồi thường. Chưa có private upload chứng cứ/biên bản ký hoặc reversal khoản thu. Cần nghiệp vụ chứng từ riêng trước khi gọi toàn bộ phần thiệt hại hoàn chỉnh.

Vận hành upgrade: backup DB hiện hữu trước, chạy migration bằng tài khoản migration và cấp quyền runtime theo `backend.app.migrate`. Không đổi runtime sang superuser. Không xóa bảng ledger để sửa số đã thu; tạm dừng thao tác hồ sơ và ghi lỗi cho đến khi có quy trình điều chỉnh được triển khai.

Endpoints: GET/POST `/api/v1/incidents`; POST `/incidents/{id}/actions/{action}`; POST `/incidents/{id}/collections` với Idempotency-Key. Action/body luôn có version/reason; collection chỉ ghi amount_vnd/reference.

```mermaid
erDiagram
  BRANCHES ||--o{ INCIDENTS : scopes
  EMPLOYEES ||--o{ INCIDENTS : involved
  INCIDENTS ||--o{ INCIDENT_EVENTS : history
  INCIDENTS ||--o{ INCIDENT_COLLECTIONS : receipts
```
