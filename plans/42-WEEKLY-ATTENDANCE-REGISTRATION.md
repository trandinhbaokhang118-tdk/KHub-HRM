# Bảng chấm công tuần và duyệt đăng ký

Yêu cầu30/11: mỗi tuần/người dùng riêng, bảng chi tiết/tổng quan, ô+ mở công bổ sung đúngngày/người, bộlọc/legend/export; cấu hình đăng ký và duyệt lịch theoảnh. Dùng skill karpathy-thesis-planning, acceptance PostgreSQLscope/dateovernight/pendingnotpayable/selfapprovalguard và browser1440/360/typechecklint.

Owner bảngtuần query employees active và corrections giao khoảngtuần, approvedseconds chiaHCM. Cá nhân chỉ chínhmình; delegate giữtrangcũ đểkhôngmởscope ngoàicapability. Owner bổsung cho nhânviên tạo pending, khôngautoapprove; ảnhprivate metadata vào correction, checkbox quênin/out chỉcờxemxét khôngtựtrừtiền. Khôngtínhlươngtừgiờphâncông. Future/overlap/closedpayrollreject. Các nút phạt đổi nhãn đánh dấu cần xem xét vì chưa có chính sách tiềnphạt; không tự suy mức.

Đăngký: cấuhìnhtheocơsở tuầnrecurring giới hạnadvancewindow/showcount/shownames/enabled và thời gianmởđóngHCM. Duyệt đăng ký nhiều đợt mỗi tuần, mỗi đợt ghi biên nhận riêng, khôngtựgán vị trí khi thiếu kỹnăng/headcount; luồngpublishlịchhiệnhữu vẫnvalidate. Tựđộngduyệt nếu bật chỉduyệtđăngký, khôngtựpublishlịch. Cần giữactor/objectpermissionsbackend; khôngeffectuicheckboxgiả. EvidenceSTATUS.

Triển khai30/11: personaluser cũng dùng calendarweekly và chỉown phía API; delegate bảngtuần chỉown, lịch sử/quyềnduyệt vẫnluồngcũ. PG6pass database riêng khub_weekly_20261130_test, Ruffpass, browserfixture1440/360pass trước lượt cuối bịresource. Xem STATUS và docs/operations/WEEKLY-OPERATIONS.md cho giới hạnchỉtuần/receiptkhôngautopublish/khôngautofine. Không dùng nhậnxét draftbanđầu để suy quyềndelegatereadteam.

## Bổ sung ngày 20/12/2026

Chủ cơ sở có thể mở lại nhiều đợt trong cùng tuần sau lần duyệt đầu. Mỗi tuần chỉ có một đợt mở tại một thời điểm. Chỉ nhận thay đổi của ca chưa bắt đầu, trong hạn bổ sung. Giữ lại biên nhận cũ và so sánh với lần chốt gần nhất, kể cả khi hủy hết. Từ chối duyệt đồng thời hoặc xác nhận dữ liệu đã thay đổi. Kiểm tra trùng ca, nghỉ giữa ca và giới hạn giờ để cảnh báo khi duyệt nguyện vọng. Lịch phân công đã công bố giữ nguyên.
