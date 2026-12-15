# Thanh toán nâng cấp gói qua SePay

## VietQR tại KHub — 09/12/2026

Mở rộng P03/P04 theo yêu cầu hiển thị QR ngay trên trang đơn hàng. VietQR dùng số tiền và mã đơn do máy chủ cung cấp. Owner mở lại đơn đang chờ, còn hạn phải thấy cùng thông tin chuyển khoản khi merchant và cấu hình khớp. Xác nhận chuyển khoản dùng webhook SePay HMAC, kiểm tài khoản, mã và tiền thực nhận, rồi đi qua cùng transaction khóa cơ sở và đơn như IPN. Chuyển sai số tiền hoặc ngoài hạn cần đối soát. Checkout thẻ và sandbox tiếp tục dùng Gateway IPN. Xem [cấu hình vận hành](../docs/operations/SEPAY-SUBSCRIPTIONS.md#vietqr-trực-tiếp-trên-trang-đơn-hàng--09122026).

## Hạn mức nhân viên và chống tạo đơn trùng

Gói Free cho 1 hồ sơ đang hoạt động mỗi chi nhánh. Hạn mức trả phí lấy từ gói production còn hạn. Thêm hồ sơ, nhập Excel, tuyển ứng viên và kích hoạt hồ sơ dùng cùng kiểm tra dưới khóa chi nhánh. Hồ sơ cũ không tự bị gỡ khi gói hết hạn. Sandbox không cấp hạn mức thật.

Đơn pending trùng gói, kỳ, phương thức và merchant được dùng lại. Idempotency-Key của mỗi lần thử liên kết cùng mã đơn; webhook trả lại chỉ cập nhật quyền một lần. KHub dùng checkout PURCHASE một lần cho kỳ được chọn, không tự gia hạn. Việc thu và đối soát tiền vẫn tại SePay.


Ngày 03/12/2026. Người dùng yêu cầu bắt đầu triển khai thanh toán ngân hàng và thẻ quốc tế; đã từng thanh toán thành công bằng SePay. Chưa xác định dự án/cấu hình của lần tích hợp trước. Đây là thiết kế và acceptance, chưa chứng nhận tích hợp đã chạy.

## Hiện trạng và quyết định tích hợp

- `frontend/src/pages/Subscription.tsx` hiện chỉ tải dự toán; catalog giá tham khảo ở `subscription-plans.ts`, chưa được xác nhận là giá bán.
- Chưa tìm thấy SePay trong source backend/frontend hoặc plans/docs được tra cứu. Không suy ra tài khoản SePay chưa được cấu hình.
- Đề xuất SePay Payment Gateway cho BANK_TRANSFER/NAPAS_BANK_TRANSFER/CARD trên trang thanh toán do SePay cung cấp. Không thu hoặc lưu số thẻ/CVV tại KHub.
- Webhook biến động số dư từng dùng cho chuyển khoản không tự chứng minh Payment Gateway/thẻ đã được bật. Cần xác định cấu hình cũ để tái sử dụng.
- `PayrollAccess` hiện là quyền dịch vụ cho bảng lương, không phải sổ đơn hàng hay nguồn xác nhận thanh toán. Việc nối subscription vào quyền dịch vụ phải có mapping rõ và bảo toàn grant hiện hữu.

## Xác nhận tiếp theo của người dùng

Người dùng xác nhận tích hợp SePay cũ nằm trong dự án LifeSync và dùng bảng giá hiện tại. Chưa biết đường dẫn LifeSync. Người dùng đang yêu cầu so sánh VietQR/VNPAY trước khi chọn cổng; SePay hiện là đề xuất, chưa quyết định cuối. Bảng giá tháng đã chốt: KH4 80.000đ, KH10 150.000đ, KH20 200.000đ, KH30 250.000đ, KH50 350.000đ, KH MAX 550.000đ. Thuế/phí và xử lý gói đang còn hạn vẫn cần làm rõ trước khi thu tiền.

## Các thông tin đang chờ

1. Vị trí source hoặc loại tích hợp SePay cũ; phương thức merchant đã được kích hoạt. Không yêu cầu gửi secret vào chat.
2. Thuế/phí và quy tắc gia hạn/đổi gói khi gói cũ còn hạn; bảng giá tháng đã được xác nhận ở trên. Chu kỳ hiện có 1/3/6/12 tháng.
3. Credentials sandbox/production được cấu hình server-only qua cơ chế secret hiện có; phân biệt merchant secret ký checkout với IPN secret.

## Lát cắt triển khai và nghiệm thu

| Task | Phụ thuộc | Đầu ra và acceptance |
|---|---|---|
| P01 Adapter checkout sandbox | Đọc đúng contract provider | Ký form server-side; endpoint sandbox cố định, return URL do server tạo; thiếu cấu hình trả trạng thái chưa sẵn sàng; không lộ secret |
| P02 Đơn nâng cấp và migration | P01, chốt catalog/policy | Owner tạo/đọc đơn của cơ sở sở hữu; employee/delegate/owner khác bị chặn; backend tính tiền từ catalog có version, snapshot giá/gói/thời hạn; idempotency key ràng buộc payload; không tin tổng tiền từ frontend |
| P03 Xác nhận IPN | P02 | Xác thực IPN theo cấu hình provider; kiểm invoice, merchant, trạng thái giao dịch, VND và số tiền; unique transaction, khóa đơn và cơ sở; IPN lặp/concurrent chỉ kích hoạt một lần; ghi audit và entitlement trong cùng transaction |
| P04 Giao diện thanh toán | P02/P03 | Chọn gói/chu kỳ/phương thức, tổng tiền và trạng thái thật; redirect về chỉ đọc trạng thái backend, không tự xác nhận thành công; reload/cancel/retry không tạo thu phí hoặc gia hạn trùng |
| P05 Nghiệm thu | P01–P04 | PostgreSQL thật: IDOR, giá giả, IPN sai secret/sai tiền/sai currency, replay, race, rollback, gói hết hạn; browser desktop/mobile; sandbox ngân hàng/thẻ riêng; ghi rõ giới hạn trước giao dịch thật |

TRANSACTION_VOID cần đối soát và audit riêng, không coi là ORDER_PAID hoặc tự xóa lịch sử. Không thu hồi quyền/gia hạn dựa trên browser callback. Chính sách đổi gói, hoàn/hủy và grant cũ chưa chốt thì không tự tính bù trừ hoặc ghi đè quyền hiện có.

## File dự kiến tác động

Backend: module billing/provider mới, models + migration, schema/API/router/settings và tests PostgreSQL. Frontend: Subscription, catalog/types và trạng thái thanh toán. Docs: ADR billing, hướng dẫn cấu hình SePay, backlog và STATUS. Chỉ chốt tên migration sau khi kiểm tra head hiện tại; không đổi tài liệu nguồn hoặc reset DB.

## Nguồn chính thức đã kiểm tra

- [Tổng quan Payment Gateway](https://developer.sepay.vn/vi/cong-thanh-toan/gioi-thieu)
- [Tạo form thanh toán](https://developer.sepay.vn/vi/cong-thanh-toan/API/don-hang/form-thanh-toan)
- [IPN xác nhận thanh toán](https://developer.sepay.vn/vi/cong-thanh-toan/IPN)

Đã xác nhận tài liệu mô tả ngân hàng và thẻ quốc tế, checkout ký phía merchant và IPN độc lập với redirect. Chưa kiểm chứng merchant của người dùng, sandbox hoặc giao dịch thật.

## Triển khai theo yêu cầu tiếp tục 03/12

Đã đọc LifeSync AI tại D:/LifeSync AI: payments.service.ts/controller hỗ trợ checkout ký HMAC, IPN và webhook ngân hàng. KHub triển khai Payment Gateway checkout/IPN, chưa sao chép bank webhook hoặc secret. Đã thêm migration0063, module/API/models, frontend và CSP cho hai host SePay. Giá đã chốt; đổi gói ngay không hoàn/bù tiền cũ theo câu trả lời tiếp theo của người dùng. Gia hạn cùng gói cộng tiếp, khác gói tính mới. Quy định này thay phần chờ quyết định/không đổi grant trong thiết kế ban đầu ở trên.

P01–P04 có code local; P05 đã kiểm PostgreSQL thật7passed (bao gồm race replay/cross-branch unique transaction) và browser fixture1440/390 pass. Chưa nghiệm thu sandbox/merchant thật, chưa migrate DB người dùng hoặc deploy. Gói sandbox không mở payroll production; production trả phí nối PayrollAccess. Chưa có recurring/refund/màn đối soát hoặc giới hạn gói trên toàn bộ CRUD HRM. Tài liệu thao tác: [SEPAY-SUBSCRIPTIONS](../docs/operations/SEPAY-SUBSCRIPTIONS.md); quyết định [ADR029](../docs/architecture/ADR-029-SUBSCRIPTION-PAYMENTS.md).

## Bảng giá ba bước theo ảnh —03/12/2026
UI chuyểnmodal→wizard3bước chọn6góiKHub/thôngtinđơn/thanh toán, back/consent/orderexpiry/serverpoll. Khôngsaochépgiá/brand/CCCD/referral/coupon chưa cónghiệpvụ. SePayhostedcheckout giữthật: màn3 tổngkếtvànútPOSTsignedform; QR/bankthật ởSePay, khôngfakeQR. Giữgiáserver/idempotency/paidIPN. Publicdeploy/checksghiSTATUS.

03/12 bổsungảnh: mànBảnggiá6góiđứngtrướcthanh3bước, Nângcấpmởstep1vớicácchu kỳ1/3/6/12củagóiđãchọn, Chọnmớimởstep2. Back2→1→overview. Khôngápcombophíkhởitạo12/15/30iPOSchưacógiáKHub.

## Tài khoản thương hiệu và thưởng giới thiệu 16/12/2026

Mở rộng P03–P05 theo yêu cầu trực tiếp. Chủ cơ sở lấy mã theo chi nhánh và theo dõi lượt đăng ký, thưởng đã cộng hoặc tích lũy. Chủ mới nhập mã trước bước xác thực email. Mỗi tài khoản mới chỉ phát sinh một thưởng khi SePay xác nhận đơn production đầu tiên, không giới hạn số người mới. Gói còn hạn được nối thêm ba tháng lịch. Gói chưa mua hoặc đã hết hạn tích lũy đến lần thanh toán gói bất kỳ. Không dùng sandbox, đơn đã hủy hoặc giao dịch đang đối soát để cấp thưởng.

Lịch sử mua lọc theo chi nhánh và mã đơn. Mua nhiều chi nhánh tạo từng đơn chuyển khoản độc lập, lỗi từng nơi được hiển thị riêng. Chủ được xem lịch sử thao tác thuộc các chi nhánh mình sở hữu. Bộ lọc tháng theo giờ Việt Nam. Nhật ký dùng sự kiện nghiệp vụ và bổ sung cho thay đổi ORM đã commit qua các API xác thực của chủ hoặc nhân viên. Không hồi tố thao tác chưa từng ghi. Xem [ADR-033](../docs/architecture/ADR-033-BRAND.md).
