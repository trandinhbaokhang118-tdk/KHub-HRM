# Hỏi đáp dự án local và nghiệm thu lõi —04/12/2026

Theo yêu cầu trực tiếp hoàn tất4nhóm code và giải thích tiếp: AI cần hỏi tài liệu dự án bằng RAG, không bắt buộc API bên ngoài. Thay cổng optional cũ bằng lát cắt local được ủy quyền này; AI gợi ý nhân viên vẫn riêng theo tờ nhiệm vụ.

## Acceptance

1. T07/T10: gợi ý chỉ shortlist hợp lệ, không sửa lịch; kiểm tra lại quyền/snapshot sau model I/O.30case synthetic chia10dev/20holdout, không gọi baseline là model.
2. X01: corpus hướng dẫn KHub đóng gói được duyệt, chunk có heading/source/checksum, retrieval keyword và optional embedding local cùng model, local generation JSON citation được kiểm tra. Thiếu model trả sources_only; không có nguồn trả no_evidence. Không lấy .env, source tùy ý, tài liệu tenant hoặc ảnh RAG làm nội quy. Không upload riêng tư hoặc fine-tune.
3. T11: PostgreSQL mới riêng, journey đăng ký→AI→manual→CP-SAT→apply→publish→swap→report, actor/scope/version/race/exclusion.
4. Docker project/volume mới: build bản hiện tại, migrate DBtrống/lặp idempotent, API/web/worker/Redis, đăng nhập synthetic, pg_dump/restore DBkhác và so checksum mọi bảng; không xóa/reset/deploy môi trường hiện hữu.

## File dự kiến

backend/app/ai.py/api.py/authorization.py, project_knowledge.py và corpus backend/knowledge; frontend page/route/support link/types; tests acceptance và scripts evaluate_ai/run-core-acceptance/verify-release. Không migration vì không thêm bảng; index local tái tạo từ corpus đóng gói. Deployment runtime/model local là kiểm chứng riêng, không mặc định đã chạy vì có adapter.

## Nguồn kỹ thuật

Đã đọc đủ10ảnh gốc RAG: chia đoạn, embedding, tìm kiếm, ghép context, trích nguồn và đo retrieval/generation riêng. API local theo https://docs.ollama.com/api/chat và https://docs.ollama.com/api/embed. Corpus là tài liệu sản phẩm được soạn riêng, không tự nạp toàn repo hoặc bí mật.

## Phạm vi người dùng chốt —04/12/2026
Chỉ corpus hướng dẫn chức năng/công dụng/thao tác/quy trình/chính sách được công bố. Không đưa kiến trúc, công nghệ nội bộ, API/config/source/log/secret, dữ liệu khách hàng hoặc hồ sơ/lương vào RAG. APPROVED_FILES chỉ project.md; thêm Markdown bất kỳ vào thư mục không tự được ingest. Không có DB/file tools; câu hỏi kỹ thuật/riêng tư nhận từ chối trước retrieval/model. Guard từ khóa chỉ hỗ trợ phản hồi UX, không phải chứng nhận chống injection100%; an toàn nguồn dựa vào allowlist và corpus được review. Prompt/citation không chứng minh nội dung sinh đúng; cần đo model thật. Phạm vi mới thay nội dung kỹ thuật cũ; chưa deploy VPS.

## AI API KHub theo yêu cầu mới —04/12/2026
Tùy chỉnh SYSTEM_PROMPT candidate-order-v3 bằng chính sách phân công hiệncó, strictschema vàtestpayloadgiảdanh. Tài liệu docs/operations/KHUB-AI-API.md chỉ dành dev/vậnhành, không corpusRAG. Khôngfine-tuning/khôngprovideronline trước cấuhìnhvàsmokethật.

## Bộ hỗ trợ KHub — 06/12/2026

- Trợ lý AI dùng API streaming `POST /api/v1/project-knowledge/stream` và corpus KHub đã duyệt. Hiệu ứng đánh máy diễn ra ở UI sau khi nhận kết quả. Khi người dùng chọn trả lời, chỉ câu hỏi và phần tin nhắn được trích dẫn theo giới hạn hiện có được gửi. Phản hồi tài liệu giữ trích dẫn, chế độ giảm chuyển động hiện toàn bộ nội dung ngay.
- `GET/POST /api/v1/support/feedback` là lịch sử và gửi phản hồi riêng theo người dùng/cơ sở, phân biệt góp ý và báo lỗi. Ảnh PNG/JPEG tùy chọn tối đa 700000 byte được giải mã và mã hóa lại ở backend. Migration 0072 tạo bảng support_feedback. Quản trị nền tảng có API `GET /api/v1/admin/support/feedback?code=...` và đường dẫn ảnh riêng theo ID. Lịch sử hiển thị 30 phản hồi gần đây.
- `POST /api/v1/support/code` dùng phiên đăng nhập hiện có để lấy mã đối chiếu 15 phút. Mã không phải thông tin xác thực, chỉ dùng liên kết phản hồi do cùng người dùng/cơ sở gửi. Không cấp quyền truy cập tài khoản, không gửi ảnh hoặc nội dung báo lỗi sang RAG.

### Bố cục ba mục hỗ trợ — 06/12/2026

- Ba mục Trợ lý, Góp ý và Mã hỗ trợ chia sẻ chiều cao theo viewport. Thân mỗi mục tự cuộn, điều hướng giữ ở đáy. Chat có nút về tin nhắn mới nhất và hai nút chọn tệp/ảnh bên ngoài ô nhập.
- Chat đọc tệp TXT/MD/CSV/LOG do người dùng chọn và nộp trích đoạn có giới hạn vào câu hỏi hiện tại. Ảnh được xem trong phiên chat trên trình duyệt; API RAG không phân tích ảnh. Muốn đính kèm ảnh gửi bộ phận quản trị, dùng luồng Góp ý có kiểm tra ảnh phía server.
- Mã hỗ trợ chỉ dùng đối chiếu phản hồi trong API quản trị. Mã không mở phiên truy cập tài khoản. Nội dung/ảnh do người dùng gửi có thể chứa thông tin cá nhân, nên giao diện nhắc che trước khi gửi.

