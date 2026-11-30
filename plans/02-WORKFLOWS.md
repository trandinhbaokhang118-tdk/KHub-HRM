# Workflow nghiệp vụ

## Chu kỳ lập lịch tuần

```mermaid
flowchart TD
    A[Quản lý tạo ca và nhu cầu] --> B[Mở đăng ký với deadline]
    B --> C[Nhân viên khai báo rảnh và ca mong muốn]
    C --> D[Đóng đăng ký và chụp snapshot]
    D --> E[Tạo bản nháp]
    E --> F[Phân công thủ công hoặc OR-Tools]
    F --> G[Kiểm tra hard constraints và thiếu người]
    G --> H{Lịch đạt điều kiện công bố?}
    H -->|Không| I[Hiện nguyên nhân để quản lý sửa dữ liệu]
    I --> E
    H -->|Có| J[Quản lý duyệt và công bố phiên bản]
    J --> K[Thông báo và nhân viên xem lịch]
    K --> L[Yêu cầu đổi ca hoặc điều chỉnh]
    L --> M[Kiểm tra lại và công bố bản cập nhật]
```

1. Quản lý chọn tuần, tạo các ca cụ thể từ template; kiểm tra ngày lễ/nhu cầu thực tế bằng tay trong MVP.
2. Nhân viên khai báo khoảng rảnh. Đăng ký ca là preference riêng; ca đã đăng ký phải nằm trong khoảng rảnh. Không đăng ký không đồng nghĩa chắc chắn không rảnh.
3. Deadline khóa chỉnh sửa thông thường. Mở lại cần lý do và tăng input version.
4. Mỗi lần tối ưu dùng snapshot ca, rảnh, kỹ năng, hạn mức, lịch đã chốt và policy version.
5. Quản lý xem thiếu người, tổng giờ, chênh lệch công bằng, đề xuất và xung đột. AI chỉ giúp giải thích ứng viên cho một ca.
6. Công bố theo transaction khi draft version và input version còn đúng. MVP chặn công bố nếu thiếu nhu cầu; không cho quản lý miễn trừ hard constraints bằng một nút xác nhận.
7. Thông báo trong app được lưu cùng transaction; gửi ra ngoài không thuộc MVP.

## Trạng thái

| Đối tượng | Trạng thái | Chuyển trạng thái |
|---|---|---|
| Đợt đăng ký | open → closed | Quản lý mở/đóng, tự đóng theo deadline khi truy cập/ghi |
| Schedule version | draft → published → superseded | Bản published bất biến; sửa bằng draft mới rồi thay thế nguyên tử |
| Optimization job | queued → running → completed / failed / stale | completed có solver_status riêng; INFEASIBLE là kết quả solver, không phải lỗi hệ thống |
| Swap request | awaiting_recipient → awaiting_manager → approved / rejected / cancelled / expired | Chỉ actor hợp lệ đổi trạng thái; request cũ hết hiệu lực khi assignment bị thay |

`completed` không có nghĩa solver tìm được nghiệm. Không dùng từ “tối ưu” với trạng thái FEASIBLE mà chưa có bằng chứng optimality.

## Đổi ca

MVP ưu tiên đổi hai assignment: A đang có ca S1, B có ca S2. Có thể bổ sung nhượng ca một chiều nếu khảo sát cần; không gộp hai dạng mà thiếu tiêu chí.

```mermaid
sequenceDiagram
    actor A as Nhân viên A
    actor B as Nhân viên B
    actor M as Quản lý
    participant API
    participant DB
    A->>API: Gửi yêu cầu S1 đổi S2 và version
    API->>DB: Kiểm tra quyền, lịch còn hiệu lực, lưu request
    B->>API: Đồng ý yêu cầu
    API->>DB: Chuyển awaiting_manager
    M->>API: Duyệt với version hiện tại
    API->>DB: Khóa lịch và assignment, đọc lại dữ liệu
    API->>API: Kiểm tra overlap, rảnh, kỹ năng, giờ, policy
    alt Hợp lệ
        API->>DB: Tạo lịch phiên bản mới, swap, audit, notification; commit
    else Xung đột hoặc stale
        API-->>M: 409 hoặc 422 và lý do; giữ nguyên lịch
    end
```

Không cho A tạo yêu cầu từ ca người khác, B duyệt thay người khác hoặc nhân viên tự ghi assignment. Mỗi assignment chỉ có một yêu cầu đổi đang mở theo chính sách MVP. Trước duyệt kiểm tra lại toàn bộ ca liên quan; kiểm tra lúc gửi là chưa đủ.

## Điều chỉnh và lỗi

- Hai quản lý thao tác cùng lúc: update cần `version`; stale trả 409, UI tải lại và cho so sánh, không ghi đè tự động.
- Solver đang chạy nhưng có người đổi giờ rảnh: kết quả đánh dấu stale; chạy lại trên snapshot mới.
- Không đủ người: hiển thị ca/nhóm kỹ năng thiếu, số ứng viên hợp lệ và nguyên nhân loại; không tự bỏ điều kiện nghỉ hoặc kỹ năng.
- Mất mạng sau submit: mutation có idempotency key ở thao tác công bố/duyệt/job để tránh tạo hai lần.
- Ca qua đêm: chọn ngày bắt đầu và ngày kết thúc rõ ràng; giờ theo phút, không tính bằng phép trừ giờ trong ngày.

## Đăng ký trực tiếp ca — yêu cầu23/11/2026
Nhân viên chọn ca cụ thể đã được cơ sở tạo trong đợt đang mở; không nhập giờ riêng. Backend lấy interval từ ca, nếu chưa được khoảng rảnh bao phủ thì lưu thêm đúng interval đó trong cùng transaction; không sửa published. Hủy đăng ký gỡ preference, giữ khoảng rảnh đã xác nhận để không làm mất tính hợp lệ lịch hiện có. Owner/quản lý có schedule.read xem đăng ký theo scope bộ phận. Theo yêu cầu trực tiếp mới, admin đã MFA được đọc danh sách đăng ký qua GET /branches/{bid}/registrations (100/trang); không được ghi/phân công. Đây là ngoại lệ đọc nghiệp vụ hẹp so với rule admin trước đây.
