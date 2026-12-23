# Kiểm tra Cài đặt với tài khoản chủ cơ sở ngày 24/12/2026

Dùng Chrome máy tính với giao diện lấy từ khub.io.vn, FastAPI tại máy và PostgreSQL thử nghiệm riêng. Đăng nhập vai trò owner. Không sửa dữ liệu VPS.

| Thao tác | Kết quả |
| --- | --- |
| Lưu và tải lại thông tin công ty, nhân viên, hợp đồng, xếp lịch, chấm công, lương | Giữ giá trị thử và 19 công tắc cho phép sửa, lần lượt 1, 1, 0, 3, 8, 6. Không tính 11 trạng thái có khóa |
| Điều kiện chấm công | Tạo bộ phận thử thành công, thêm điều kiện, chọn bộ phận và lưu trả HTTP 500, ERR-202 |
| WiFi và GPS | Lưu WiFi thử. Hủy ở bước xác nhận xóa. Lưu tọa độ giả lập và tải lại bán kính 123 m thành công |
| Lương | Lưu hạn mức cá nhân rồi chuyển về mức chung thành công |
| Nghiệp vụ | Tạo kỹ năng thành công. Cập nhật đợt từ phiên bản 11 lên 12 rồi lưu chính sách gửi 11 trả 409. Tải lại, lưu chính sách từ 12 lên 13 rồi cập nhật đợt gửi 12 trả 409. Tải lại và thử lại thành công, ERR-201 |
| Bảo mật | Lưu và ngừng dùng chứng thư thử, đổi mật khẩu, đăng nhập lại và xác nhận bật MFA đều trả 200 |
| Điều hướng | 12 liên kết mở đúng đường dẫn. Xem được lịch sử và mở mã QR đăng ký thiết bị |

Chưa xác nhận ghép hoặc thu hồi thiết bị thật, duyệt khuôn mặt, vị trí thực tế hay tác động của từng cài đặt khi chạy nghiệp vụ trên VPS.

Bằng chứng cục bộ trong .run gồm owner-real.xml (39 kiểm thử backend đạt), testsections.log, ownerlinks.log, otherbuttons.log, ownerextra.log, ownerextras.log, revconfirm.log, gpsverify.log và ownersecurity.log. Không chia sẻ log thô chứa thông tin phiên thử.

## Kiểm tra sau sửa
- Chrome với bản dựng mới, FastAPI và PostgreSQL thử riêng. Thêm điều kiện chấm công trả 200, tải lại thấy điều kiện, xóa và lưu trả 200.
- Lưu đợt rồi lưu chính sách từ 4 đến 6, lưu chính sách rồi lưu đợt từ 6 đến 8 đều trả 200. Giá trị đang nhập ở chính sách vẫn còn khi lưu đợt. Sau thêm kỹ năng, lưu đợt từ 10 lên 11 trả 200.
- 40 kiểm thử đạt, bao gồm kiểm tra xung đột khác phiên và quyền theo tổ chức. Bằng chứng cục bộ trong .run/fixdept.log, .run/fixrev.log và .run/owner-real.xml.
