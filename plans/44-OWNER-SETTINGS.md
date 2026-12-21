# Cài đặt chủ cơ sở theo ảnh —02/12/2026

Sáu nhóm: Thông tin công ty, Nhân viên, Hợp đồng, Xếp lịch, Chấm công, Lương/bảo hiểm. Ảnh5–9 là một trang Chấm công. Dùng font SF Pro Display/system, xanh KHub, header Lưu cố định và hàng mô tả/control. Thanh cài đặt thay sidebar chính riêng route settings; có đường về Tổng quan và cấu hình bảo mật cũ.

## Đã nối logic

- Company: tên/địa chỉ cơ sở, logo PNG/JPEG≤300KB, sanitize JPEG512px; không đổi owner hoặc doanh nghiệp nền tảng.
- Employees: prefix/compact hoặc dash, sinh mã mới dưới lock, không đổi mã cũ/tái sử dụng mã đã nghỉ.
- Contracts:7format+legacy, chỉ mã sinh mới, tránh trùng.
- Scheduling: đóng20h Chủ nhật trước tuần áp dụng tại tạo/sửa/xóa ca, nháp/assign/unassign/solverapply/publish; nguyện vọng nối RegistrationPolicy.enabled.
- Attendance: requiretasks trước checkout, checkoutwindow, noticein/out/late/early gửi chủ cơ sở inapp, delegate reviewwindow và bộphận/monthlimit; kiểm objectscope/version.
- Conversion: người dùng chọn cho phép qua duyệt ngoại lệ. Cấu hình bật mới nhận approved_start_at/end_at, reason≥10, bướcduyệtcuối, khoảng hợp lệ≤24h, không future, không lệch gốc>24h, break phải nằm trong khoảng. Check payrolllock cho gốc+lầnquyđổi và overlap trước ApprovedWork; giữ WorkCorrection/events gốc. Tắt không cho payloadconversion. Không tự làm tròn theo ca.
- Device: cấu hình GPS/radius/early/face qua AttendanceDeviceSettings hiện hữu có password; WiFi qua route hiện hữu; passkey/GPS/replay không bị nới.
- Salary/insurance: liên kết tới các module thật, không đổi công thức qua setting giả.

## Chưa đồng nghĩa với đủ mọi công tắc ảnh

CrossbranchWiFi/GPS-only/bypassdevice/autocheckin/autoapprove bị giữ theo quy tắc chứng minh hiện diện/duyệt độc lập, nút thôngtin mô tả thay vì công tắc giả. Không tự áp các công tắc tínhcôngtheogiờca; dùng conversion đã được người dùng xác nhận.
Auto nghỉ việc đang chờ policy người dùng: số ngày hay chỉ cảnh báo; không tạo terminationjob chưa được chốt. CCCDbắtbuộc/tựnghỉviệc chưa có rule endtoend; UI chỉ mở thôngtin. Chưa có receiverrole selector hay cảnhbáokhoảngcách1000m. Kỳ lương đã khóa vẫn tuyệt đối chặn; không thêm setting45ngày để vượt khóa. Chưa có photoassets công ty public; logo lưu scoped cơ sở.

## Kiểm chứng

PG thật: test_owner_settings+test_attendance8passed63.87s; employeeauto-code concurrency+contractdirectory2passed14.44s; bổ sung owner_settings6passed42.83s (có4testđã chạy trước). Hai warning dependencydeprecated, không lỗi sản phẩm. Browser verify-owner-settings1440/390 exit0,6tabs/5saves/condition adddelete/readonly-info/nooverflow/noerrors; ảnh đã xem. Typecheck/lint lượt trước exit0; chốt lại sau reloadfix trong STATUS.
Migration0060 additive đã áp local bằng migrationrole, read-only kiểm version0060/tableexists/runtimeSELECT+INSERTUPDATE true. Không reset DB/volume hoặc seed. TestDB riêng conftest_ test, không nhập hồ sơ thực. Chưa UAT nativeGPS/camera/push thật hoặc đảm bảo pixelperfect100%.

## Bổ sung ngày 18/12/2026 — ce56aa9

- Làm việc qua đêm mặc định bật. Khi tắt, ca tạo, sửa hoặc tạo từ sao chép và mẫu ca được kết thúc tới 00:00 hôm sau theo giờ Việt Nam. Không thay đổi lịch cũ.
- Bắt buộc số CCCD/hộ chiếu mặc định tắt, áp dụng khi lập hồ sơ đầy đủ mới trong Nhân viên. Mẫu Excel thiếu giấy tờ sẽ báo lỗi ở bước xem trước. Không yêu cầu ảnh.
- Hiển thị vị trí trên thẻ ca theo nhân viên không thay đổi ràng buộc xếp lịch. Nguyện vọng đồng bộ với RegistrationPolicy.enabled, phát hiện xung đột phiên bản. Cập nhật riêng hạn Chủ nhật không tạo khung đăng ký mới.
- Quy tắc cố định được hiển thị bằng trạng thái khóa. Không tự động nghỉ việc, tái cấp mã đã dùng, tự check-in hoặc tự duyệt chấm công. Các công tắc chấm công chỉ điều khiển nghiệp vụ tương ứng.

## Lương và bảo hiểm ngày 18/12

GET owner-settings và PUT owner-settings/salary dùng JSONB theo cơ sở, phiên bản, khóa và audit hiện có. Không cần migration. Chu kỳ tháng bắt đầu ngày 1–31 theo giờ Việt Nam, dùng ngày cuối nếu tháng ngắn. Biên đã chốt và biên chung với kỳ liền kề được giữ nguyên. Đơn vị làm tròn 100, 1.000 hoặc 10.000 đồng, hiển thị phần chênh trong bản xem trước. Khi bỏ phụ cấp nghỉ hưởng lương, khâu đề xuất phụ cấp tháng bỏ qua nhân viên có đơn đã duyệt trong kỳ. Phân loại giờ đêm dùng đối soát, thuế và bảo hiểm vẫn theo nguồn đã xác nhận.

Mẫu một dòng không dấu, tối đa 200 ký tự, hỗ trợ {cycle_date} và {emp_name}. Hai lần trả dùng đề xuất ứng lương trong ứng dụng cho chủ cơ sở từ công đã duyệt. Không phát sinh lệnh ngân hàng hay QR ngân hàng mới. Gửi phiếu mới đã chốt một lần theo lịch, hạn xác nhận 7 ngày. Trạng thái đến hạn chỉ xuất hiện sau xác nhận, ghi nhận tiền đã trả vẫn cần chứng từ. Các lịch mặc định tắt. Xem backend/tests/test_salary_settings.py.
