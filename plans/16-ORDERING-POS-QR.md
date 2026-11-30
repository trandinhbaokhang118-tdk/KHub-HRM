# Thiết kế đặt món POS / QR / bếp

Trạng thái: thiết kế đề xuất ngày 07/10/2026, chưa triển khai. Người dùng hỏi cách iPOS đặt món; phạm vi xây module đang được làm rõ. [Nguồn iPOS](../docs/research/IPOS-2026-10-07.md), [dependency](15-IPOS-PRODUCT-EXPANSION.md). Nội dung dưới là workflow và rule sản phẩm của dự án, không phải mô tả nội bộ iPOS.

## Ba điểm vào, một hệ thống đơn

```mermaid
flowchart LR
  C[Khách quét QR] --> M[Menu của cơ sở]
  M --> O[Kiểm tra và gửi đơn]
  E[Nhân viên POS/PDA] --> O
  W[Khách đặt online] --> O
  O --> V[Backend kiểm tra giá và tình trạng món]
  V --> P{Thanh toán trước?}
  P -->|Có| Pay[Thanh toán được xác nhận]
  P -->|Không| K[Bếp hoặc bar nhận món]
  Pay --> K
  K --> R[Đang chế biến rồi sẵn sàng]
  R --> D[Trả món hoặc giao hàng]
  D --> P2{Đã thanh toán?}
  P2 -->|Chưa| Pay2[Thu tiền và đối soát]
  P2 -->|Rồi| F[Hoàn tất đơn]
  Pay2 --> F
```

QR đăng ký ca nhân viên và QR khách đặt món là hai loại khác nhau, dùng route và token purpose riêng. Không dùng mã mời nhân viên để truy cập đặt món hoặc ngược lại.

## Actor và quyền đề xuất

| Actor/capability | Quyền | Giới hạn |
|---|---|---|
| Customer | Xem menu, tạo đơn và xem đơn mình | Token phiên theo bàn/đơn; không xem hóa đơn khách khác, không đổi giá |
| Server | Nhận món, gửi bếp, trả món | Chỉ chi nhánh được giao; sửa/hủy theo trạng thái và capability |
| Kitchen | Nhận/chế biến/đánh dấu ready | Không xem lương, sửa giá, hoàn tiền hoặc tạo thanh toán |
| Cashier | Thu tiền, in phiếu, đối soát ca | Không tin browser báo payment success; không tự duyệt refund vượt hạn mức |
| Branch manager | Duyệt ngoại lệ ca bán | Owner cấp phạm vi và hạn mức, audit bắt buộc |
| Owner | Menu/giá/chính sách, xem báo cáo doanh nghiệp | Không giả chữ ký đối tác, không sửa lịch sử thanh toán đã chốt |
| System admin | Vận hành tenant/service | Không mặc nhiên xử lý đơn kinh doanh, truy cập dữ liệu nhạy cảm cần grant riêng |

User role HRM và capability bán hàng là hai lớp. Một employee có thể được giao server/cashier tại cơ sở cụ thể; không phải mọi employee đều thu tiền được.

## State machine và bất biến

Đơn: `draft → submitted → accepted → preparing → ready → served/delivered → closed`. Nhánh từ chối/hủy phụ thuộc trạng thái; món đã chế biến cần resolution thay vì xóa dòng. Kitchen ticket có trạng thái riêng từng món để hỗ trợ order thêm.

Thanh toán: `pending → confirmed / failed / expired`, sau confirmed có refund request/approval/refunded riêng. Một đơn có nhiều payment hợp lệ; tổng confirmed trừ refund phải khớp số tiền phải thu trước closed. Callback giao dịch xử lý idempotent dưới unique provider transaction ID; giá và tổng luôn do server tính.

