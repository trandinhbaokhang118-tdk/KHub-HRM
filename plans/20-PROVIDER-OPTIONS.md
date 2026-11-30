# Lựa chọn dịch vụ triển khai

Cập nhật 07/10/2026 theo yêu cầu người dùng: đề xuất công nghệ để người dùng chọn. Đây là phương án đề xuất, chưa phải quyết định mua dịch vụ hoặc bằng chứng tích hợp thành công.

Giữ stack React/Vite/Tailwind, FastAPI/SQLAlchemy/PostgreSQL, JWT/RBAC, OR-Tools và Docker. Không thay solver bằng AI và không mở rộng sang POS.

## Yêu cầu bàn giao đã chốt

Người dùng xác nhận07/10: bản khóa luận phải chạy thật trên hosting trả phí, có tên miền riêng và HTTPS. Có chức năng tạo cơ sở mới cho chi nhánh mới mở; không yêu cầu chốt số cơ sở làm điều kiện bắt đầu triển khai. Không hard-code số chi nhánh hoặc hạ tầng riêng cho từng chi nhánh. Mọi dữ liệu vận hành vẫn kiểm tra tenant/branch/object permission.

Ngân sách xác định sau, không chặn chuẩn bị cấu hình. Số cơ sở/nhân viên và tần suất sử dụng là dữ liệu phục vụ capacity planning khi có tải thực; khả năng tạo thêm cơ sở không đồng nghĩa tài nguyên máy chủ vô hạn. Chưa đặt mức phí, chưa chọn hãng hosting bằng yêu cầu này.

Nghiệm thu bản public: tên miền người dùng sở hữu trỏ đúng dịch vụ; HTTPS/cookie production; PostgreSQL persistent riêng không dùng demo; migrations/runtime permission; admin MFA và owner onboarding; workflow API/UI thật; backup và restore trên môi trường đích; health/log giám sát; luồng thiếu provider báo trạng thái thật. Chỉ gọi production khi các gate này cùng nghiệp vụ bắt buộc đã đạt, không suy ra từ việc mua domain.

## Phương án đề xuất

| Thành phần | Lựa chọn | Điều kiện kiểm chứng |
| --- | --- | --- |
| Hosting | Render chạy Docker, API và worker OR-Tools riêng | Cần cấu hình private networking, proxy cùng origin, health check, migration bằng tài khoản riêng và deploy sạch trên môi trường đích. Compose hiện tại chưa tự trở thành cấu hình Render. |
| Database | PostgreSQL trả phí trên Render | Kiểm chứng quyền runtime không DDL; backup ngoài dịch vụ; restore vào database riêng và diễn tập đổi kết nối. |
| Xác thực khuôn mặt | AWS Rekognition Face Liveness + CompareFaces | React Amplify FaceLivenessDetector, backend tạo phiên và lấy kết quả; chống dùng lại session, ràng buộc actor/branch/action; enrollment đáng tin cậy; kiểm chứng điện thoại thật và ngưỡng chấp nhận. |
| Thiết bị/vị trí | WebAuthn + geolocation + challenge server | Thiết kế chống replay và đăng ký/thu hồi thiết bị; passkey có thể đồng bộ nên không coi là bằng chứng một điện thoại vật lý duy nhất. Không coi GPS hoặc IP riêng lẻ là chứng minh tuyệt đối. |
| AI gợi ý | Gemini qua giao thức tương thích OpenAI | Adapter hiện tại POST /chat/completions. Model cấu hình riêng; kiểm chứng response_format, timeout, dữ liệu sai, fallback và chất lượng trên tập đánh giá. Chưa gọi provider thật. |
| Tệp riêng tư | S3 khi chọn AWS khuôn mặt | Bucket private, quyền tối thiểu, mã hóa, signed URL có hạn sau object authorization; thời gian lưu/xóa ảnh cần chính sách riêng. |

AWS liveness trả confidence mang tính xác suất và ảnh tham chiếu; phải kết hợp so khớp khuôn mặt và các tín hiệu khác. Face ID trên điện thoại không cung cấp cho web một bằng chứng người đang chấm công là nhân viên đã enrollment. Không cam kết chống gian lận 100%; không gọi selfie thường là liveness.

## Lựa chọn thay thế

VPS chạy Docker Compose giúp chủ động máy chủ và giữ cấu hình hiện tại gần hơn. Đổi lại phải vận hành cập nhật OS, TLS, firewall, giám sát, backup và khôi phục PostgreSQL. Chưa chọn hãng VPS; chưa có so sánh tổng chi phí hoặc benchmark để kết luận VPS rẻ hơn ở cùng mức an toàn/vận hành.

Không dùng database miễn phí làm cấu hình bàn giao mặc định: tài liệu Render hiện nêu Free compute không có PITR hay logical backup do dịch vụ tạo. PostgreSQL trả phí có PITR; thời gian lưu phụ thuộc gói workspace. Vẫn cần backup độc lập và kiểm chứng restore.

## Thông tin đang chờ

- Người dùng chọn Render hoặc VPS; tên miền và vùng triển khai.
- Capacity và ngân sách sẽ xác định sau; không phải điều kiện chặn phát triển hoặc chuẩn bị deploy.
- AWS/Gemini có thể sử dụng tại môi trường thực tế; cấu hình credential qua secret riêng, không gửi vào chat.
- Quy trình enrollment khuôn mặt, đồng ý sử dụng và thời gian lưu dữ liệu; không tự lấy ảnh nhân viên thật để thử nghiệm.

Chi phí cần tách hosting/API/worker, PostgreSQL, lưu trữ/backup, lượt liveness, face comparison và token AI. Chưa đưa con số cố định khi chưa có tải và gói dịch vụ cụ thể. Không mua, deploy hoặc gửi thông báo ngoài hệ thống từ tài liệu đề xuất này.

## Nguồn chính thức

- [Render Docker](https://render.com/docs/docker)
- [Render background workers](https://render.com/docs/background-workers)
- [Render PostgreSQL backups](https://render.com/docs/postgresql-backups)
- [AWS Face Liveness](https://docs.aws.amazon.com/rekognition/latest/dg/face-liveness.html)
- [AWS CompareFaces](https://docs.aws.amazon.com/rekognition/latest/dg/faces-comparefaces.html)
- [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai)
