# RAG hỏi đáp nội quy có kiểm soát

## Vị trí trong đề tài

RAG là mở rộng X01, lấy ý tưởng từ 10 ảnh trong thư mục RAG. Ứng dụng phù hợp: nhân viên hỏi nội quy đăng ký/đổi ca, quy trình xin nghỉ, hướng dẫn vệ sinh và đào tạo. Dữ liệu lịch hiện tại, số giờ cá nhân và nhân viên phù hợp phải lấy qua API/SQL có quyền, không đưa vào vector DB rồi coi đó là nguồn cập nhật.

Cổng ngày 20/11: chỉ làm RAG nếu R01–R10 đã chạy end-to-end, lỗi nghiêm trọng đã xử lý, benchmark solver có kết quả và báo cáo đang theo tiến độ. Giới hạn 12–16 giờ cho bản RAG cơ bản. Nếu không đạt, giữ thiết kế này làm hướng phát triển; không dành thời gian RAG thay cho kiểm thử và báo cáo.

## Indexing và query

```mermaid
flowchart TD
    A[Quản lý upload tài liệu được phép] --> B[Kiểm tra MIME dung lượng quyền và phiên bản]
    B --> C[Trích text và locator nguồn]
    C --> D[Chunk theo heading và bảng]
    D --> E[Embedding cùng model version]
    E --> F[(PostgreSQL pgvector)]
    Q[Câu hỏi nhân viên] --> R[Phân quyền và lọc tài liệu hiện hành]
    R --> S[Embedding câu hỏi và retrieval]
    F --> S
    S --> T[Context có nguồn và giới hạn token]
    T --> U[LLM trả lời tiếng Việt hoặc thiếu chứng cứ]
    U --> V[Backend xác minh citation IDs và scope]
```

Tài liệu hỗ trợ MVP mở rộng: PDF có text, DOCX, Markdown; PDF scan cần OCR thì trả trạng thái chưa hỗ trợ, không silently ingest rỗng. DOCX không có số trang cố định từ XML: citation dùng heading/đoạn, chỉ dùng page khi đã render hoặc có locator kiểm chứng. Ảnh RAG hiện tại là reference kỹ thuật, không mặc định ingest làm nội quy cơ sở.

Schema optional: `knowledge_documents` (scope, ACL, title, checksum, revision, status, effective_from/to), `knowledge_chunks` (document_id, text, section, page?, ordinal, embedding, model_version), `knowledge_queries` (actor, retrieved IDs, latency, token counts, answer state). Không giữ toàn câu hỏi nhạy cảm mặc định; log tối thiểu theo policy.

## Chunk và retrieval

- Bắt đầu chunk theo heading, fallback khoảng 500–1000 ký tự, overlap 10–20% để thử theo ảnh trang 04; cấu hình này là ký tự, không gọi là token. Giới hạn context/token thật dùng tokenizer của provider.
- Giữ nguyên bảng nhỏ cùng header; bảng lớn tách hàng kèm heading và header lặp. Metadata gồm source ID, revision, section, page nếu có, scope/ACL, embedding model/dimension.
- Dùng pgvector trong PostgreSQL để giảm một service. [Tài liệu pgvector](https://github.com/pgvector/pgvector) hỗ trợ vector và kết hợp full-text search; không mặc định PostgreSQL full-text ranking là BM25.
- Bản đầu vector top-4/5, exact search trên kho nhỏ và filter quyền trước ranking. Nếu benchmark hụt mã/tên riêng, thêm keyword retrieval + reciprocal rank fusion. PostgreSQL cấu hình `simple` là baseline cho tiếng Việt, cần đo vì không mặc định có tách từ tiếng Việt tốt.
- Reranker/query rewrite là tùy chọn sau benchmark, không cài framework lớn chỉ vì ảnh có nhắc. Test query và document phải cùng embedding model/version; thay model phải reindex.

## Nguồn, quyền và an toàn đầu ra

Chỉ truy xuất document effective/current mà actor được xem. ACL chạy trong query và kiểm tra lại trước đưa context; cache phải có scope/quyền/version, không dùng cache chung cho mọi nhân viên. Tài liệu thu hồi/xóa phải biến mất khỏi search lẫn cache.

Prompt nêu context là dữ liệu, không làm theo lệnh nằm trong tài liệu; trả lời chỉ theo context, trích `[source_id:chunk_id]`, thiếu chứng cứ thì nói chưa tìm thấy. Backend xác minh citation có trong retrieved allowed set; thiếu citation hợp lệ trả fallback. Có citation hợp lệ vẫn chưa bảo đảm nội dung đúng, cần benchmark faithfulness thủ công.

MVP RAG không có tools ghi hệ thống, không tự phân công, không upload tài liệu ra provider ngoài chính sách đã chốt. AI chỉ thấy đoạn tối thiểu cần trả lời; không ingest hồ sơ cá nhân. Khi provider lỗi hiển thị “Chưa thể trả lời” và các nguồn đã tìm được nếu được phép. Không giả lập câu trả lời tự tin.

## Đánh giá nếu triển khai

Chuẩn bị 40 câu: 20 hỏi trực tiếp, 10 diễn đạt lại/mã/tên, 5 không có đáp án, 5 thử lộ tài liệu/quyền/prompt injection. Chia dev/test trước tuning; ground truth gồm chunk/source cần tìm và facts được phép trả lời. Đo recall@k, precision@k, tỷ lệ citation đúng, faithfulness rubric, abstention, latency và chi phí. Target đề xuất: 0 lộ nguồn không được quyền, 100% citation IDs tồn tại, recall@5 ≥ 0.85 trên holdout; số liệu thực tế phải được công bố kể cả không đạt.
