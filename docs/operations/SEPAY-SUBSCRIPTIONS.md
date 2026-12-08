# Cấu hình thanh toán gói KHub qua SePay

## VietQR trực tiếp trên trang đơn hàng — 09/12/2026

Đơn chuyển khoản production đang chờ và còn hạn có thể hiển thị VietQR tại KHub, kể cả khi mở lại URL của đơn. KHub gửi đúng số tiền và mã đơn vào ảnh VietQR, rồi xác nhận tiền vào bằng webhook ngân hàng đã ký. Thanh toán thẻ và sandbox tiếp tục dùng checkout của SePay.

1. Trên SePay Live, chọn **Webhooks → Thêm webhook** cho đúng tài khoản ngân hàng nhận tiền. Chọn tiền vào, POST JSON và HMAC-SHA256. Dùng URL `https://khub.io.vn/api/v1/payments/sepay/bank-webhook` khi phiên bản có route này đã lên VPS. Nếu bật lọc mã thanh toán, bộ lọc phải chấp nhận mã KHub. Có thể để lọc theo tài khoản và loại tiền vào để KHub tự nhận diện mã trong nội dung.
2. Trong env backend production, đặt `SEPAY_QR_BANK` (mã ngân hàng, ví dụ VCB), `SEPAY_QR_ACCOUNT` (số tài khoản đã chọn) và `SEPAY_BANK_WEBHOOK_SECRET` (HMAC secret riêng, ít nhất 32 ký tự). Xác nhận đúng một tài khoản nhận trước khi bật và giữ cấu hình nhận webhook cho đến khi các đơn đã phát hành được đối soát. Webhook này dùng song song với Gateway IPN đang có.
3. Xác nhận webhook HTTPS nhận được sự kiện từ SePay. Kiểm tra đơn còn hạn hiển thị QR sau tải lại, quét thử để đối chiếu tài khoản, tiền và nội dung, sau đó kiểm tra xác nhận giao dịch khi có khoản chuyển do người dùng chủ động thực hiện. Tiền sai số hoặc chuyển ngoài thời hạn vào trạng thái cần đối soát.

