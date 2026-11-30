# Hướng dẫn sử dụng KHub

## HRM cập nhật 07/10

- Chủ cơ sở: **Cơ sở → Giao quyền quản lý** chọn nhân viên có tài khoản thuộc cơ sở của bạn, cấp hoặc thu hồi quyền. Quản lý được giao quyền thấy nhân viên/lịch/nghỉ/giao việc của cơ sở, không có quyền owner/admin; lịch cá nhân vẫn ở nhóm Lịch cá nhân. Quyền được kiểm tra lại từ DB khi thao tác.
- **Nghỉ phép**: owner tạo loại nghỉ/quota giờ; nhân viên chọn loại, khoảng giờ và lý do. Quản lý khác người gửi duyệt/từ chối. Nếu xung đột lịch đã công bố, điều chỉnh và công bố revision trước rồi duyệt lại. Nghỉ đã duyệt chặn phân công; chưa quy đổi nhãn paid thành tiền lương.
- **Hồ sơ & cài đặt → QR đăng ký lịch**: chọn đúng tuần đang mở, chia sẻ mã/liên kết cho nhân viên. QR giữ cơ sở/tuần qua đăng nhập; không cấp tài khoản hoặc dùng chấm công. Cần origin HTTPS truy cập được từ điện thoại khi đưa vào vận hành; localhost chỉ dùng máy development.
- **Giao việc**: quản lý tìm nhân viên, nhập hạn và checklist. Người nhận tick các mục và gửi kiểm tra; quản lý khác người nhận duyệt hoặc trả lại kèm lý do. Completed/cancelled không sửa tiếp; lịch sử có người thao tác và thời điểm. Chưa có lặp lại/ảnh đính kèm.

Các mục bên dưới là hướng dẫn checkpoint trước mở rộng. Trạng thái release ở `plans/STATUS.md`; chấm công/face/lương/thanh toán/thiệt hại chưa triển khai.

## Chủ cơ sở và chọn cơ sở

Menu **Cơ sở** liệt kê các cơ sở thuộc sở hữu. **Thêm cơ sở** tạo tên/địa chỉ với dữ liệu trống. **Chỉnh sửa** cập nhật thông tin; **Vào cơ sở** hoặc selector **Đổi cơ sở** trên sidebar đổi context và tải lại app để bỏ dữ liệu cơ sở trước. Nhân viên thấy cơ sở mình thuộc và cơ sở được giao quản lý.

Badge vai trò có chữ và màu: chủ cơ sở vàng, nhân viên xanh, quản lý cơ sở xanh dương, quản trị viên tím. Quản trị viên có danh mục và khóa/mở cơ sở với lý do, không truy cập CRUD nhân viên hay lịch nghiệp vụ. Chấm công/lương/thiệt hại chưa triển khai; không dùng giờ phân công để trả lương. Mục Quản lý bên dưới nay thuộc vai trò Chủ cơ sở hoặc quản lý được giao quyền.

## Quản lý

