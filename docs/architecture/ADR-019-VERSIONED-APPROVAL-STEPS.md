# ADR019 — Duyệt nhiều bước có snapshot và độc lập

Chấp nhận19/11/2026 theo yêu cầu hoàn thiện các phần thiếu. Owner cấu hình1–5bước cho nghỉ phép, điều chỉnh công, hồ sơ, công việc và đổi ca. Mỗi bước có tên và1–10người duyệt thay thế; một người không có mặt ở nhiều bước. Người duyệt phải còn quyền đúng hành động và bộ phận khi xử lý; người liên quan không tự duyệt. Tài chính/hợp đồng giữ owner-only, không cấp dữ liệu đó cho delegate bằng cấu hình workflow.

Definition append-only/versioned; yêu cầu mới chụp steps khi gửi (task khi submit, swap khi người nhận đồng ý). Yêu cầu cũ không cócase tiếp tục quy tắc một bước cũ, không bị đổi âm thầm. Intermediateapprove chỉ tăng version/progress, chưa ghi công duyệt, đổi tên, công bố lịch hoặc hoàn thành việc. Bước cuối chạy lại validation nghiệp vụ hiện có trong cùng transaction. Hai người cùng duyệt một version chỉ một thành công.

Case lưu lịch sử bất biến, bước hiện tại và danh sách người được xử lý; inbox count/page lọc theo bước trước khi phân trang. Khi người duyệt mất quyền, không tự bỏ bước hoặc choowner lách bước. Owner có thao tác định tuyến lại các bước chưa duyệt, version+reason+audit; không đổi bước đã hoàn tất, không gán người liên quan hoặc người đã duyệt. Hủy/return/reject đóng case tương ứng. Submit lại task tạo cycle mới và snapshot mới.

Việc chọn người duyệt là chính sách nghiệp vụ do owner thực hiện qua UI, không cần chỉnhSQL hoặc nhờAgent tạo dữ liệu vận hành. Mặc định không tạo cấu hình giả cho dữ liệu hiện hữu.
