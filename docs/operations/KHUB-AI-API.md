# AI API gợi ý phân công KHub

## Mục đích và phạm vi
Đáp ứng chức năng gợi ý nhân viên phù hợp từng ca dựa trên thời gian rảnh, kỹ năng và số giờ phân công. Đây là AI hỗ trợ quyết định cho người quản lý, độc lập với RAG hướng dẫn. Không huấn luyện trọng số model, không biến model của provider thành model do KHub sở hữu. KHub tùy chỉnh system prompt, dữ liệu đầu vào, schema và validation. Prompt không bảo đảm trả lời đúng tuyệt đối; backend quyết định quyền và tính hợp lệ.

Không đưa tài liệu này vào backend/knowledge hoặc allowlist RAG. RAG chỉ đọc hướng dẫn được công bố; không đọc API, cấu hình hay dữ liệu nhân viên. Các facts giả danh phục vụ gợi ý là luồng nghiệp vụ riêng có quyền, không phải ingest hồ sơ vào RAG.

## Luồng thực tế
1. POST /api/v1/recommendations kiểm phiên, quyền quản lý và scope ca/lịch/cơ sở.
2. Backend lọc ứng viên active, rảnh toàn ca, đủ kỹ năng, không trùng, không vượt giờ, đủ nghỉ; xét lịch hiện tại và các khoảng liên quan.
3. Tính điểm quy tắc, chọn tối đa10ứng viên; đây là shortlist, không tuyên bố tối ưu toàn cục.
4. Đặt mã C1..C10 riêng cho lần gọi, gửi điểm, phút phân công và reason codes. Không gửi tên/UUID nhân viên, tên ca/ghi chú tự do, điện thoại, email, khách hàng, lương, password hoặc tài liệu riêng tư.
5. Gọi provider tương thích chat/completions, nhận JSON. Chỉ chấp nhận đúng tập ID, đủ mỗi ID một lần, reason codes thuộc facts của từng ứng viên và schema không có trường thừa.
6. Nếu lỗi/timeout/schema sai, trả baseline fallback; không bỏ ràng buộc để có kết quả.
7. Kiểm tra lại phiên/quyền và snapshot sau I/O trước khi gắn tên được phép xem. Facts thay đổi trả409; phiên bị thu hồi trả401.
8. Người quản lý xem và chọn; gán, apply và publish vẫn qua kiểm tra nghiệp vụ thông thường. AI không tự ghi lịch.

## API của ứng dụng
Request: Authorization Bearer; X-Branch-ID khi chọn cơ sở có quyền. Content-Type application/json.

```json
{"schedule_id":"<lịch có quyền>","requirement_id":"<nhu cầu thuộc lịch>"}
```

Response minh họa, không phải dữ liệu chạy thật:

```json
{
  "mode":"online",
  "message":"AI đề xuất thứ tự; điều kiện hợp lệ được backend kiểm tra.",
  "candidates":[{
    "candidate_id":"<ID nội bộ chỉ trả cho actor được phép>",
    "name":"<tên gắn tại backend>",
    "rule_score":100,
    "reason_codes":["AVAILABLE","SKILLED","WITHIN_LIMITS"],
    "allocated_minutes":0,
    "explanation":"Rảnh toàn ca, đạt kỹ năng và còn trong giới hạn giờ/nghỉ."
  }],
  "prompt_version":"khub-candidate-order-v3",
  "input_hash":"<snapshot fingerprint>",
  "provider_config_version":"<config fingerprint>"
}
```

mode online chỉ có khi provider trả dữ liệu hợp lệ. fallback là theo quy tắc, không gọi là AI online. allocated_minutes là giờ phân công quy đổi phút, không phải giờ công đã duyệt hoặc tiền lương. Không suy ra chất lượng thứ tự tốt hơn baseline chỉ từ mode online.

Lỗi chính:401phiên;403quyền;404đối tượng không có trong scope;422ca không thuộc lịch/input;409facts đổi;429quota. Endpoint có quota100lượt/cơ sở/24giờ, reserve trước gọi model; không có retry tự động trong adapter hiện tại. Timeout client8giây, redirect tắt. Cần đo độ trễ tổng và rate/concurrency theo deployment; không gọi8giây là SLA toàn request.

## System prompt KHub
Nguồn thực thi: backend/app/ai.py::SYSTEM_PROMPT, version khub-candidate-order-v3.
Prompt định nghĩa vai trò KHub, ràng buộc đã được kiểm, phân biệt giờ phân công/giờ công, ưu tiên theo rule_score và PREFERRED, không tự đặt policy hoặc dùng tiêu chí nhạy cảm, không thao tác lịch. Chỉ trả JSON candidates/id/reason_codes; không chào hỏi, quảng bá hoặc nhận diện provider trong đầu ra nghiệp vụ.

AVAILABLE=rảnh toàn ca; SKILLED=đạt kỹ năng; WITHIN_LIMITS=trong giới hạn giờ/nghỉ; PREFERRED=có đăng ký ưu tiên ca. Model chỉ sắp thứ tự và chọn mã lý do đã được cấp. Explanation hiển thị do KHub dựng từ facts, không dùng văn bản tự do của provider. Điều này giới hạn hành vi bằng code thay vì chỉ yêu cầu model đóng vai.