1. Đăng nhập tài khoản đã bootstrap. Trong Hồ sơ & cài đặt, thêm kỹ năng và xác nhận giới hạn giờ/ngày, nghỉ giữa ca. Giới hạn tuần/mục tiêu đặt theo nhân viên; cấu hình demo không phải kết luận pháp luật.
2. Nhân viên: tạo hồ sơ, mã, vị trí, skills levels và tài khoản tùy chọn. Có thể tìm, sửa và lưu trữ. Người đã có ca công bố tương lai cần điều chỉnh lịch hợp lệ trước khi lưu trữ.
3. Ca làm: tạo tuần từ thứ Hai, deadline và ca; mỗi nhu cầu có số người + kỹ năng tối thiểu. Ca qua đêm phải chọn ngày kết thúc đúng. Trước khi có lịch sử phân công có thể sửa ca; sau công bố cấu trúc ca không sửa. Dùng “Lưu mẫu” ở ca để lưu giờ/nhu cầu, “Dùng mẫu” để tạo ca mới. Mẫu đổi không tác động ca cũ.
4. Nhân viên khai báo rảnh và đăng ký mong muốn. Đăng ký ca không đồng nghĩa được phân công; backend chỉ cho đăng ký khi đủ rảnh và trước deadline.
5. Lịch làm việc: mở vị trí còn thiếu, gợi ý hoặc gán thủ công. “Gợi ý nhân viên” có nhãn online/fallback; backend kiểm tra ứng viên, manager quyết định. Có thể khóa phân công để solver giữ lại.
6. “Tối ưu lịch” chạy job ngoài API; xem trạng thái, phương án rồi áp dụng vào draft. INFEASIBLE = chứng minh không có lời giải theo input; UNKNOWN = hết thời gian/chưa có kết luận. Diagnostic cho thấy thiếu người nhưng không được công bố nếu chưa đủ nhu cầu.
7. Kiểm tra và công bố. Stale/version 409 phải tải lại dữ liệu, không nhấn lặp vô hạn. Employee chỉ thấy lịch đã công bố. Điều chỉnh tạo revision mới, lịch cũ vẫn trong history/audit.
8. Yêu cầu đổi ca: chỉ duyệt khi người nhận đã đồng ý. Duyệt revalidate cả lịch và commit atomic; không duyệt khi đang có draft điều chỉnh. Báo cáo tính active published, không đếm superseded. CSV là giờ phân công.

## Nhân viên

Nhận mã mời: quản lý vào Nhân viên, chọn biểu tượng vé **Mời đăng ký** ở hồ sơ active chưa có tài khoản → **Tạo mã mời** → sao chép và gửi riêng. Không dùng mã của người khác. Mã hết hạn sau 7 ngày, dùng một lần; cấp lại vô hiệu mã cũ. Trang đầu chọn **Đăng ký**, dán mã, đặt tài khoản và mật khẩu ít nhất 12 ký tự, xác nhận mật khẩu. Đăng ký thành công mở lịch của chính bạn. Nếu mã sai/hết hạn/đã dùng, liên hệ quản lý cấp mới. Quản lý vẫn có thể cấp account trực tiếp như trước.

1. Đăng nhập tài khoản quản lý cấp, đổi password cá nhân.
2. Đăng ký ca: khai báo các khoảng rảnh đủ ngày/giờ, có thể qua đêm. Lưu và chọn ca mong muốn trước deadline. Khi đợt đóng, nút lưu/đăng ký bị khóa; không sửa thay dữ liệu đồng nghiệp.
3. Lịch của tôi: xem ca chính thức, giờ Việt Nam và thông báo công bố. Khi cần đổi, chọn ca của mình, ca đồng nghiệp, nêu lý do và gửi.
4. Người nhận vào Đổi ca, đồng ý hoặc từ chối. Người gửi có thể hủy khi đang chờ. Chỉ sau quản lý duyệt lịch mới thay đổi; yêu cầu cũ có thể hết hiệu lực khi công bố revision khác.
5. Giờ phân công chỉ hiển thị dữ liệu của mình, không phải bảng chấm công/lương. Thông báo ở biểu tượng chuông; mở từng thông báo để đánh dấu đã đọc.

## Tài khoản và hồ sơ bổ sung 07/10

Admin vào quản trị phải thiết lập MFA bằng Authenticator, xác nhận mã6số và lưu mã khôi phục dùng một lần ở nơi riêng tư. Đăng nhập lần sau điền mã MFA hoặc backup code. Trang Doanh nghiệp cho admin cấp tài khoản owner inactive và mã kích hoạt48giờ; owner dùng **Kích hoạt chủ doanh nghiệp** trên trang đăng nhập và tự đặt mật khẩu. Chưa có email gửi tự động.

