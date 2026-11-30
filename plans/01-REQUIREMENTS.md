# Yêu cầu và tiêu chí nghiệm thu

## Mở rộng được người dùng chốt

R15 hiện là ba vai trò employee/owner/admin, không còn cấp1/2/3. R18 chấm công điện thoại/thiết bị/vị trí/xác minh, R19 giờ thực/rate/bảng lương ngày-tháng, R20 payment ledger và hồ sơ thiệt hại/giải trình. Acceptance và dependencies T19–T24 ở plan14; chưa có bằng chứng triển khai các R18–R20.


## Ma trận truy vết

| ID | Yêu cầu | Màn hình / API | Nghiệm thu quan sát được | Task |
|---|---|---|---|---|
| R01 | Tài khoản và RBAC | Login, Profile / auth | Sai mật khẩu bị từ chối; logout thu hồi phiên; nhân viên gọi API admin bị chặn | T02 |
| R02 | Quản lý nhân viên | Employees / employees | Tạo/sửa/tìm/lọc; mã trùng bị chặn; nghỉ việc không mất lịch cũ | T03 |
| R03 | Kỹ năng | Employee detail / skills | Gán kỹ năng và mức; cập nhật làm lịch draft cần kiểm tra lại | T03 |
| R04 | Quản lý ca | Shifts / shift-templates, shifts | Tạo ca theo ngày, nhu cầu số người/vai trò/kỹ năng; xử lý qua đêm | T04 |
| R05 | Đăng ký | Availability / availability, registrations | Nhân viên chỉ sửa dữ liệu mình, trước deadline; hiển thị chưa được phân công | T04 |
| R06 | Phân công và điều chỉnh | Schedule / assignments | Không nhận người trùng ca, thiếu kỹ năng, vượt giới hạn; lịch draft có thể thiếu người nhưng có cảnh báo | T05 |
| R07 | Đổi ca | Requests / swap-requests | Người nhận đồng ý, quản lý duyệt; kiểm tra lại; commit toàn bộ hoặc không thay đổi | T06 |
| R08 | AI gợi ý | Candidate drawer / recommendations | Gợi ý nằm trong tập hợp lệ, có lý do; API lỗi vẫn dùng điểm quy tắc; ghi trạng thái fallback | T07 |
| R09 | OR-Tools | Optimize dialog / optimization-jobs | Không vi phạm hard constraints; trả trạng thái FEASIBLE/OPTIMAL/INFEASIBLE/UNKNOWN rõ ràng; không tự công bố | T08 |
| R10 | Thống kê | Reports / reports | Số ca và giờ phân công đối chiếu đúng dataset cố định; không gọi là chấm công | T09 |
| R11 | Hồ sơ phân tích | docs/diagrams | Use case, sequence, class, ERD thống nhất với API/schema cuối | T01–T12 |
| R12 | Triển khai | Docker / health | Khởi động môi trường sạch, migrate, seed, backup/restore theo hướng dẫn | T11 |
| R13 | Đánh giá AI/tối ưu | benchmarks | Có baseline, seed, cấu hình, raw results và phân tích giới hạn | T10 |
| R14 | Bàn giao | docs/thesis, demo | Mã nguồn, DB, hướng dẫn, báo cáo, slide, bản ghi demo và danh mục CD/DVD | T12 |
| X01 | RAG tùy chọn | Knowledge / knowledge-query | Trích đúng nguồn được cấp quyền, không trả lời khi thiếu chứng cứ, không ghi lịch | T13 |

## Phân quyền hai vai trò

| Hành động | Quản trị viên / quản lý | Nhân viên |
|---|---|---|
| Tài khoản, kỹ năng, chính sách, ca | Quản lý trong cơ sở | Xem hồ sơ bản thân, đổi mật khẩu |
| Rảnh / đăng ký ca | Xem trong cơ sở; sửa thay có audit | Xem/sửa của mình khi mở đăng ký |
| Lịch | Tạo draft, gán, tối ưu, công bố | Xem lịch công bố của mình; danh sách đồng ca tối thiểu nếu cơ sở cho phép |
| Đổi ca | Duyệt/từ chối | Gửi, nhận, chấp thuận/từ chối liên quan đến mình |
| Thống kê | Toàn cơ sở | Chỉ số giờ/ca của mình |
| AI | Xin gợi ý nhân viên | Không xem danh sách hồ sơ nhân viên khác |
| RAG nếu bật | Quản lý tài liệu | Chỉ tài liệu được phép đọc |

Mọi quyền kiểm tra ở backend trên actor + đối tượng + cơ sở. Ẩn nút frontend không thay cho authorization. `business_id`/`branch_id` lấy từ phiên và quyền actor, không tin ID người dùng gửi lên.

## Quy tắc nền tảng

Yêu cầu mở rộng18/11: R-HRM-32 toàn bộ sidebar theo plan32. S04 tuyển dụng theo ADR-016: tin/kênh/ứng viên scoped, lifecycle/version/history, chuyển thành nhân viên atomic và không vượt chỉ tiêu; không phải yêu cầu gốc trong tờ nhiệm vụ. S01–S03 và các nhóm sau có trạng thái riêng trong STATUS.

- Thời gian lưu UTC, hiển thị Asia/Ho_Chi_Minh. Ca là `[start, end)`; 08:00–12:00 và 12:00–16:00 không trùng nhưng vẫn phải thỏa thời gian nghỉ đã cấu hình.
- Quản lý cấp tài khoản trực tiếp hoặc mã mời cho hồ sơ nhân viên. Theo yêu cầu UI đăng ký 06/10, nhân viên tự đặt tài khoản/mật khẩu bằng mã mời một lần; không tự chọn cơ sở/vai trò quản lý. ADR-007 mô tả giả định policy này. Khóa tài khoản khác với nghỉ việc; nhân viên nghỉ việc không nhận ca mới.
- Xóa nhân viên = archive khi có lịch sử. Không cascade xóa lịch công bố.
- Chỉ lịch công bố được tính vào báo cáo chính thức; draft có báo cáo preview riêng.
- Điều chỉnh sau công bố tạo phiên bản mới có audit và thông báo. Không sửa âm thầm lịch nhân viên đã xem.
- UI/API/solver sử dụng cùng validation service; backend kiểm tra lại trước mọi thao tác ghi.

## Chất lượng mục tiêu

Các con số dưới đây là mục tiêu thử nghiệm, không phải kết quả đã đạt: 0 vi phạm hard constraints; CRUD p95 dưới 500 ms với 50 người/1 cơ sở trên máy demo sau warm-up; solver giới hạn mặc định 10 giây cho 50 người × 7 ngày × 3 ca; UI usable tại 360 px và 1440 px. Ghi máy, số lần lặp, dữ liệu và cold/warm khi đánh giá. Nếu không đạt, công bố số đo và giới hạn phạm vi thay vì che kết quả.

## Yêu cầu mở rộng trực tiếp 06/10/2026

| ID | Yêu cầu | Task / nghiệm thu |
|---|---|---|
| R15 | Nhiều cơ sở và quản lý cấp1/2/3 | T14–T15, membership/quyền backend, xem plan13 |
| R16 | Xếp lịch và đăng ký đúng cơ sở | T16, tái sử dụng R05–R09 và hard constraints |
| R17 | QR mở đợt đăng ký lịch | T17–T18, login/scope/deadline/thu hồi và E2E |

Ma trận hai vai trò phía trên là bản hiện tại; phân cấp mới đang đề xuất tại [plan13](13-MULTI-BRANCH-AND-QR.md).