- Menu/giá/tùy chọn/số lượng/voucher còn hợp lệ khi submit. Dòng đơn lưu snapshot tên, giá, thuế/phí theo policy/version để không bị thay khi menu sửa.
- Bàn chỉ có session hoạt động theo policy; khách scan chung bàn cần server xác nhận nếu nguy cơ đặt hộ. QR tĩnh không chứng minh khách đang ở quán. QR session có expiry/nonce/rate limit; gateway xác thực mạng chỉ dùng khi cơ sở cấu hình thật.
- Order thêm tạo batch ticket có số thứ tự; reconnect hoặc retry không in/trừ kho/tính tiền hai lần.
- Chuyển/gộp/tách bàn và đơn giữ trace nguồn, không làm mất payment/ticket. Transaction và revision chống cashier ghi đè nhau.
- Hết món/voucher hết hạn/giá thay đổi phải báo trước xác nhận; không tự thay món. Refund lưu lý do/người duyệt và settlement, không xóa payment.
- Ngày kinh doanh qua đêm cấu hình riêng với UTC timestamp. Không gộp ca bán với ca nhân viên chỉ vì cùng tên “ca”.

## Màn hình và trải nghiệm

Khách mobile: tên/địa chỉ cơ sở và bàn rõ → category sticky → thẻ món có ảnh/giá/tình trạng → drawer topping/ghi chú → giỏ bottom bar → review giá/phí → trạng thái nhận/chế biến/sẵn sàng. Giỏ được giữ khi lỗi mạng nhưng không hiển thị “đã đặt” trước server xác nhận. Payment pending có nút kiểm tra trạng thái, không khuyến khích trả lại khi callback chưa xong.

POS desktop/tablet: bàn hoặc đơn bên trái, món giữa, giỏ bên phải; thao tác một chạm và keyboard; món phải có tên không chỉ ảnh. KDS: cột nhận/đang làm/sẵn sàng, elapsed timer, priority có chữ; âm thanh tùy chọn và không phải chứng cứ trạng thái. Nhân viên đánh dấu trả món; khách không tự đánh dấu bếp hoàn thành.

Motion: add-to-cart tối đa 200–300ms và không chặn thao tác; skeleton ảnh không làm layout nhảy. Reduce-motion tắt transform. Không có zoom dài giữa xác nhận giá và thanh toán. Form có invalid/focus ring mảnh, modal nằm trong viewport, nút chính 44px trở lên.

## Hợp đồng API đề xuất

`GET /public/branches/{id}/menu`, `POST /public/order-sessions`, `POST /orders`, `GET /orders/{id}`, `POST /orders/{id}/submit`, `POST /orders/{id}/accept`, `POST /kitchen-tickets/{id}/transition`, `POST /orders/{id}/payments`, `POST /payments/webhooks/{provider}`, `POST /payments/{id}/refund-requests`, `POST /sale-shifts/{id}/close`.

Route public có session/object ACL riêng, không bỏ auth middleware cho toàn `/orders`. List nghiệp vụ phải có branch scope/pagination. Pydantic/TS contract, OpenAPI và migration đi cùng khi triển khai. Các route trên chưa tồn tại.

## Acceptance E2E tối thiểu

1. Khách quét đúng cơ sở/bàn, chọn món+topping, server tính tổng; sửa giá request bị chặn.
2. Gửi lại request cùng key chỉ tạo một đơn và một batch bếp. Key reuse body khác trả conflict.
3. Nhân viên khác cơ sở không đọc/nhận đơn; kitchen không hoàn tiền; customer không lấy đơn người khác.
4. Bếp đổi trạng thái, khách/POS thấy trạng thái sau reconnect; order thêm không nhân đôi ticket.
5. Webhook đã ký xác nhận thu tiền; webhook giả/trùng/out-of-order không gây thu hai lần; redirect không đóng đơn.
6. Ca bán đóng phải xử lý đơn/payment còn treo và chênh lệch; receipt/sổ tiền khớp số tay.
7. Nếu tồn kho đã tích hợp: cancellation/refund/recipe version theo policy không tạo stock movement lặp.
8. Browser desktop/mobile + error/offline recovery + reduced-motion; sandbox payment/thiết bị thực mới nghiệm thu tích hợp.

Release đòi hỏi policy tax/payment, provider sandbox/contract và môi trường HTTPS. Không dựng nút thanh toán ngân hàng “thành công” bằng mock để gọi production.
