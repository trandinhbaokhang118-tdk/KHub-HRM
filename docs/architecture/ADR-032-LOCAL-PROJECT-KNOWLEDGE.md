# ADR-032: Hỏi đáp tài liệu dự án bằng mô hình local

Ngày04/12/2026. Theo yêu cầu trực tiếp người dùng: AI hỏi về dự án KHub, tham khảo10ảnh trong RAG; không cần dịch vụ bên ngoài nếu chạy mô hình local. Đây là authorization cho lát cắt X01 này, thay cổng optional cũ; không thay AI gợi ý nhân viên hoặc CP-SAT.

## Quyết định

FastAPI phục vụ POST `/api/v1/project-knowledge/query` cho employee/owner có phiên hợp lệ, policy personal chỉ endpoint này. Corpus Markdown được duyệt đóng gói ở backend/knowledge, dùng chung cho các tài khoản vì không chứa dữ liệu tenant. Không APIupload, không đọc repository tùy ý, không ingest hồ sơ, lương, `.env` hay ảnh tham khảo. Admin giữ boundary nền tảng cũ.

Chunk theo heading +700ký tự/overlap100, IDchecksum. Keyword retrieval chuẩn hóa tiếng Việt chạy không cần model. Optional Ollama `/api/embed` dùng cùng model tài liệu/câu hỏi, cosine kết hợp keyword, cache theo nội dung/model; corpus nhỏ nên exactsearch trong RAM, không thêm DB/service vector hoặc giả gọi keyword là vector. Plan06 pgvector vẫn dành cho kho tài liệu tenant mở rộng có version/ACL riêng, chưa được triển khai ở lát cắt này.

Ollama `/api/chat` tổng hợp từ top4nguồn, JSON answer/citations. Backend kiểm tra nguồn được truy xuất và giới hạn cấu trúc/dung lượng; không có tool ghi. CitationID hợp lệ chưa bảo đảm faithfulness nên bộ đo retrieval và generation tách biệt. Thiếu nguồn trả no_evidence; thiếu/lỗi model trả sources_only và giao diện hiện nguyên đoạn. Không tự tạo câu trả lời model giả.

Model chạy local, URL chỉ loopback/hostname Docker local cố định từ cấu hình server, không do câu hỏi quyết định. Không APIkey ngoài hoặc gửi tài liệu đến dịch vụ bên ngoài. Runtime/model được tải riêng và xác minh thực, không gọi tải model là huấn luyện. Mỗi process1request, timeout bounded và không giữ model sau request để hạn chế tài nguyên. Không lưu lịch sử câu hỏi.

## Hệ quả và giới hạn

Không có migration. Thêm/sửa Markdown rồi rebuild/restart sẽ cập nhật nguồn; đổi tag/model cần restart để bỏ cache. Chưa có quản lý tài liệu cơ sở, OCR, PDF/DOCX upload hoặc phân quyền từng tài liệu. Nếu bổ sung các tính năng đó phải thiết kế version/ACL/revocation trước. Mô hình nhỏ và máy thiếu bộ nhớ có thể fallback, trạng thái kiểm chứng thực theo STATUS và docs/verification, không tuyên bố modelchạy thật từ mock.
