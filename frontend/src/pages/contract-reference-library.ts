const law =
  "https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Van-ban-hop-nhat-18-VBHN-VPQH-2026-Bo-luat-Lao-dong-695336.aspx";
const source = "Bộ luật Lao động – bản hợp nhất 18/VBHN-VPQH (2026)";
const contract = `BẢN THAM KHẢO — CHƯA PHÊ DUYỆT
Số: [số văn bản]. Ngày ký: [ngày].
Bên sử dụng lao động: [tên pháp lý, địa chỉ, mã số doanh nghiệp]. Người đại diện: [họ tên, chức danh, căn cứ đại diện].
Người lao động: [họ tên, ngày sinh, giới tính, nơi cư trú, số giấy tờ định danh].
1. Công việc và địa điểm: [chức danh, nhiệm vụ, cơ sở và địa chỉ].
2. Thời hạn: [loại hợp đồng, ngày bắt đầu, ngày kết thúc nếu có].
3. Lương: [mức, đơn vị thời gian]; phụ cấp, khoản bổ sung: [liệt kê]. Hình thức, kỳ hạn trả: [điền]. Chế độ nâng lương: [điều kiện, kỳ xét].
4. Thời giờ làm việc, nghỉ ngơi: [lịch, giờ, nghỉ ca, nghỉ tuần, phép]. Làm thêm theo thỏa thuận và quy định hiện hành; ghi rõ cách trả lương.
5. Trang bị bảo hộ, an toàn và vệ sinh lao động: [điền theo vị trí].
6. Bảo hiểm xã hội, y tế, thất nghiệp: [trách nhiệm, căn cứ áp dụng].
7. Đào tạo và phát triển kỹ năng: [nội dung, trách nhiệm].
8. Quyền, nghĩa vụ; sửa đổi, chấm dứt và giải quyết tranh chấp: [điền theo luật].
9. Hiệu lực, số bản, người giữ: [điền].
Hai bên ký và ghi rõ họ tên: [điền].
Hoàn thiện các trường trong ngoặc và rà soát trước khi ký. Không tự áp mức lương hoặc khấu trừ chưa xác nhận.`;
export const referenceTemplates = [
  {
    title: "Mẫu hợp đồng lao động xác định thời hạn",
    kind: "main",
    summary:
      "Điền ngày bắt đầu và kết thúc; đối chiếu giới hạn thời hạn theo luật.",
    source: "Công ty Luật Dragon – mẫu hợp đồng 2026",
    url: "https://vanphongluatsu.com.vn/mau-hop-dong-lao-dong/",
    body: contract,
  },
  {
    title: "Mẫu hợp đồng lao động không xác định thời hạn",
    kind: "main",
    summary: "Thỏa thuận không ấn định ngày kết thúc.",
    source,
    url: law,
    body: contract + "\nLoại: không xác định thời hạn; không ghi ngày hết hạn.",
  },
  {
    title: "Mẫu hợp đồng lao động bán thời gian",
    kind: "main",
    summary: "Bổ sung số giờ, ca làm thỏa thuận và cách trả lương.",
    source,
    url: law,
    body:
      contract +
      "\nLàm việc không trọn thời gian: [số giờ, ngày làm và cơ chế đăng ký ca].",
  },
  {
    title: "Mẫu hợp đồng thử việc",
    kind: "main",
    summary: "Điền thời gian, mức lương và tiêu chí đánh giá theo vị trí.",
    source,
    url: law,
    body: `THỎA THUẬN THỬ VIỆC — BẢN THAM KHẢO
Bên sử dụng lao động, địa chỉ, người đại diện: [điền].
Người lao động, ngày sinh, giới tính, nơi cư trú, giấy tờ định danh: [điền].
Công việc, địa điểm: [điền]. Thời gian: [từ – đến; đối chiếu giới hạn theo công việc].
Lương thử việc, hình thức, kỳ trả: [điền; đối chiếu mức tối thiểu theo luật].
Thời giờ làm việc, nghỉ ngơi và bảo hộ: [điền].
Tiêu chí đánh giá, thông báo kết quả, quyền và nghĩa vụ khi kết thúc: [điền theo luật].
Ngày ký, chữ ký và họ tên hai bên: [điền].`,
  },
  {
    title: "Mẫu phụ lục thay đổi thông tin",
    kind: "addendum",
    summary: "Liên kết hợp đồng gốc, nội dung trước/sau và ngày hiệu lực.",
    source,
    url: law,
    body: `PHỤ LỤC HỢP ĐỒNG — BẢN THAM KHẢO
Hai bên: [thông tin người sử dụng lao động, đại diện, người lao động].
Kèm hợp đồng số [số], ký ngày [ngày].
Điều khoản sửa/chi tiết: [số điều]. Nội dung trước: [điền]. Nội dung sau: [điền].
Ngày hiệu lực: [ngày]. Nội dung còn lại thực hiện theo hợp đồng gốc.
Không dùng phụ lục sửa thời hạn hợp đồng.
Ngày ký và chữ ký, họ tên hai bên: [điền].`,
  },
  {
    title: "Khung nội quy lao động công ty",
    kind: "addendum",
    summary:
      "Đề cương để cơ sở hoàn thiện, tham vấn và phê duyệt trước khi ban hành.",
    source,
    url: law,
    body: `ĐỀ CƯƠNG THAM KHẢO — CHƯA BAN HÀNH
Công ty/cơ sở, người phê duyệt, ngày hiệu lực: [chờ xác nhận].
1. Thời giờ làm việc, nghỉ ngơi: [điền].
2. Trật tự tại nơi làm việc: [điền].
3. An toàn, vệ sinh lao động: [điền].
4. Phòng chống quấy rối tình dục; tiếp nhận và giải quyết phản ánh: [điền].
5. Bảo vệ tài sản và thông tin kinh doanh: [điền].
6. Các trường hợp điều chuyển tạm thời: [điền].
7. Hành vi vi phạm, hình thức, thẩm quyền và trình tự xử lý kỷ luật: [điền theo luật].
8. Trách nhiệm vật chất: [điền theo luật].
Rà soát thủ tục tham vấn, đăng ký và thông báo theo quy mô doanh nghiệp. Không phạt tiền hoặc cắt lương thay xử lý kỷ luật. Khung này không xác nhận nhân viên đã được phổ biến nội quy.`,
  },
  {
    title: "Khung chính sách tác phong và phục vụ F&B",
    kind: "addendum",
    summary:
      "Tham khảo mô tả vận hành công khai của Highlands; công ty tự duyệt chi tiết.",
    source: "Highlands Coffee – mô tả công việc quản lý cửa hàng",
    url: "https://careers.highlandscoffee.com.vn/vi/jobs/quan-ly-cua-hang/",
    body: `ĐỀ XUẤT CHÍNH SÁCH CƠ SỞ — CHƯA PHÊ DUYỆT
Cơ sở, người phê duyệt, ngày hiệu lực: [điền].
1. Tác phong, đồng phục: [tiêu chuẩn theo vị trí].
2. Phục vụ: lắng nghe phản hồi; quy trình tiếp nhận và chuyển phản ánh cho [người phụ trách].
3. Phối hợp trong ca: [phân công, bàn giao, báo cáo, hỗ trợ đồng nghiệp].
4. Đào tạo: [nội dung, lịch, người hướng dẫn].
5. Đánh giá: [tiêu chí minh bạch, kênh phản hồi].
Đề cương tự biên soạn từ thông tin công khai; không phải nội quy chính thức của Highlands hoặc chính sách đã ban hành của KHub. Không tự áp mức phạt hoặc khấu trừ lương.`,
  },
];
