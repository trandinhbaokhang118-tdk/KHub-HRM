# KHub · Hướng dẫn trình bày dữ liệu trên pgAdmin

**Phạm vi** — PostgreSQL local, database `khub`, migration `0095`. ERD là ảnh chụp phiên bản cũ 0071. Dùng view 14 để xem ràng buộc hiện tại. Các view đọc dữ liệu hiện tại mỗi lần chạy. Số liệu bên dưới là kết quả tại thời điểm kiểm tra.

## Bắt đầu trong một phút

1. Trong pgAdmin, mở nhóm **KHub → KHub - Giang vien (14 views)**. Nếu chưa hiện, làm mới Servers hoặc đóng rồi mở lại pgAdmin.
2. Chọn **Databases → khub → Schemas → khub_review → Views**. Có thể nhấp phải một view và chọn **View/Edit Data → First 100 Rows**. PostgreSQL chỉ cấp quyền đọc.
3. Mở Query Tool trong database `khub`, chọn [BAT-DAU.sql](BAT-DAU.sql) và nhấn F5 để xem số dòng của 14 view. Kiểm tra đúng tài khoản `khub_lecturer` và `chi_doc = on`.
4. Tại database `khub`, mở **Query Tool → Open File → REVIEW.sql**. Bôi đen cả câu SELECT đầu tiên rồi nhấn **F5**. Kiểm tra tài khoản là `khub_lecturer`, cột `chi_doc` là `on`, hai cột quyền cuối đều là `false`. Nếu sai, chuyển sang đúng kết nối trước khi trình chiếu.
5. Chọn lần lượt các khối truy vấn cần minh họa rồi nhấn F5. Tên view bắt đầu bằng chữ số nên cần giữ dấu ngoặc kép. Mở **ERD.html** bằng trình duyệt để chọn module và tìm khóa ngoại. **ERD.pdf** có mục lục bấm được và 23 trang sơ đồ.

## Kịch bản trình bày 5 phút

| Thời gian | Câu SQL | Nội dung trao đổi |
|---|---|---|
| 0–1 phút | A, 01–03 | Xác minh quyền. Có 120 bảng và 263 khóa ngoại trong public. Hai cơ sở demo, 8 hồ sơ nhân viên. Vai trò ứng dụng và quyền kết nối PostgreSQL là hai khái niệm riêng. |
| 1–2 phút | 04–06, B | Theo cùng mã nhân viên từ kỹ năng tới khoảng rảnh. Giải thích điều kiện chọn nhân viên trước khi tối ưu. View 06 có 4 kết quả OPTIMAL với 14 lượt phân công mỗi kỳ. Không suy luận chất lượng phương án từ trạng thái worker. |
| 2–3 phút | 07, 08, C | Bốn kỳ đều có một bản đã công bố. Câu C trả về 0 dòng khi không kỳ nào có nhiều bản cùng công bố. Chỉ phân công có hiệu lực được dùng cho lịch hiện hành. Có 56 phân công cho 8 nhân viên. |
| 3–4 phút | 09, 10, D | Chỉ ra trạng thái, phiên bản yêu cầu và cặp nhân viên. Minh họa kiểm tra ca giao nhau theo khoảng [bắt đầu, kết thúc). Hai ca tiếp giáp được phép. Kết quả 0 cặp trùng chỉ áp dụng cho dữ liệu đang xem. |
| 4–5 phút | 11–14 | Phân biệt giờ phân công với công thực đã duyệt. Có 28 phiên chấm công và 112 giờ đã duyệt. Có 6 phiếu lương đã chốt và 2 bản nháp. View 11 gom theo tháng bắt đầu, không dùng để quyết toán. View 12 chỉ đếm phiếu lương. Kết thúc bằng nhật ký tổng hợp và các ràng buộc thật. |

## Đọc kết quả đúng cách

- **01, 14** mô tả cấu trúc public. Các view nghiệp vụ chỉ lấy cơ sở có cờ `demo`. Mã CS, TC, NV, KN, KY, DC là số thứ tự thay thế. Chúng có thể thay đổi khi thêm hoặc xóa dữ liệu. Không dùng các mã này làm mã nghiệp vụ.
- **04, 05, 08, 09** cho phép theo dõi cùng mã NV. Các mốc giờ hiển thị theo giờ Việt Nam. **10** tính một lần cho từng cặp ca cùng nhân viên, kể cả hai ca khác kỳ.
- **13** tổng hợp theo ngày và loại sự kiện. Không hiển thị tài khoản cụ thể. Để chứng minh sự kiện mới, thao tác trên đúng cơ sở demo của cùng database rồi chạy lại SELECT. VPS và database local tách biệt.
- **ERD** chỉ hiện tên bảng và cột khóa. Mỗi đường nối đi từ bảng tham chiếu tới bảng đích. Nhiều khóa cùng đích có thể dùng chung một mũi tên. Mở phần tra cứu trong HTML để xem từng cột và các liên kết ra ngoài module.

## Bảo vệ dữ liệu khi trình chiếu

Chỉ mở kết nối giảng viên. Đóng các tab quản trị, bảng gốc và lịch sử truy vấn khác trước khi chia sẻ màn hình. Người có quyền sử dụng toàn bộ máy vẫn có thể chọn kết nối khác. Chỉ chia sẻ bộ tài liệu, không gửi tệp mật khẩu, cấu hình pgAdmin hay thư mục dự án. Tài liệu không chứa bản sao dữ liệu hàng hoặc thông tin đăng nhập. Chỉ gắn cờ demo cho dữ liệu minh họa.
