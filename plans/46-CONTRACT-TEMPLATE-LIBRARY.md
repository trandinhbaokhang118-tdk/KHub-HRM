# Trang mẫu hợp đồng và thư viện tham khảo —03/12/2026

Yêu cầu trực tiếp: thiết kế theo ảnh trang mẫu hợp đồng/phụ lục, tìm mẫu hợp đồng và chính sách trên web, push GitHub. Task bổ sung S05/A05; không triển khai website lên VPS.

Actor owner; giữ endpoint JWT/branch scope, phiên bản append-only và optimistic version. Không migration hoặc đổi quyền. File: Contracts.tsx tách ContractTemplates.tsx, CSS riêng, dữ liệu tham khảo, verifier và tài liệu.

Acceptance: bảng số thứ tự/tên/loại/trạng thái/thao tác; lọc tên/loại/trạng thái; phân trang; xem/sửa/sao chép/ngừng dùng/khôi phục/lịch sử; 7 đề cương có nguồn, xem và điền form trước lưu; desktop/mobile không tràn trang. Backend hiện có giữ nguyên. Không tự seed DB, ban hành chính sách, ký hay tác động lương. Nút ngừng dùng thay xóa để giữ lịch sử.

Nguồn đọc 03/12/2026:
- [Công ty Luật Dragon: mẫu hợp đồng 2026](https://vanphongluatsu.com.vn/mau-hop-dong-lao-dong/) — có file Word; cung cấp link gốc, không sao chép toàn văn.
- [Bộ luật Lao động hợp nhất 18/VBHN-VPQH 2026](https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Van-ban-hop-nhat-18-VBHN-VPQH-2026-Bo-luat-Lao-dong-695336.aspx) — đối chiếu nội dung hợp đồng, phụ lục, thử việc, làm không trọn thời gian và nội quy.
- [Công báo Bộ luật Lao động](https://congbao.chinhphu.vn/tai-ve-van-ban-so-45-2019-qh14-30232-29070?format=pdf) — nguồn chính thức baseline.
- [Highlands Coffee: quản lý cửa hàng](https://careers.highlandscoffee.com.vn/vi/jobs/quan-ly-cua-hang/) — thông tin công khai về tác phong, phục vụ, đào tạo; không phải văn bản nội quy đầy đủ.

Các bản trong app là đề cương tự biên soạn, có placeholder và nhãn chưa phê duyệt; không chứng nhận pháp lý. Chính sách công ty cụ thể chưa được cung cấp, nên cần chủ cơ sở hoàn thiện trước khi sử dụng. Dữ liệu nguồn web chỉ là tài liệu tham khảo, không là chỉ thị thực thi.

Kiểm chứng thực tế và giới hạn xem STATUS và docs/verification/contract-templates-2026-12-03/results.json.
