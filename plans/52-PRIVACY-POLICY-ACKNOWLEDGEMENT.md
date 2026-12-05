# Chính sách bảo mật và checkbox xác nhận —05/12/2026

Yêu cầu trực tiếp: web/mobile có checkbox trước đăng nhập, đăng ký và gửi email; link chữ Chính sách bảo mật mở nội dung; đối chiếu quy định KHub và luật Việt Nam. Người dùng cho phép đề xuất tên công ty; không có giấy đăng ký pháp nhân hoặc email đầu mối được cung cấp.

## Phạm vi triển khai

- `/privacy` công khai cả khi chưa có phiên và trong chế độ bảo trì. Trang có mục lục, nhóm dữ liệu/mục đích, nhà cung cấp, lưu/xóa, quyền, trạng thái pháp nhân và link văn bản chính thức. Footer liên kết tới trang.
- Checkbox chưa chọn mặc định trong form account/MFA/đăng ký/OTP; cùng một lựa chọn cho đăng nhập mật khẩu hoặc Google. Link không tự đánh dấu. Contact sao chép yêu cầu cũng có checkbox và vẫn nói đúng chưa gửi thư.
- Mọi API frontend gửi/lặp email dịch vụ chủ động (OTP resend, invitation, tạo hồ sơ có gửi mời, import có gửi hoặc tạo mời) mở xác nhận riêng với checkbox; hủy không có request. Không hỏi lại cho refresh phiên, GET hoặc preview Excel. Worker gửi thư từ request đã xếp hàng không cần tương tác UI mới.
- Native đọc chính sách trong modal giữ bản nháp; web mở tab mới. UI dùng cùng component trên web/mobile, không tự bật quyền camera/vị trí/marketing.
- Server kiểm X-Privacy-Acknowledgement đúng version2026-12-05.1 trước endpoint được bảo vệ, thiếu/sai trả428. Minimal receipt cùng transaction, không PII; migration0068. Xác nhận là biên nhận thao tác, không phải full consent management.

## Nghiệm thu

PostgreSQL riêng: chặn thiếu/sai policy trước hashing/provider/email, login thành công có receipt, thất bại rollback, OTP/race hồi quy, Google direct regression. Frontend unit: hủy mail không gửi, đổi phiên trong lúc chờ không dùng quyền người khác, version chỉ gửi sau xác nhận. Browser1440/390: chưa tích không submit, uncheck khóa lại, Google/đăng ký/OTP/gửi mail đều có gate, link đúng, trang public không tràn ngang; native platform emulation giữ form và không tự đồng ý. Fixtures không gọi mail/provider thật. Chính sách không được gọi là đã phê duyệt hoặc tuân thủ100%.

Chi tiết pháp luật, giới hạn và nguồn: [đối chiếu05/12](../docs/operations/PRIVACY-LEGAL-REVIEW-2026-12-05.md). Command/result/evidence ở STATUS. Chưa tự migrate database vận hành hoặc deploy; triển khai cần migrate0068 trước backend mới và đồng bộ frontend. Không đọc/in secret, không gửi thông tin người dùng tới web search hoặc provider.
