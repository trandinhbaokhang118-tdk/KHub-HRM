# Đối chiếu trực tiếp iPOS HRM theo từng trang

23/11/2026. Yêu cầu trực tiếp: dùng browser xem https://hrm.ipos.vn/dashboard và làm từng trang tương ứng trong KHub. Dùng thương hiệu KHub và nghiệp vụ/RBAC hiện hữu, không sao chép tài khoản hoặc dữ liệu cá nhân từ dịch vụ mẫu.

## Cách nghiệm thu
Mỗi trang: đọc UI thực bằng browser → ghi bộ lọc/cột/modal/menu → đối chiếu API KHub → triển khai thao tác thật → kiểm tra quyền/empty/error và desktop/mobile → ghi STATUS rồi mới chuyển trang. Không thử mutation tài chính hoặc gửi thông báo trên iPOS để khảo sát. Không coi snapshot iPOS là policy lương của KHub.

## Thứ tự
1. Bảng lương chi nhánh (đang thực hiện theo yêu cầu ngay trước): filter/tháng/tên/trạng thái, bảng ngang/sticky, tính lại draft/chốt/chứng từ, hiển thị cột/xuất dữ liệu có nhãn phạm vi.
2. Bảng lương công ty; cần đối chiếu ownership đa cơ sở và dữ liệu tổng hợp hiện có.
3. Lương đang giữ/còn phải trả; giữ hai khái niệm riêng, không đổi tên khoản nợ thành tiền giữ.
4. Phiếu cộng, trừ, KPI, thưởng hiệu suất, bảo hiểm.
5. Tổng quan, inbox, nhân viên, tuyển dụng, hợp đồng.
6. Lịch/đăng ký/duyệt/solver, chấm công, công việc, truyền thông.
7. Báo cáo, cấu hình lương, danh mục, cài đặt theo thứ tự S11–S14 plan32.

Chưa có quyết định đổi scope thành clone toàn hệ sinh thái hoặc tự bổ sung luật tiền. Hạn mức nghỉ/phiếu đăng ký tuần là task còn thiếu độc lập, không bị quên trong đợt UI.

## Quan sát browser đã có
Phiên Edge đang đăng nhập: dashboard và salary-table/by-store/by-company. Chi nhánh: chọn cơ sở/kỳ/tên; filter mở rộng trạng thái/bộ phận; Lọc/reset; Tính lại; Thao tác gồm gửi phiếu, thanh toán, hủy gửi, hủy thanh toán, xuất Excel, cài đặt hiển thị; phân trang20/50/100. Bảng có nhiều cột giờ/công/tiền và trạng thái. Công ty thêm tất cả chi nhánh. Hai trang chưa có dòng dữ liệu trong phiên xem, không suy rule tính toán từ empty.

KHub kiểm tra browser tại /payroll với phiên employee: bảng empty tải được, không có nút owner tính/chốt/trả. Chưa nghiệm thu owner/browsermobile/backend filter mới. Cột thiếu nguồn dùng —. Metadata bộ phận/level hiện hành, tiền lấy snapshot. CSV chỉ trang hiện tại, chưa XLSX/toàn bộ. Cài đặt hiển thị phiên hiện tại, không lưu cấu hình server.

## Bổ sung payroll30/11 theo ảnh người dùng

Triển khai T22/T23: gate tínhlương theo quyền dịch vụ server/hạn, popup đúng chi nhánh;6thao tác gửi/thanh toán/hủy gửi/hủy chứng từ/XLSX/hiển thị. Gửi chỉ phiếu chốt, toàn tháng chi nhánh; nhânviên xácnhận own trong Thôngbáo, hạnHCM→UTC, nhắcmộtlần qua worker; giữaudit/hủy cólýdo, reversal ledgerbấtbiến và đối soátcôngty/báocáo. Nguồn lương vẫn côngthực đãduyệt, khôngđổi snapshot kỳchốt. Billingchưaprovider khôngtựkíchhoạt paid; bảnggiátiếptục dựtoán. Ôselect14px/nowrap/ellipsis theo phản hồi tiếp. Acceptance backendgate/IDOR/deadline/race/reversal/PG thật và browser1440/360; kếtquả theo STATUS/evidence, khôngcoilà nghiệmthu toàn HRM. Hướngdẫn: docs/operations/PAYROLL-DELIVERY.md.
