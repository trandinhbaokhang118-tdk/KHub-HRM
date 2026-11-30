# ADR-017: Sổ điều chỉnh lương và căn cứ khấu trừ

18/11/2026, theo yêu cầu sidebar plan32 và scope plan14/21. Giữ ba role; quyền quản lý cơ sở không cấp quyền tài chính đồng nghiệp. Owner lập/duyệt khoản tiền, employee chỉ hồ sơ của mình; admin không đọc.

Khoản cộng, thưởng theo đánh giá, số liệu bảo hiểm/thuế đối chiếu và đề nghị thu hồi bồi thường dùng ledger riêng với reference/idempotency, trạng thái/version, sự kiện bất biến. Đầu vào đã lưu không sửa âm thầm; sai trước khi chốt thì void và lập lại. Snapshot tháng chứa nguồn đã duyệt; thay nguồn bắt buộc tính lại nháp. Kỳ đã chốt không ghi đè. Chưa có policy thì không tự áp khoản hoặc tỷ lệ.

Không triển khai tiền phạt thay kỷ luật. Phiếu trừ chỉ xử lý nghĩa vụ bồi thường được xác nhận, kiểm tra giới hạn và chống thu hai lần; không suy ra việc tạo sự cố cho phép trừ lương. Số còn phải trả được trình bày ở mục “Lương đang giữ”, không tạo cơ chế tự giữ lương bảo đảm.

Nguồn đối chiếu: [Bộ luật Lao động hợp nhất trên Công báo 28/02/2026](https://congbao.cdnchinhphu.vn/180507251028987904/2026/3/5/468971-1772684381_v1_1772690833_signed.pdf), Điều102/127/129. Bản ghi này là quyết định triển khai, không chứng nhận hồ sơ thực tế đáp ứng pháp luật; dữ liệu căn cứ và khoản bảo hiểm/thuế do chủ cơ sở đối chiếu, không tự sinh từ trí nhớ.

KPI dùng chỉ tiêu số, trọng số tổng100 và số học Decimal; không AI đánh giá phẩm chất. Thưởng hiệu suất là quyết định tiền riêng có tham chiếu KPI đã duyệt. Chi phí phần doanh nghiệp không trừ vào tiền nhân viên.

Company aggregate chỉ các cơ sở đang hoạt động, thuộc sở hữu hiện tại trong doanh nghiệp đang chọn. Không gộp doanh nghiệp khác bằng ID do frontend cung cấp. Báo cáo tách nháp/chốt/đã trả/còn phải trả; nguồn chấm công luôn ApprovedWork.

Cấu hình S12 dùng append-only PayrollPolicy và PayrollPolicyExecution, không sửa policy đã lưu. Ngày hiệu lực không lùi trước hôm nay/phiên bản mới nhất. Preview có fingerprint nguồn, confirm recheck dưới branch lock, cùng policy/month chỉ một execution. Allowance tạo phiếu cộng nháp cần duyệt riêng; raises tạo WageRate đã được owner xác nhận và không ảnh hưởng kỳ đã chốt. Không có worker tự thay tiền. Union/standard/factor giữ vai trò tham chiếu rõ trên UI; fines/hold chỉ incident/outstanding. Budget/staffing dùng đối chiếu báo cáo, không sửa lịch hoặc nghĩa vụ tiền.