Tài liệu SePay về [VietQR nhúng](https://docs.sepay.vn/tao-qr-code-vietqr-dong.html) và [xác thực webhook](https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc).

Ngày 03/12/2026. Code mới trong workspace; chưa deploy hoặc kiểm chứng giao dịch SePay thật. Tham khảo source LifeSync AI ở `D:/LifeSync AI/backend/src/payments/payments.service.ts` và controller tương ứng; không sửa LifeSync, không sao chép secret và không đổi callback đang hoạt động của LifeSync.

## Phần đã nối trong KHub

Chủ cơ sở chọn gói/chu kỳ, backend xác minh ownership và tính giá, lưu đơn rồi ký form POST đến SePay. SePay nhận thông tin thẻ trên trang của họ. Khi quay về KHub, giao diện đọc trạng thái đơn từ server; query `checkout=returned` không thể kích hoạt gói.

IPN dùng `X-Secret-Key`, kiểm trạng thái CAPTURED/APPROVED, số tiền nguyên VND, phương thức và mã giao dịch. Khóa cơ sở rồi khóa đơn, unique giao dịch và audit trong cùng transaction. IPN lặp không cộng hạn lại. Cơ sở tăng nhân viên vượt gói sau khi tạo đơn thì khoản thanh toán được đánh dấu cần đối soát, không cấp gói sai. Gói sandbox tách khỏi production, không mở quyền tính lương thật.

Giá tháng đã được người dùng chốt: KH4 80.000đ; KH10 150.000đ; KH20 200.000đ; KH30 250.000đ; KH50 350.000đ; KH MAX 550.000đ. Tổng tiền đơn là giá tháng × số tháng (1/3/6/12); không tự cộng phụ phí cổng. Hóa đơn thuế và quyết toán phí không nằm trong luồng này.

Gia hạn cùng gói: tính từ hạn hiện tại nếu còn hạn, nếu hết hạn tính từ lúc xác nhận. Đổi gói: có hiệu lực ngay lúc xác nhận, thời hạn tính mới, không hoàn/bù phần gói cũ theo lựa chọn trực tiếp của người dùng. Cộng tháng theo lịch Asia/Ho_Chi_Minh, chặn ngày cuối tháng nếu tháng mới ngắn hơn; DB lưu UTC. Không thu tiền tự động định kỳ.

`TRANSACTION_VOID` đưa đơn vào `review_required` và giữ lịch sử/quyền để đối soát. Chưa có hoàn tiền tự động hoặc màn quản trị đối soát. Quyền trả phí hiện nối vào `PayrollAccess`; chưa tự bổ sung giới hạn nhân sự vào mọi thao tác CRUD hoặc khóa các module khác theo gói.

## Bước 1 — người dùng kiểm tra tài khoản SePay

1. Mở [trang quản lý SePay](https://my.sepay.vn), đăng nhập bằng tài khoản bạn đã dùng cho LifeSync. OTP và thao tác ngân hàng do bạn tự thực hiện.
2. Vào **Cổng thanh toán**, kiểm tra đã kích hoạt Payment Gateway hay trước đây mới chỉ dùng **Webhook biến động số dư**. Hai luồng có credentials/callback khác nhau. KHub hiện dùng Payment Gateway checkout/IPN, chưa nối webhook ngân hàng dạng `transferAmount` của LifeSync.
3. Chọn cấu hình merchant riêng cho **KHub HRM** nếu có. Không thay IPN hoặc tạo lại key của merchant LifeSync đang chạy. Nếu tài khoản chỉ có một IPN và không tạo được cấu hình riêng, báo lại để bố trí bộ định tuyến IPN dùng chung; không lưu đè callback LifeSync.
4. Bật **Test Mode**. Ghi lại Merchant ID và merchant Secret Key của môi trường thử nghiệm vào nơi lưu secret riêng; không gửi key trong chat. Nếu key cũ đang bị che, chưa tạo lại key trên merchant dùng chung vì key LifeSync có thể hết hiệu lực.

## Bước 2 — cấu hình backend KHub

Các biến mẫu có trong `.env.example`. Với local, mở `D:/KLTN/.env` bằng trình soạn thảo và điền trực tiếp; không commit file này. Với VPS, các biến phải nằm trong env_file/server.env thực tế mà Docker Compose đang sử dụng; chỉ chỉnh khi triển khai bản code mới, không sửa env frontend.

```dotenv
SEPAY_PAYMENTS_ENABLED=true
SEPAY_ENVIRONMENT=sandbox
SEPAY_MERCHANT_ID=<Merchant ID thử nghiệm của KHub>
SEPAY_MERCHANT_SECRET_KEY=<merchant Secret Key thử nghiệm>
SEPAY_IPN_SECRET_KEY=<chuỗi ngẫu nhiên riêng, ít nhất 32 ký tự>
SEPAY_CARD_ENABLED=false
```

Merchant Secret Key ký checkout; IPN Secret Key là chuỗi độc lập bạn đặt để xác thực callback. Không dùng key LifeSync làm IPN của KHub. Không đặt các key vào biến `VITE_*`, ảnh chụp màn hình hoặc Git.

Mặc định chỉ hiện chuyển khoản ngân hàng. Khi SePay đã bật thẻ cho merchant sandbox, đổi `SEPAY_CARD_ENABLED=true` để kiểm thử thẻ. Trạng thái `ready` chỉ chứng minh cấu hình tồn tại, không chứng minh tài khoản merchant đã được SePay chấp thuận.

## Bước 3 — chuẩn bị endpoint rồi mới lưu IPN

1. Backend cần migration `0063_subscription_payments`; thực hiện bằng tài khoản migration theo quy trình hiện có, không dùng role runtime chạy DDL, không reset DB. Test runner chỉ tự migrate database `khub_subscription_test`, không migrate DB người dùng.
2. Build/restart API sau khi nạp env và build frontend/nginx. CSP cần cho phép form-action tới `https://pay.sepay.vn` và `https://pay-sandbox.sepay.vn`; đã sửa trong `infra/security-headers.conf`.
3. `APP_ORIGIN` phải là origin công khai đang chạy đúng bản code, ví dụ `https://khub.io.vn`. Môi trường local chưa có tunnel thì SePay không gửi IPN đến localhost được.
4. Khi endpoint đã chạy đúng bản, vào SePay → **Cổng thanh toán → Cấu hình → IPN**, kiểm tra đang chọn merchant KHub và **Test Mode**.
5. Điền IPN URL: `https://khub.io.vn/api/v1/payments/sepay/ipn` nếu đang thử trên domain đó; chọn POST/JSON và Auth Type **SECRET_KEY**.
6. Điền IPN Secret Key trùng chính xác `SEPAY_IPN_SECRET_KEY` của backend KHub rồi lưu. Không lấy merchant Secret Key thay cho IPN secret.

**Chưa lưu URL này chỉ vì đã đọc hướng dẫn:** bản code của lượt này chưa deploy lên domain. Cần đưa đúng API/migration lên trước; nếu chưa chắc, báo agent kiểm tra endpoint rồi mới lưu cấu hình trên SePay.

## Bước 4 — nghiệm thu sandbox cùng người dùng

1. Đăng nhập KHub bằng chủ cơ sở, vào **Danh mục → Chi nhánh → Gia hạn**.
2. Kiểm tra dòng môi trường thử nghiệm, tên chi nhánh và số nhân viên. Chọn gói đủ sức chứa, chu kỳ và phương thức.
3. Bấm **Thanh toán thử nghiệm qua SePay**. Kiểm tra đã sang host `pay-sandbox.sepay.vn`, đúng số tiền/mã đơn; không nhập thẻ thật vào luồng chưa xác minh sandbox.
4. Dùng công cụ/phương tiện kiểm thử được SePay cung cấp trên tài khoản sandbox. Làm theo hướng dẫn hiện tại của SePay, không tự dùng số thẻ giả định từ tài liệu cũ.
5. Quay lại KHub: ban đầu có thể chờ xác nhận; chỉ khi backend nhận IPN hợp lệ mới hiện **Đã xác nhận thanh toán thử nghiệm**. Bấm **Kiểm tra trạng thái** nếu cần.
6. Reload không được cộng thời hạn lần nữa. Thử hủy/quay lại và thử sai thanh toán để xác nhận không có thành công giả. Kiểm thử QR và thẻ riêng; kết quả QR không đại diện cho thẻ.

Nếu đã trả tiền mà còn chờ, giữ mã đơn và thời gian; không thanh toán lại. Không gửi secret hoặc ảnh có thông tin thẻ. Agent kiểm tra status/log và callback trước khi thao tác tiếp.

## Bước 5 — chuyển sang thu tiền thật

Sau khi sandbox đạt và người dùng đã xem điều kiện/phí thực tế: lấy merchant credentials LIVE riêng cho KHub, đổi `SEPAY_ENVIRONMENT=production`, cập nhật merchant key/IPN secret đúng môi trường, restart API rồi kiểm tra lại IPN. Chỉ bật CARD khi SePay đã bật thẻ LIVE và người dùng chấp nhận phí. Gói Free của dịch vụ chuyển khoản không có nghĩa thẻ quốc tế miễn phí.

Thực hiện một giao dịch thật do người dùng chủ động chọn, đối chiếu số tiền vào ngân hàng với đơn và hạn sử dụng. Không kết luận nghiệm thu thật từ một test fixture hoặc sandbox. Chưa có ủy quyền tự thanh toán, tự tạo tài khoản ngân hàng hay thay cấu hình tài khoản LifeSync.

## Kiểm chứng local

```powershell
# Tại D:/KLTN; database kiểm thử riêng, không dùng database người dùng
.venv/Scripts/python.exe scripts/run-subscription-tests.py

# Với Vite đang chạy ở 127.0.0.1:5175
node scripts/verify-subscription-payments.mjs
```

Nguồn: [checkout và chữ ký](https://developer.sepay.vn/vi/cong-thanh-toan/API/don-hang/form-thanh-toan), [IPN và hai loại secret](https://developer.sepay.vn/vi/cong-thanh-toan/IPN), [biểu phí](https://sepay.vn/cong-thanh-toan-truc-tuyen.html). Xem STATUS để biết kết quả thực và phần chưa nghiệm thu.

## Lấy lại IPN secret sau khi đã lưu cấu hình
Nếu configure-sepay-live.ps1 từng báo Saved on server, khôngcần chạy lại hoặc nhập lại Merchant Secret Key. Chạy scripts/copy-sepay-ipn.ps1 trong PowerShell: script đọc IPNsecret đãlưu quaSSH, đưa vào clipboard, khônginra/khôngđổicấuhình. Quay ngaySePayLIVE tabIPN, chọnôSecretKey→CtrlA/CtrlV→chekhóa→Cậpnhật. Chưa sao chép văn bản khác trước dán. Thanh toán vẫn tắt cho đến khi kiểm chứng IPN khớp.
