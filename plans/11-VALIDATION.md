# Kiểm thử và đánh giá thực nghiệm

Mục tiêu là chứng minh chức năng theo tờ nhiệm vụ và giới hạn của giải pháp. Các ngưỡng ở đây là mục tiêu đề xuất; không phải số liệu đã đo.

## Kiểm thử nghiệp vụ

| Nhóm | Case tối thiểu có ý nghĩa |
|---|---|
| Auth/RBAC | Password sai; session hết hạn/revoked; logout; đổi password; truy cập object của người khác và cơ sở khác |
| Nhân viên | Duplicate code; archive; disabled user không nhận ca mới; dữ liệu đầu vào lỗi |
| Interval | Ca qua đêm; liền biên; overlap một phút; nhiều khoảng rảnh nối tiếp; vượt tuần; rest ở tuần trước/sau |
| Skills/headcount | Người nhiều kỹ năng chỉ đếm một vị trí; thiếu level; mỗi người phải đủ mọi kỹ năng của requirement |
| Giờ | Phút qua ranh giới tuần/ngày; target part-time; limit chạm biên; lịch chốt làm tăng giờ nền |
| Version/publish | Hai cập nhật cùng version; draft thiếu người không publish; published cũ còn lịch sử; active report không đếm đôi |
| Swap | Sai actor; chấp thuận/duyệt lại; request stale; recipient hết rảnh; rollback khi đổi một phía vi phạm |
| Jobs | Worker crash/lease hết hạn; duplicate submit; timeout; UNKNOWN; input đổi khi solve; output validator reject |
| AI | ID lạ; JSON lỗi; timeout/429; lý do sai fact; fallback mode; cache invalidation |
| Reports | Dataset tính tay; ngày bắt đầu/kết thúc; phút/giờ; scope own/all; archive và version lịch |

Unit test tập trung domain. Integration test dùng PostgreSQL thật cho exclusion/transaction/locking; không thay bằng SQLite rồi kết luận concurrency đúng. E2E quan trọng: nhân viên đăng ký → quản lý gán → publish → nhân viên xem; đổi ca đủ ba actor; solver preview → apply → publish; AI fallback không ngăn quản lý gán.

## Dataset scheduling

Tạo generator deterministic với seed được lưu. Ba quy mô đề xuất: nhỏ 10 người/7 ngày/2 ca, vừa 30 người/7 ngày/3 ca, lớn 50 người/14 ngày/3 ca. Đây là workload test, không tuyên bố đã khảo sát quy mô thật.

Mỗi quy mô gồm: feasible dễ; gần giới hạn giờ; thiếu kỹ năng; thiếu tổng giờ rảnh; nhiều ca qua đêm; locked conflicts; part-time/full-time khác target. Dataset feasible tạo từ một lịch chứng cứ trước rồi suy ra rảnh/nhu cầu để không gọi nhầm random data là có nghiệm. Dataset infeasible có chứng cứ đơn giản như requirement không có ứng viên. Case không có chứng cứ ghi “chưa biết”, không suy luận UNKNOWN = vô nghiệm.

Chia ít nhất 10 instance dev và 20 instance test cố định, 5 lần lặp cho instance đo latency; tăng số nếu thời gian cho phép. Dùng dev tuning weight/timeout; khóa config trước holdout. Công bố sample size, seed, phiên bản tool, phần cứng, số worker solver và dataset checksum.

## Baseline và metric

Greedy baseline: ưu tiên ca có ít ứng viên trước, chọn người hợp lệ có tải chuẩn hóa thấp nhất, tie-break employee ID; validator dùng cùng hard-policy nhưng được viết độc lập với model solver. Nếu greedy thất bại không có nghĩa instance vô nghiệm.

| Metric | Định nghĩa |
|---|---|
| Hard violations | Số vi phạm independent validator, phải bằng 0 với lịch đưa ra sử dụng |
| Coverage | Số vị trí được lấp / tổng vị trí yêu cầu, tách theo skill group |
| Preference fulfillment | Số preference được đáp ứng / preference hợp lệ; mẫu số 0 trả N/A |
| Fairness | MAE/độ phân tán của tải chuẩn hóa so target; báo cả distribution |
| Stability | Số assignment thay đổi so bản gốc, khi kịch bản có bản gốc |
| Solve time | Wall-clock end-to-end và solver-only; p50/p95/max, không chỉ mean |
| Feasible rate | Tỷ lệ tìm được nghiệm trong giới hạn thời gian trên tập có chứng cứ feasible |
| Objective/bound | Objective + best bound + solver status; gap chỉ tính khi công thức hợp lệ |

So sánh greedy và CP-SAT với cùng input, locked assignments, timeout và chính sách. Báo chênh lệch tuyệt đối/tương đối có mẫu số rõ; không chọn riêng những case CP-SAT thắng. Nếu solver chỉ cải thiện coverage mà chậm hơn, phân tích trade-off thật. Trường hợp INFEASIBLE strict và diagnostic thiếu người cần báo riêng.

## Đánh giá AI API

Chuẩn bị ít nhất 30 tình huống ca khác nhau: ứng viên rõ ràng, nhiều ứng viên ngang nhau, không có người hợp lệ, dữ liệu thiếu, API lỗi. Chia dev/test, shortlist và input facts cố định. So sánh rule-only với rule+LLM; kiểm tra 100% candidate IDs thuộc tập hợp lệ sau backend validation.

Rubric thủ công: lý do đúng fact 0–2; giải thích dễ hiểu 0–2; hỗ trợ quyết định 0–2; có thông tin bịa/PII ngoài input hay không. Người chấm không biết mode nếu có thể; nếu chỉ sinh viên tự chấm, nêu bias và giới hạn. Đo thêm latency, token usage, chi phí theo provider billing thời điểm chạy và tỷ lệ fallback. Không suy ra chất lượng lập lịch từ văn phong LLM.

## UI và vận hành

Kiểm tra desktop 1440 px/mobile 360 px, keyboard, focus, form errors, empty/error/loading, long Vietnamese names, nhiều ca và kết nối lỗi. Đo p95 API sau warm-up với workload đã định nghĩa; healthcheck không thay end-to-end. Clean Compose startup, migration trên DB trống, upgrade trên DB seed, backup rồi restore sang DB khác phải được thử.

## Cổng release

- R01–R10 có bằng chứng UI/API tương ứng; R11–R14 có artifacts.
- Không còn lỗi làm mất dữ liệu, vượt quyền, trùng ca, ghi lịch từ AI hoặc swap không atomic.
- Solver output dùng được có hard violations = 0; UNKNOWN và INFEASIBLE hiển thị đúng.
- Toàn workflow hai vai trò chạy trên môi trường sạch; report giờ đúng dataset tính tay.
- Kết quả AI và tối ưu có raw data tái lập; hạn chế được viết trong báo cáo.

Coverage test không phải mục tiêu duy nhất. Không tăng số test/coverage bằng kiểm tra getter đơn giản; ưu tiên các bất biến và rủi ro nghiệp vụ nêu trên.
