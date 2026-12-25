# Lập lịch tối ưu và AI gợi ý

## Đối chiếu giờ khi tối ưu lịch

OR-Tools giảm số vị trí thiếu trước, rồi giảm tổng phút dưới mục tiêu tuần. Các phương án ngang nhau được cân bằng theo tỷ lệ giờ so với mục tiêu, sau đó xét nguyện vọng ca. Giờ đăng ký gộp các khoảng rảnh giao nhau trong tuần. Bảng kết quả tách giờ đăng ký, giờ bản nháp và giờ đề xuất. Các vị trí có chức vụ bắt buộc dùng ID danh mục cùng cơ sở, kết hợp với mức kỹ năng. Chế độ mặc định cho xem phương án dù còn thiếu người, có tùy chọn chỉ lấy lịch đủ người.


## Phân biệt ba thành phần

1. Validation service kiểm tra tính hợp lệ và là nguồn quy tắc dùng chung cho gán thủ công, solver output, swap và publish.
2. OR-Tools CP-SAT tìm lịch trong không gian ràng buộc. Căn cứ kỹ thuật: [Employee Scheduling của Google](https://developers.google.com/optimization/scheduling/employee_scheduling).
3. AI API diễn giải/gợi ý trong danh sách đã lọc. AI không thay solver, không được tự sửa dữ liệu hoặc hạ ràng buộc.

## Biến và dữ liệu đầu vào

Với nhân viên e, ca s, nhóm vị trí r của ca s: `x[e,s,r] ∈ {0,1}`. `a[e,s] = sum_r x[e,s,r]`, và `a[e,s] ≤ 1`. Chỉ tạo biến cho ứng viên đủ kỹ năng, đang làm việc và rảnh toàn ca. Mỗi ca có start/end UTC, requirement headcount và kỹ năng. Snapshot còn gồm lịch chốt ở tuần liền kề, policy, số giờ nền và preference.

MVP giờ tối đa/nghỉ tối thiểu là chính sách nghiệp vụ cấu hình bằng phút, cần cơ sở/GVHD xác nhận; không trình bày các giá trị mô phỏng là quy định pháp luật. Dữ liệu thiếu rảnh được coi là chưa đủ điều kiện phân công, hiển thị để quản lý cập nhật.

## Ràng buộc cứng

| Mã | Điều kiện | Cách mô hình / kiểm tra |
|---|---|---|
| H01 | Không trùng ca | `a[e,s]+a[e,t]≤1` cho cặp interval giao nhau |
| H02 | Đủ khoảng rảnh | Chỉ tạo biến khi union availability phủ toàn ca |
| H03 | Kỹ năng đạt mức | Eligibility theo mọi skill của requirement |
| H04 | Đủ người từng nhóm | `sum_e x[e,s,r]=required[s,r]` trong chế độ strict |
| H05 | Giới hạn giờ tuần/ngày | Tổng phút giao với cửa sổ + giờ nền ≤ limit |
| H06 | Nghỉ giữa ca | Cặp ca không đủ rest bị coi là không tương thích; có xét tuần trước/sau |
| H07 | Lịch đã khóa | Giữ assignment locked; từ chối lock vốn vi phạm rule |
| H08 | Đúng scope và tình trạng | Người/ca cùng scope, người active, loại nghỉ phép đã biết |

MVP chưa tối ưu ngày nghỉ liên tục hoặc ưu tiên hợp đồng phức tạp nếu chưa khảo sát. Cặp trùng được xác định bằng timestamp, không chỉ “cùng ngày”. Precheck trả lỗi input trước solve nếu dữ liệu self-contradictory.

## Mục tiêu mềm và tính công bằng

Thiết kế ưu tiên theo tầng để thiếu người không bị đổi lấy điểm sở thích:

- Chế độ chẩn đoán cho phép slack `u[s,r]≥0`, `sum_e x + u = required`; tối thiểu tổng vị trí thiếu trước. Không cho vượt kỹ năng, nghỉ, overlap để lấp slack.
- Cố định mức thiếu nhỏ nhất đã tìm được, sau đó tối thiểu lệch tải và maximize preference; cuối cùng giảm số assignment bị thay so với bản nháp trước.
- Mục tiêu công bằng dùng mức sử dụng `assigned_minutes / target_minutes` hoặc sai lệch so với target từng người. Người part-time có target khác full-time; người không đủ rảnh không bị ép có giờ như người khác.
- Solver làm việc với số nguyên: scale tỷ lệ/weight có giới hạn, kiểm tra overflow. Target không vượt availability/hạn mức; tránh chia cho 0.

Từ 25/12/2026, tùy chọn đủ người chỉ áp dụng khi tìm phương án. Bản nháp có ít nhất một lượt phân công và mọi phân công đều hợp lệ được công bố bất kỳ lúc nào, kể cả sau hạn khóa xếp lịch Chủ nhật. Nhu cầu còn thiếu hiển thị dưới dạng cảnh báo. Hạn khóa vẫn áp dụng khi tạo hoặc sửa nháp. Nếu tối ưu nhiều tầng, tổng timeout dùng chung; khi tầng trước chưa chứng minh optimal, ghi rõ ưu tiên đạt được là best-found, không tuyên bố lexicographic optimal.

## Trạng thái solver và giải thích

| Trạng thái | UI và xử lý |
|---|---|
| OPTIMAL | Nghiệm và objective/bound; tối ưu theo mô hình/config đã chọn |
| FEASIBLE | Có lịch hợp lệ, chưa chứng minh tối ưu; cho preview |
| INFEASIBLE | Không có nghiệm theo ràng buộc đã khai; mở báo cáo chẩn đoán |
| UNKNOWN | Hết giới hạn/chưa tìm nghiệm, không kết luận dữ liệu vô nghiệm |
| MODEL_INVALID | Lỗi mô hình/config; không đưa kết quả cho quản lý áp dụng |

Chẩn đoán bắt đầu bằng số ứng viên của từng requirement, locked conflicts, tải/giờ rảnh, sau đó solve diagnostic. Không gọi báo cáo này là “tập nguyên nhân vô nghiệm tối thiểu” nếu chưa có cơ chế chứng minh. Sau solve chạy independent validator trên output; fail thì giữ job lỗi và không apply.

## AI API gợi ý ứng viên cho một ca

Luồng: backend lấy ca → lọc hard constraints theo draft hiện tại → chấm điểm quy tắc → gửi danh sách ứng viên đứng đầu cho provider với ID tạm, mã nhân viên và tên theo yêu cầu người dùng ngày 04/12 → yêu cầu JSON → kiểm tra response → gắn tên từ dữ liệu KHub ở backend → UI xem → quản lý gán thủ công.

Rule score có cấu hình version: match preference, tải so với target, số lần nhận ca khó và độ ổn định lịch. Không dùng giới tính, tuổi, số điện thoại hay thông tin nhạy cảm làm feature. Rule score là baseline; LLM có thể gợi ý thứ tự trong shortlist nhưng không được thêm người bị loại. Nếu LLM thêm ID lạ, lý do không có dữ liệu hoặc schema lỗi thì fallback toàn bộ phần không hợp lệ.

Contract đề xuất: `{mode: online|fallback, candidates: [{candidate_id, rule_score, reason_codes, explanation}], input_hash, provider_config_version}`. Đầu ra LLM dùng candidate_id và reason_codes allowlist; backend kiểm tra các reason code đúng fact. Explanation không được nêu điều kiện không có trong input; trường hợp không chắc dùng template từ fact.

Timeout tổng API mặc định 8 giây, tối đa một retry với lỗi transient, giới hạn concurrent và quota/ngày cấu hình. Không chốt provider/model giá cụ thể trước khi kiểm tra tài liệu chính thức ở T07. Cache theo snapshot hash/config, vô hiệu khi rảnh/kỹ năng/lịch đổi. UI luôn hiển thị AI là đề xuất, có “Xem điều kiện” và “Phân công”; không có tự động công bố.

## Thực nghiệm

So sánh thủ công theo heuristic mô phỏng, greedy deterministic và CP-SAT trên cùng dataset/constraints. Đánh giá AI riêng bằng rule-only và rule+LLM, cùng shortlist. Không dùng cảm nhận “AI thông minh” làm kết luận. Chi tiết seed, dataset, metric và cổng nghiệm thu nằm ở [11-VALIDATION.md](11-VALIDATION.md).

## Sao chép lịch sang tuần khác

Bản sao dịch ngày và giờ ca theo độ lệch giữa hai tuần, kể cả ca qua đêm. Lọc theo bộ phận của nhân viên từ danh mục hiện có. Chỉ sao chép ca phát sinh khi người quản lý bật tùy chọn. Không chuyển đăng ký rảnh sang tuần đích. Kiểm tra lại rảnh, kỹ năng, giới hạn giờ, nghỉ giữa ca, trùng lịch và sức chứa; thất bại hoàn tác toàn bộ thao tác. Lịch công bố của cả hai tuần giữ nguyên.

## Yêu cầu ca từng ngày từ lịch cá nhân

Nhân viên nhấn ô ngày từ hôm nay, chọn vị trí của ca chưa bắt đầu hoặc đề xuất giờ riêng, có thể qua đêm. Yêu cầu này độc lập với đợt đăng ký hàng tuần. Nhân viên xác nhận rảnh cho đúng khung giờ yêu cầu. Chỉ chủ của chi nhánh được xử lý tại Duyệt lịch làm việc. Không tự công bố hay ghi công.

Duyệt tạo phân công khóa trên bản nháp, bổ sung đúng khoảng rảnh còn thiếu và giữ các khoảng đã đăng ký. Nếu chưa có tuần, tạo tuần đóng đăng ký. Nếu đã công bố, tạo bản điều chỉnh khi cần. Áp dụng lại điều kiện xếp lịch và kiểm tra sức chứa, kỹ năng, giờ nghỉ, tổng giờ, nghỉ phép và trùng ca. Lỗi hoàn tác toàn bộ quyết định. Từ chối không đổi lịch. Hết hạn khi ca bắt đầu.