### Đánh giá trợ lý và yêu cầu hỗ trợ — 06/12/2026

Sau câu trả lời thành công, panel hiển thị thẻ 1–5 sao nếu 3 phút không có tin mới và không có câu hỏi đang soạn. Đánh giá và yêu cầu nhân viên hỗ trợ đi qua API góp ý hiện có để quản trị viên xử lý. Chỉ gửi điểm/lời góp ý hoặc mô tả do người dùng nhập, không tự gửi lịch sử chat. Nút Gặp nhân viên hỗ trợ mở biểu mẫu yêu cầu; không có kênh trực tiếp.

### X01 — Kho câu trả lời và FAQ ngày 16/12/2026

Áp dụng cho POST /api/v1/project-knowledge/query và /stream sau khi kiểm tra quyền. Lời chào, nhận diện, từ chối và yêu cầu pháp lý giữ luồng trực tiếp. Không lưu câu nhiều dòng có thể chứa trích dẫn hoặc tệp. Câu một dòng được chuẩn hóa NFC, chữ hoa/thường, khoảng trắng và dấu kết câu.

1. Redis dùng REDIS_PREFIX của ứng dụng và 512 vị trí theo HMAC, tối đa 16 KiB dữ liệu mã hóa mỗi vị trí, TTL riêng 3600 giây. Tổng payload tối đa 8 MiB mỗi prefix, chưa tính metadata. Khi trùng vị trí, chỉ mục mới thay mục cũ. Khóa Fernet riêng theo câu ngăn đọc nhầm. Redis không bắt buộc cho đường đọc kho, yêu cầu Redis của bộ giới hạn truy cập vẫn giữ nguyên.
2. FAQ cố định lấy nguyên văn sáu mục sổ tay đã duyệt theo guide_intents.py. Không hết hạn, không gọi AI. Nếu thiếu hoặc trùng tiêu đề nguồn thì bỏ qua. Cập nhật bằng review sổ tay đóng gói và ánh xạ FAQ trong Git.
3. PostgreSQL knowledge_answers (Alembic 0080 sau 0079) lưu lâu dài câu AI có nguồn hợp lệ. Khóa HMAC theo actor, cơ sở, vai trò, câu hỏi, phiên bản tài liệu, cấu hình mô hình và quy tắc. Không lưu câu hỏi gốc. Câu trả lời, nguồn và vector được mã hóa. Đổi JWT_SECRET hoặc ngữ cảnh làm mục cũ mất hiệu lực, không xóa vật lý. Tăng guide-v2 khi đổi thuật toán hoặc thay model dưới cùng tên. Cần theo dõi dung lượng và quản lý bản ghi cũ khi vận hành.
4. Semantic Cache giới hạn theo 11 nhóm thao tác và đối tượng đã duyệt. So khớp toàn câu sau khi xử lý các cách hỏi tương đương. Các biến thể FAQ dùng nguồn chuẩn. Với câu AI, tra chỉ mục intent_key duy nhất theo phạm vi. Khi có RAG_EMBED_MODEL, so thêm vector của mô hình local qua RAG_LOCAL_URL, cosine tối thiểu 0,94. Đây là ngưỡng bảo thủ ban đầu, chưa hiệu chuẩn bằng dữ liệu thực. Không dùng kết quả vector lỗi, không khớp hoặc khác chiều. Khi không cấu hình embedding chỉ dùng các mẫu đồng nghĩa xác định. Không tìm gần đúng tùy ý giữa các nghiệp vụ.
5. Khi không khớp, RAG chạy như trước. Chỉ lưu local/online có nội dung và trích dẫn hợp lệ từ sổ tay hiện hành. Kiểm tra ID nguồn không bảo đảm mọi chi tiết AI đều đúng. Bỏ qua fallback, general và no_evidence. Câu AI lần đầu chỉ lưu PostgreSQL, khi hỏi lại mới nạp Redis. FAQ có thể nạp ngay. Dùng ràng buộc duy nhất để giữ câu trả lời đã ghi trước nếu nhiều tiến trình ghi cùng lúc. Giới hạn một lượt sinh mỗi process vẫn áp dụng khi trượt cache.
6. Khi tái sử dụng, giữ mode và sources, thêm cached=true và cache_layer thuộc redis, faq, postgres hoặc semantic. Stream gửi checking rồi complete. Giao diện hiển thị toàn bộ câu đã có ngay. Không hứa hẹn độ trễ hay tải đồng thời cụ thể.

### Hướng dẫn thao tác và điều hướng ngày 17/12/2026

Thay đổi X01 theo yêu cầu mới. Bảy FAQ dùng hướng dẫn đã đối chiếu màn hình thay cho nguyên văn đoạn nguồn. Backend giữ nguồn nội bộ, giao diện chỉ hiển thị câu trả lời, danh sách bước, chữ đậm và đường dẫn được phép theo role, hồ sơ nhân viên và routeAllowed. Không nhận URL từ model. Chuyển namespace guide-steps-v3. Câu hướng dẫn AI có dưới hai bước đánh số không vào kho. Nếu chỉ có nguồn thì hiển thị đoạn phù hợp nhất một lần. Với embedding dùng RAG_DOCUMENT_INDEX tùy chọn, đối chiếu model, nội dung và thứ tự trước khi đọc. Xem ERR-174 khi thay sổ tay.
