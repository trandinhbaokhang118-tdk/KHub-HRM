# Hỏi đáp dự án KHub bằng mô hình local

Đường dẫn ứng dụng: `/project-knowledge`; vào Hỗ trợ → Hỏi đáp tài liệu KHub. Backend yêu cầu phiên employee/owner còn hiệu lực. Admin giữ ranh giới nền tảng hiện hữu.

## Tài liệu và dữ liệu

Corpus được duyệt ở `backend/knowledge/*.md`. Chỉ project.md nằm trong APPROVED_FILES được nạp. Muốn thêm tài liệu phải review nội dung và sửa allowlist bằng code; mỗi mục dùng `## Tiêu đề`. Không tự ingest toàn repository, `.env`, hồ sơ/lương hoặc ảnh hướng dẫn RAG. Nguồn hiện tại `project.md` giải thích công dụng, quyền sử dụng, đăng ký, phân công/công bố, đổi ca, gợi ý phân công, thống kê và giờ Việt Nam. Nội dung là tài liệu sản phẩm, không thay thế truy vấn dữ liệu vận hành có quyền.

Chunk theo heading, tối đa700ký tự và overlap100; ID theo checksum nguồn/nội dung. Khi tài liệu thay đổi cache embedding có khóa nội dung/model mới. Retrieval mặc định theo từ khóa có chuẩn hóa tiếng Việt; không gọi đó là vector RAG. Khi `RAG_EMBED_MODEL` có, dùng local embeddings và cosine kết hợp từ khóa. Không dùng dịch vụ ngoài, APIkey hoặc fine-tuning.

## Cấu hình mô hình

Ollama local cung cấp `/api/embed` và `/api/chat` theo [tài liệu chính thức](https://docs.ollama.com/api). Cần tải runtime/model trước; file cấu hình không tự tải model. Chọn model đa ngôn ngữ theo tài nguyên/chất lượng thực đo. Model nhỏ có thể không trả lời tiếng Việt tốt; không gọi adapter mock là bằng chứng model thật.

```dotenv
RAG_LOCAL_URL=http://127.0.0.1:11434
RAG_CHAT_MODEL=<tên model chat đã cài>
RAG_EMBED_MODEL=<tên model embedding đã cài>
```

Backend trong Docker gọi Ollama host bằng `http://host.docker.internal:11434`, hoặc service riêng `http://ollama:11434`. Biến phải được truyền vào container API. Không mở cổng mô hình ra Internet. Backend chỉ nhận các hostname local cố định, không nhận URL từ câu hỏi. Chat trả JSON có answer/citations, backend chỉ nhận citation từ tập retrieved; citation đúngID chưa chứng minh nội dung hoàn toàn đúng, cần đọc nguồn.

## Trạng thái thật

- `local`: mô hình local đã trả cấu trúc/citation hợp lệ.
- `sources_only`: chỉ tìm tài liệu, mô hình chưa có/lỗi/timeout/JSON hoặc citation sai; UI hiển thị nguyên đoạn nguồn.
- `no_evidence`: chưa tìm thấy hoặc mô hình từ chối vì thiếu chứng cứ.

Không có tools ghi dữ liệu. Mỗi process xử lý tối đa1câu cùng lúc; busy503 có Retry-After. Câu hỏi tối đa1000ký tự, không lưu lịch sử chat. Timeout embed4s/lần và chat20s, không giữ mô hình sau request. Không nạp embedding mới khi cấu hình không có model; thay model tái tạo index.

## Nghiệm thu

`scripts/run-core-acceptance.py` tạo DBtest mới và chạy ACL/source/citation/fallback cùng lịch/solver. `scripts/evaluate_ai.py` đo30tình huống gợi ý nhân viên riêng, không phải bộ đo hỏi đáp. `scripts/verify-release.py` dựng Compose project mới và restore DBkhác, giữ nguyên môi trường hiện hữu. Kết quả thực nằm trong STATUS/evidence, không suy ra model chạy thật từ sources_only hoặc test mock.

## Phạm vi người dùng chốt —04/12/2026
Chỉ corpus hướng dẫn chức năng/công dụng/thao tác/quy trình/chính sách được công bố. Không đưa kiến trúc, công nghệ nội bộ, API/config/source/log/secret, dữ liệu khách hàng hoặc hồ sơ/lương vào RAG. APPROVED_FILES chỉ project.md; thêm Markdown bất kỳ vào thư mục không tự được ingest. Không có DB/file tools; câu hỏi kỹ thuật/riêng tư nhận từ chối trước retrieval/model. Guard từ khóa chỉ hỗ trợ phản hồi UX, không phải chứng nhận chống injection100%; an toàn nguồn dựa vào allowlist và corpus được review. Prompt/citation không chứng minh nội dung sinh đúng; cần đo model thật. Phạm vi mới thay nội dung kỹ thuật cũ; chưa deploy VPS.

## Sinh câu trả lời qua Gemini/Groq (được user chấp thuận)
RAG_GENERATION_MODE=providers bật sinh từ nguồn hướng dẫn allowlist qua cấu hình AI Gemini/Groq. Không đổi corpus/không DBtools; mặc định local giữ nguyên cho test và offline. Nút Hỏi AI KHub ởHeaderTools dẫn /project-knowledge; modeonline đượcghiAIKHubcónguồn, khôngghiAIlocal. Chạy scripts/run-rag-local.ps1 ởterminal sau khi dừng backendnative8000cũ bằngCtrl+C; helper chỉnạpDBnative.env và5biếnAIđượclọctừ.env.docker vào process,khôngcopyfile/khônginsecret. Scriptforeground,khôngtựkillprocess.


04/12: Messenger widget now uses authenticated /project-knowledge/stream (NDJSON). Backend emits retrieving before retrieval, drafting before generation, complete with result; UI shows stage and elapsed request time, not fabricated progress percentages. Assistant identity uses a deterministic answer without retrieval/provider. Provider prompt defaults to 1–3 sentences, at most 90 words (instruction, not a correctness guarantee). References group guide > section > excerpt. Employee archive and employee app role sections reviewed against implementation.

## Hỏi đáp kiến thức chung
Khi bật RAG_GENERATION_MODE=providers, cùng khung chat có thể chuyển sang prompt kiến thức chung khi nguồn không đủ cho câu hỏi. Nhánh này chỉ gửi câu hỏi, trả mode general và không kèm nguồn KHub. Câu hỏi nêu KHub hoặc yêu cầu dữ liệu nội bộ vẫn theo giới hạn hướng dẫn. Các tài liệu được tra cứu trên máy chủ, còn phần sinh câu trả lời qua API sử dụng dữ liệu gửi ra nhà cung cấp. Nhánh kiến thức chung không tra web thời gian thực.
