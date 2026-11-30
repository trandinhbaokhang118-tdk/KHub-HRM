# Hợp đồng lao động: danh sách và Excel

Yêu cầu 29/11/2026: UI theo sáu ảnh, giữ mẫu Excel nguồn để tải xuống, nhập có preview giống nhân viên. Áp dụng skill karpathy-thesis-planning. Đây là phạm vi thực thi, chưa là chứng nhận hoàn thành.

Owner xem nhân viên đang hoạt động kể cả chưa có hợp đồng; bốn thẻ hiệu lực/sắp hết hạn trong30ngày/hết hạn/chưa có, bộ lọc server trước phân trang. Mỗi nhân viên có thể có nhiều hợp đồng và phụ lục. Không đổi quyền đọc hợp đồng riêng của employee.

Form cá nhân: mã tùy chọn tự sinh, loại thử việc/xác định≤36tháng/không xác định/khác, mẫu hiện hữu cùngkind, thời hạn tháng/ngày bắt đầu/ngày kết thúc/ngày ký; xem trước, lưu nháp hoặc lưu và mở bản in. Ngày kết thúc trên UI bao gồm ngày đó, DB lưu [start,end) UTC theo Asia/Ho_Chi_Minh. Giữ revision bất biến, publish nội bộ riêng và xuất/tệp/ký số hiện hữu. Không tự soạn điều khoản từ tên mẫu.

Import dùng9header nguồn: Mã nhân viên, Nhân viên, Email, Mẫu hợp đồng, Mã hợp đồng, Thời hạn hợp đồng, Ngày bắt đầu hợp đồng, Ngày ký trên hợp đồng, Trạng thái ký. Resolve mã nhân viên đúngbranch, tên/email có điền phải khớp, mẫu active đúngbranch. Trạng thái ký là khai báo unsigned/signed, không phải chứng cứ ký số. Phụ lục cần duy nhất một hợp đồng chính đã phát hành còn dùng, kỳ nằm trong hợp đồng cha; nếu nhiều cha báo lỗi để tạo thủ công.

Hai bước chọn file/kiểm tra lỗi từng dòng, xác nhận atomic có digest file/scope/snapshot/reparse/branchlock; không nhập partial hay tự upload file nguồn vào bảng hợp đồng. Thao tác menu nhập/xuất, mẫu tải qua endpoint owner, file nguồn chứa dữ liệu cá nhân lưu perbranch private DB, không Git/publicassets. Cảnh báo đóng khi chưa lưu cho import/form.

Files: models+migration0038 cho code unique branch/revision metadata/private template; contracts.py giữcore, contract_records.py adapter directory/form/import; employee_xlsx.py tham số header để dùng reader có giới hạn; frontend Contracts.tsx chỉ route owner sang trang mới, giữemployee vàtemplate/history flow. Types/docs/tests đi cùng.

Acceptance: PG scope/employee403/dates/36months/codes/atomic/digestreplay/appendixcontainment/sourceprivate; browser desktop/mobile list/form/preview/import/export/dirtydialog/nooverflow; typecheck/lint/Ruff. Không tự gửi email hoặc deploy.

Kết quả30/11: migration0038local, private source template exactbytes, PG12regression+3targetedfinal/Frontendtypechecklint/Ruff/browser1440/360pass. Xem STATUS và docs/operations/CONTRACT-EXCEL.md. Không tự nhập file nguồn; không có điều khoản trong sheet chỉtênmẫu. In được kiểm bằng browsermock, chưa xác nhận máyin thật.
