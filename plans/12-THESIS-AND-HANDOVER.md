# Báo cáo và bàn giao khóa luận

## Hồ sơ thiết kế bắt buộc

- Use case hai actor với include/extend chỉ khi quan hệ đúng; mô tả precondition, main flow, alternative và postcondition.
- Sequence: login, đăng ký ca, gán/publish, đổi ca, solver job/apply, AI recommendation; RAG nếu thật sự triển khai.
- Class diagram domain/model phục vụ quy tắc và quan hệ, không chỉ copy toàn bộ API DTO. ERD có PK/FK/unique và các bảng lịch phiên bản.
- Sơ đồ kiến trúc/deployment; mapping Rxx → API/UI → test → hình/section báo cáo.

Mermaid dùng cho sequence/ERD/flow; use case và class có thể dùng PlantUML để biểu đạt chuẩn hơn. T01 chọn tool render, kiểm tra output; không ghi sơ đồ đã render khi chỉ có source.

## Dàn ý báo cáo đề xuất

| Chương | Nội dung và bằng chứng |
|---|---|
| 1 Tổng quan | Bài toán F&B, vấn đề thực tế/giả định, mục tiêu, phạm vi, đóng góp có thể kiểm chứng |
| 2 Cơ sở lý thuyết và công nghệ | REST, JWT/RBAC, PostgreSQL, CP-SAT, LLM gợi ý; RAG chỉ nếu triển khai hoặc mục hướng phát triển |
| 3 Khảo sát và phân tích | Biên bản có thật, yêu cầu Rxx, use case, hard/soft policies, kịch bản lỗi |
| 4 Thiết kế | Workflow, kiến trúc, schema/ERD, sequence/class, API, UI/UX, version/concurrency |
| 5 Xây dựng hệ thống | Module chính, ảnh UI thật, giải thích quyết định, môi trường tái lập |
| 6 Kiểm thử và đánh giá | Dataset, baseline, metric, raw results, AI online/fallback, UX, giới hạn |
| 7 Kết luận và hướng phát triển | Hoàn thành theo Rxx, phần chưa làm và lý do, hướng mở rộng hợp lý |

Thứ tự/format cuối phải theo mẫu khoa khi được cung cấp, không tự khẳng định đây là mẫu chính thức. Theo ghi chú trong tờ nhiệm vụ, đặt tờ nhiệm vụ ở đầu bản thuyết minh khi hoàn thiện. Viết nội dung song song mỗi tuần; nguồn trích dẫn lấy từ tài liệu chính thức, không lấy bài quảng cáo làm chứng cứ thuật toán.

## Luận điểm bảo vệ đề xuất

Đóng góp đáng bảo vệ là thiết kế workflow nhất quán, tính hợp lệ được bảo vệ từ service đến transaction/DB, mô hình phân công có hard/soft constraints, so sánh với baseline và AI gợi ý có giới hạn. Không tuyên bố phát minh OR-Tools/RAG hoặc hệ thống “tối ưu nhất” toàn cục khi chưa có chứng minh. “Tốt và tối ưu” được hiểu là cân bằng phạm vi, độ đúng, trải nghiệm và bằng chứng trong thời gian khóa luận.

## Demo 10–12 phút

1. Nêu bài toán và workflow, đăng nhập quản lý với dữ liệu giả.
2. Nhân viên khai báo rảnh/ca mong muốn trên mobile.
3. Quản lý mở ca thiếu, xem ứng viên/AI lý do, thử gán sai để minh họa chặn rule.
4. Chạy solver, hiển thị status/coverage/fairness, so sánh draft rồi apply.
5. Công bố; nhân viên xem lịch và gửi đổi ca; người nhận/manager duyệt.
6. Hiển thị báo cáo giờ phân công và kết quả thực nghiệm greedy/CP-SAT.
7. Nếu RAG đã đạt: hỏi nội quy có nguồn và câu không có đáp án, tối đa 1 phút.

Chuẩn bị video/demo backup, dataset reset, log AI online có thời điểm, chế độ fallback ghi nhãn khi mất mạng. Không dùng video để che phần chưa hoạt động; nói rõ khi demo là bản ghi.

## Câu hỏi cần tự trả lời

- Tại sao LLM không tự lập lịch? Constraint nào là hard, constraint nào soft?
- Một người nhiều kỹ năng được đếm ra sao? Ca qua đêm và cuối tuần tính thế nào?
- FEASIBLE khác OPTIMAL/UNKNOWN thế nào? Dữ liệu thiếu người thì làm gì?
- Hai quản lý cùng duyệt có gây double apply không? Vì sao cần version và DB constraint?
- RBAC chặn sửa URL/ID thế nào? AI nhận dữ liệu cá nhân nào?
- Baseline có công bằng không? Dataset feasible/infeasible có chứng cứ gì?
- RAG thêm giá trị gì so với CRUD/search? Nếu chưa làm, vì sao giữ ngoài MVP?
- Thống kê là giờ được phân công hay giờ công thực tế?

## Checklist bàn giao

- [ ] Mã nguồn và lockfile; release/tag hoặc checksum package nếu không dùng Git.
- [ ] `.env.example` không có secret, hướng dẫn biến môi trường và key AI tùy chọn.
- [ ] Compose/Dockerfile, migration, seed và tài khoản demo giả.
- [ ] Schema/ERD và backup DB demo, restore guide đã kiểm tra.
- [ ] User guide cho nhân viên và quản lý, setup/admin guide.
- [ ] Báo cáo theo mẫu khoa, tờ nhiệm vụ, bảng truy vết và kết quả benchmark.
- [ ] PowerPoint/slides, script/video demo, raw results phù hợp để tái lập.
- [ ] Manifest bộ sản phẩm CD/DVD theo tờ nhiệm vụ; xác minh hình thức nộp hiện hành với khoa.
- [ ] Scan package không chứa key/token, dữ liệu cá nhân thật, cache build thừa.
- [ ] Ghi limitations và phần P2 chưa triển khai; kế hoạch sửa theo biên bản bảo vệ.