## Cấu hình backend
```
AI_BASE_URL=https://<provider-compatible-base>/v1
AI_MODEL=<model đã kiểm chứng>
AI_API_KEY=<nhập riêng trên server, không commit>
```
Adapter nối /chat/completions vào baseURL. Không đưa key vào frontend, corpus, prompt hoặc log. Base/model do người vận hành cấu hình, không nhận từ input người dùng. Chưa chốt provider hoặc bảo đảm mọi provider hỗ trợ response_format JSON; phải kiểm tra tài liệu provider đã chọn. Trước production cần xác nhận chính sách lưu giữ/huấn luyện dữ liệu của provider; alias hóa không làm facts trở thành vô danh tuyệt đối.

## Prompt customization khác fine-tuning
Hiện tại: system prompt + context có cấu trúc + validation. Fine-tuning: chuẩn bị tập train/validation có quyền, chạy job cập nhật weights/adapters và đánh giá độc lập. Task này chưa fine-tune, chưa cần thu thập hồ sơ nhân viên để train. Không có cơ sở cam kết model luôn tuân thủ; hard constraints, scope và writes vẫn do backend kiểm tra.

## Kiểm chứng
Mock contract kiểm prompt KHub, payload không chứa canary tên/chỉ thị trong nhãn ca; lỗi reason/ID/shape/extra-field phải fallback. PostgreSQL kiểm facts thay đổi/quyền thu hồi và journey gợi ý không tự tạo assignment. Model/provider thật là nghiệm thu riêng, không dùng mock làm bằng chứng API online. Kết quả chạy thực ghi trong plans/STATUS.md.

## Nhập key riêng và smoke provider
Từ terminal tại D:\KLTN, sau khi đã chọn provider:

```powershell
.venv\Scripts\python.exe scripts/configure-khub-ai.py --target docker --smoke
```

Nhập base URL HTTPS của provider (không nhập /chat/completions ở cuối), model ID và key tại prompt ẩn. Helper chỉ cập nhật ba biếnAI trong .env.docker đang gitignore, không in key, không restart/deploy. --target native dùng .env. --smoke thực hiện tối đa3request dữ liệu tổng hợp; có thể tính phí theo provider. Smoke đạt mới chứng minh kết nối/contract, chưa chứng minh chất lượng thứ tự tốt hơn baseline. Service đang chạy cần recreate bằng quy trình deployment phù hợp để nhận env/prompt mới; không tự coi lưu env là đã cập nhật VPS. Không nhập key trong tool/chat hoặc truyền làm command argument.

## Gemini chính và Groq dự phòng —04/12/2026
Được user ủy quyền dùng cả hai provider. Không phải Grok/xAI. Cấu hình opt-in:

```dotenv
AI_PROVIDER_MODE=gemini_groq
GEMINI_MODEL=<ID model có quyền truy cập>
GEMINI_API_KEY=<nhập riêng>
GROQ_MODEL=<ID model có quyền truy cập>
GROQ_API_KEY=<nhập riêng>
```

Endpoints cố định: Gemini https://generativelanguage.googleapis.com/v1beta/openai/chat/completions ; Groq https://api.groq.com/openai/v1/chat/completions . Cả hai dùng systemprompt/schema/payload tối thiểu giống nhau. Không nhận URL từ user. Response provider=gemini|groq|null (legacy nếu chế độcũ); modeonline vẫn chỉ có sau validation.

Mỗi request tối đa2lần gọi tuần tự. Gemini thành công không gọi Groq. Timeout/network/429/5xx hoặc JSON/facts sai chuyển Groq một lần; 4xx khác dừng và fallback, cần sửa credential/config. Thiếu credential một bên chỉ dùng bên đủ cấu hình; khôngbênnào thì rulefallback. Hai provider đầy đủ: timeoutHTTP4s/lần, một bên8s; đây không phải deadline tổng vì HTTPtimeouts theo từng phase. Không auto retry/vòng lặp hoặc gọi đồng thời. Model có thể dùng reasoningtokens nên giới hạn500output/timeout có thể gây fallback; nghiệmthu thực và điều chỉnh theo model trước production. Quota100lượt ứngdụng cóthểtươngứng tốiđa200providerattempts.

Nhập key ẩn cho cả hai, không gửi vào chat:
```powershell
.venv\Scripts\python.exe scripts/configure-khub-ai.py --target docker --dual --smoke
```
ModelID lấy từ console tài khoản, không hardcode model chưaxácminh quyền. Helper không lưu bất kỳ biến nào cho đến khi cả2key/model hợp lệ. Smoke tách từngprovider3request tổnghợp, tốiđa6request cóthểtínhphí; dừng nếu mộtbênfail, xem artifactbiếtkếtquả. Không restart/deploy. Gỡ --smoke nếu chỉmuốnlưu. Chế độcũ --dual khôngcó thì AI_PROVIDER_MODE=legacy.

Nguồn chính thức: https://ai.google.dev/gemini-api/docs/openai ; https://console.groq.com/docs/openai . Đây là failover, không cộngquota hay chứngminh hai model cải thiện chấtlượng. RAG hướngdẫn vẫnlocal, không âmthầm chuyển quaAPI này.

## Đính chính provider theo người dùng
Chốt Gemini + Groq, không dùng xAI. AI_PROVIDER_MODE=gemini_groq; chỉ GROQ_API_KEY/GROQ_MODEL được dùng. Các biến GROK cũ không được tự chuyển key vì key xAI không hợp lệ trên Groq. Helper --dual gợi ý gemini-3.5-flash-lite và openai/gpt-oss-20b, Enter chấp nhận; quyền/quota/model tương thích vẫn cần smoke thật. Endpoint Groq cố định https://api.groq.com/openai/v1/chat/completions.
