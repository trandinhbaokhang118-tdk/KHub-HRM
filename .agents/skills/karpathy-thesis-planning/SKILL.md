---
name: karpathy-thesis-planning
description: Hoạch định và triển khai từng task cho khóa luận quản lý nhân viên F&B trong workspace này, kiểm soát phạm vi và kiểm chứng nghiệp vụ theo bộ plans. Dùng khi lập kế hoạch, chia task, tiếp tục triển khai hoặc điều chỉnh thiết kế của đề tài.
---

# Hoạch định Agent cho khóa luận F&B

Đây là skill dự án do người dùng yêu cầu; tên “Karpathy” là cách diễn giải từ “kapathy”, không phải skill chính thức hay trích dẫn nguyên văn của tác giả. Áp dụng tinh thần làm rõ giả định, đơn giản hóa giải pháp, thay đổi đúng phạm vi và chứng minh kết quả trên yêu cầu cụ thể của khóa luận.

## Nạp đúng ngữ cảnh

Từ thư mục skill, workspace nằm ba cấp phía trên. Đọc [AGENTS.md](../../../AGENTS.md), [chỉ mục kế hoạch](../../../plans/README.md) và [trạng thái](../../../plans/STATUS.md). Đọc [nguồn/phạm vi](../../../plans/00-SOURCES-AND-SCOPE.md) khi yêu cầu thay đổi hoặc scope không rõ. Chỉ đọc plan domain liên quan, không nạp toàn bộ tài liệu theo thói quen.

## Hoạch định theo mục tiêu kiểm chứng được

Với một yêu cầu, xác định actor, Rxx, trạng thái đầu/cuối, bất biến và bằng chứng cần có. Chọn task từ [backlog](../../../plans/10-AGENT-BACKLOG.md) theo dependency; tách lát cắt có thể review từ UI/API đến DB. Ghi giả định chưa xác minh thay vì tự đổi thành sự thật; hỏi khi thiếu policy ảnh hưởng đúng/sai, tiếp tục phần không phụ thuộc.

Giữ stack tờ nhiệm vụ và scope một cơ sở/hai vai trò mặc định. RAG chờ cổng G4 trong [roadmap](../../../plans/09-ROADMAP.md). Chọn ít service/dependency nhất đáp ứng acceptance; không thay solver bằng LLM hoặc thêm kiến trúc phân tán để làm kế hoạch có vẻ lớn.

## Thay đổi có giới hạn

Đọc implementation trước khi sửa. Liệt kê file sẽ đổi và lý do; sửa schema/service/API/UI liên quan trong cùng task. Không tạo abstraction cho tương lai chưa có use case. Khi thay rule hay scope, cập nhật requirement/ADR và task bị ảnh hưởng; không sửa tài liệu nguồn để hợp thức hóa mã.

Riêng scheduling đọc [mô hình tối ưu](../../../plans/05-SCHEDULING-AND-AI.md) và [dữ liệu/API](../../../plans/04-DATA-AND-API.md): ứng viên hợp lệ trước AI, interval có timezone, một người một vị trí/ca, lịch published có version và apply output phải validate lại. Riêng UI đọc [UI/UX](../../../plans/07-UI-UX.md); riêng RAG đọc [RAG](../../../plans/06-RAG.md).

## Kết thúc task bằng bằng chứng

Chọn checks theo [validation](../../../plans/11-VALIDATION.md), ưu tiên actor/scope, rule boundary, transaction và observable workflow. Kiểm thử DB constraint/concurrency bằng PostgreSQL thật; không suy ra pass từ code inspection. Fake AI adapter dùng cho test deterministic, smoke test provider thật ghi riêng; không gọi fallback là API online.

Ghi vào STATUS task, file, command/result thực tế, rủi ro và bước kế tiếp. Chỉ đánh dấu done khi acceptance của task đã đạt. Nếu có giới hạn ngoài kiểm soát, ghi cụ thể phần đã làm/chưa chứng minh; không bịa dữ liệu khảo sát, benchmark, hiệu năng hoặc bằng chứng. Khi người dùng yêu cầu hoạch định, đầu ra là plan review được; chưa tự triển khai hay công bố hệ thống.