Owner dùng **Bộ phận & hồ sơ** để tạo/sửa/ngừng dùng bộ phận, cập nhật chức vụ/trạng thái làm việc có lý do và xem lịch sử. Nhãn **Chưa xác định** giữ dữ liệu cũ cho tới khi chủ xác nhận. Employee gửi yêu cầu sửa tên của mình; người quản lý khác duyệt, không tự duyệt. Khi hồ sơ đã thay đổi, yêu cầu cũ cần kiểm tra lại.

Owner có thể **Khôi phục tài khoản** employee trong cơ sở; admin đã xác minh MFA cấp mã cho owner. Cấp mã cần mật khẩu hiện tại và lý do kiểm tra danh tính. Người nhận dùng **Khôi phục mật khẩu** trên trang đăng nhập; mã hết hạn30phút, dùng một lần, cấp lại vô hiệu mã cũ. Đổi mật khẩu bằng mã thu hồi các phiên cũ và giữ MFA; không dùng để vượt qua MFA đã bật.

## Lỗi có thể gặp

- 401: phiên hết hạn/đã thu hồi; đăng nhập lại.
- 403/404: thiếu quyền hoặc đối tượng ngoài cơ sở; không chia sẻ token để vượt quyền.
- 409: dữ liệu đã đổi, ca có history, quá deadline hoặc xung đột; đọc thông báo và tải lại.
- 422: trường nhập/rule không hợp lệ. Kiểm tra rảnh toàn ca, skill levels, giờ/nghỉ và số người.
- Job stale: input đổi sau lúc tạo job; chạy lại trên snapshot mới.
- AI fallback: vẫn có ứng viên theo quy tắc; chưa phải API AI online.

## Công thực và lương cơ bản

Nhân viên vào **Công thực**, chọn **Đề nghị bổ sung công**, nhập giờ làm thực đã xảy ra, khoảng nghỉ không hưởng lương nếu có và lý do/căn cứ. Không gửi công tương lai hoặc trùng khoảng đang chờ/đã duyệt. Người quản lý khác chọn **Kiểm tra và duyệt** hoặc **Từ chối**, ghi căn cứ; không tự duyệt công mình. Công ngày/tháng chỉ lấy các khoảng đã duyệt, chia ngày theo giờ Việt Nam. Đây là luồng điều chỉnh thủ công; check-in thiết bị/vị trí/khuôn mặt chưa bật.

Owner vào **Lương & thanh toán**, tìm nhân viên, thêm đơn giá VND/giờ và ngày hiệu lực rồi tạo bản nháp tháng. Đơn giá lưu bất biến; thay đổi bằng ngày hiệu lực mới. Xem **Chi tiết và chứng từ** để đối soát công/đơn giá/tiền từng ngày. Tiền làm tròn theo từng ngày; tổng tháng không cộng lương ngày lần nữa. **Tính lại bản nháp** khi công hoặc đơn giá đổi; **Kiểm tra và chốt kỳ** chỉ cho tháng đã kết thúc và không còn công chờ duyệt.

Kỳ đã chốt không sửa trực tiếp hoặc thêm công vào kỳ. Chưa có quy trình reversal/điều chỉnh kỳ đã chốt; không chỉnh SQL để thay số tiền. **Ghi nhận đã trả** lưu số tiền, thời điểm, phương thức và mã chứng từ; không chuyển khoản. Có thể ghi trả nhiều lần nhưng không vượt phần còn lại. Nhân viên chỉ xem phiếu lương đã chốt của mình; quản lý cơ sở không có quyền lương người khác. Admin không truy cập công/lương.

Lương hiện tại chỉ là lương cơ bản theo giờ từ công điều chỉnh đã duyệt, chưa OT/ca đêm/ngày lễ/phụ cấp/nghỉ hưởng lương/thuế/bảo hiểm hoặc khấu trừ sự cố. Ứng dụng không có POS. Tài liệu RAG chưa được nhập vào hệ thống.
