# Lộ trình 05/10–10/12/2026

Lộ trình đề xuất cho một sinh viên, 20–25 giờ/tuần; tổng task cốt lõi ước lượng khoảng 174–218 giờ, có sai số và cần giảm scope tùy năng lực thực tế. Không dồn báo cáo vào tuần cuối. Mỗi tuần dành 3–4 giờ viết báo cáo, 1 giờ trao đổi GVHD, phần còn lại triển khai và kiểm thử. Giảm mở rộng trước khi giảm chức năng trong tờ nhiệm vụ.

| Thời gian | Trọng tâm | Sản phẩm review | Điều kiện qua mốc |
|---|---|---|---|
| 05–09/10 | Chuẩn bị trước ngày thực hiện chính thức | Nguồn yêu cầu, câu hỏi khảo sát, mockup, giả định | Chốt stack và scope với GVHD; hoàn tất đăng ký trước 10/10 |
| 10–16/10 | T01–T02, phân tích và nền tảng | Use case/ERD/class/sequence bản đầu, Compose, auth | Hai vai trò đăng nhập; API cấm vượt quyền; migration sạch |
| 17–23/10 | T03–T04 | Nhân viên, kỹ năng, ca, đăng ký rảnh | Ca qua đêm và deadline được kiểm tra; CRUD end-to-end |
| 24–30/10 | T05–T06 | Lịch nháp/công bố, swap, audit | Không trùng; swap atomic; version stale 409 |
| 31/10–06/11 | T07–T08 bản đầu | AI shortlist, API online/fallback, solver job | Gợi ý không vượt tập hợp lệ; có preview solver |
| 07–09/11 | Chuẩn bị giữa kỳ | Demo và báo cáo tiến độ, benchmark ban đầu | Workflow nhân viên đăng ký → quản lý phân công → công bố → đổi ca |
| **10/11** | **Báo cáo giữa kỳ theo PDF** | Demo, thiết kế, tiến độ thật và rủi ro | Không dùng mock UI thay cho chức năng đã chạy; nêu phần còn thiếu |
| 11–20/11 | T08 hoàn chỉnh, T09–T10 | Stats, baseline, thực nghiệm AI/solver | R01–R10 nghiệm thu; số liệu raw tái lập; quyết định RAG |
| 21–27/11 | T11, T13 nếu đủ điều kiện | Docker/backup, UI polish; RAG giới hạn | Không lỗi nghiêm trọng; restore pass; nếu trễ hủy T13 |
| 28/11–04/12 | T12 và freeze tính năng | Báo cáo gần cuối, slide, user guide, e2e | Sơ đồ khớp code; tất cả mục tờ nhiệm vụ có bằng chứng |
| 05–09/12 | Buffer và diễn tập | Release candidate, package, chỉnh báo cáo | Chạy máy/môi trường sạch, demo fallback, đối chiếu bàn giao |
| **10/12** | **Nộp báo cáo theo Word/PDF** | Báo cáo và bộ sản phẩm theo hướng dẫn khoa | Không còn việc P0 chưa hoàn thành mà không được ghi nhận |
| 11–18/12 | Diễn tập, sửa lỗi nhỏ | Demo script 10–12 phút + Q&A | Không đổi kiến trúc/feature lớn |
| 19–25/12 dự kiến | Bảo vệ | Slide, demo, bằng chứng đánh giá | Xác nhận lịch chính thức của khoa |
| 26/12–16/01/2027 | Hoàn thiện theo biên bản | Bản sửa và lưu chiểu | Theo hướng dẫn thực tế của khoa |

## Cổng quyết định

- G1 ngày 16/10: schema/role/workflow được chốt; nếu khảo sát chưa xong, dùng giả định ghi nhãn và tiếp tục prototype có thể điều chỉnh.
- G2 ngày 30/10: gán thủ công và publish phải ổn trước khi chạy solver; nếu chưa ổn, ưu tiên domain validation, bỏ drag/drop/chart phụ.
- G3 ngày 09/11: demo giữa kỳ có đường đi thật. Nếu solver chưa xong, demo draft/manual và báo đúng tiến độ, vẫn giữ solver là P0 cần hoàn thiện.
- G4 ngày 20/11: chỉ bật RAG khi cốt lõi đạt; nếu không, cắt RAG, nhiều cơ sở, email và reranker.
- G5 ngày 04/12: freeze tính năng, chỉ sửa lỗi và hoàn thiện bằng chứng. Duy trì buffer 05–09/12, không coi đây là tuần viết module mới.

## Rủi ro và biện pháp

| Rủi ro | Dấu hiệu kích hoạt | Hành động |
|---|---|---|
| Scope quá lớn | Trễ hai task liên tiếp hoặc tăng effort >25% | Cắt P2, giới hạn một cơ sở, giữ P0 |
| Solver vô nghiệm/chậm | Nhiều UNKNOWN/không đủ người | Precheck, diagnostic, giới hạn thời gian; không bỏ hard constraints |
| AI mất mạng/quota | Timeout/429 liên tục | Fallback gắn nhãn, demo online có log từ trước; không giả kết quả |
| Sai giờ/race condition | Ca qua đêm sai, swap/publish đồng thời | Test PostgreSQL thực, interval UTC, version + transaction |
| Không có cơ sở khảo sát | Trước 12/10 chưa tiếp cận | Ghi mô phỏng, xin GVHD xác nhận scope; không bịa biên bản |
| Báo cáo thiếu bằng chứng | Cuối tuần chỉ có code, không có artifact | Dành giờ viết cố định và cập nhật traceability |
| Triển khai lỗi trên máy khác | Chỉ chạy được máy phát triển | Compose từ volume mới, seed/migrate/restore, pin versions |

Ngày trong roadmap là lịch đề xuất ngoài các mốc lấy từ nguồn. Điều chỉnh theo tiến độ thật trong `plans/STATUS.md` khi bắt đầu triển khai.
