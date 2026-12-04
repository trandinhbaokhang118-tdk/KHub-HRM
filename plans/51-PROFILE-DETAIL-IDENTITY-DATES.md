# Hồ sơ cá nhân, chi tiết nhân viên và bộ chọn ngày —04/12/2026

Yêu cầu trực tiếp: trang hồ sơ của tôi và khi chỉnh sửa nhân viên dùng bố cục ảnh 1; Bổ sung giấy tờ mở form ảnh 2; sửa bộ chọn ngày khó dùng. Ảnh là tài liệu tham chiếu giao diện, không phải dữ liệu để seed hoặc lệnh thực thi.

Lát cắt: dùng chung PersonalProfilePage cho tài khoản và nhân viên được owner chọn. Cột trái ảnh đại diện/tên/chức vụ/mã/email/ngày từ gia nhập, ba tab và các thẻ bên phải; font Arial, cỡ chữ và khoảng cách theo ảnh. Giữ thương hiệu KHub và dữ liệu thật; không lấy ảnh đại diện hoặc PII trong ảnh mẫu vào ứng dụng. Các nút lương/chức vụ/hạch toán mở form nghiệp vụ hiện hữu tại trường tương ứng; lưu trữ nhân viên giữ guard lịch công bố. Chuyển chi nhánh chưa có nghiệp vụ backend nên nút giải thích rõ, không giả chuyển hoặc đổi context thay cho chuyển hồ sơ.

IdentityEditor: modal 1000px desktop, hai cột, CCCD/hộ chiếu, số/ngày cấp, ảnh hai mặt CCCD hoặc trang hộ chiếu, preview, quay lại/lưu, trạng thái bận và lỗi giữ form. JPEG/PNG tối đa 300 KB mỗi ảnh ở client; backend kiểm base64, decode/chuẩn hóa ảnh qua private_files, loại ngày tương lai/số sai/thiếu ảnh. API không có URL công khai, GET no-store, query ảnh chỉ sống trong modal và được bỏ cache khi đóng; endpoint hồ sơ thông thường chỉ trả cờ ảnh đã lưu. Owner chỉ thao tác nhân viên trong chi nhánh sở hữu; employee chỉ giấy tờ của chính mình. Version và branch/account lock chặn stale/race; audit không chứa ảnh/số giấy tờ. Không migration vì JSONB hiện hữu.

Bổ sung PUT section hồ sơ nhân viên owner-only cho basic/additional/tax/notes, whitelist trường và version; basic dùng validation hiện hữu, không cấp quyền từ chức danh. Form hồ sơ tổng giữ các trường JSONB chưa chỉnh và ảnh riêng tư. Mẫu quyền, tính lương, số công thực tế không thay đổi do sửa metadata.

DateInput không thêm thư viện: gõ dd/mm/yyyy, hidden ISO cho API, chọn tháng/năm trực tiếp, 7 cột ngày, min/max, ngày nhuận, hôm nay/xóa, đóng khi click ngoài/Escape. Escape lịch không đóng form cha. Áp dụng vào hồ sơ cá nhân, mobile sửa hồ sơ, form nhân viên/lời mời và lọc ngày sinh danh sách. Các lịch phân công/chấm công nhiều ngày không thay bằng trường ngày đơn; không đổi timezone hoặc luật ca.

Acceptance: đúng người/dữ liệu; cập nhật/mở lại hồ sơ và giấy tờ; không lộ ảnh trong metadata; lỗi và 409 giữ form; ownership/self/object permission kiểm bằng PostgreSQL thật; race chỉ một lần tăng version; gõ/chọn ngày hợp lệ, ngày nhuận và Escape không mất form; desktop/mobile không tràn ngang. Đối chiếu ảnh thật bằng browser fixture và shell ứng dụng, không gọi fixture là dữ liệu người dùng hoặc hứa pixel-perfect ở mọi thiết bị. Kết quả thực và command/evidence ở STATUS. Không tự deploy hoặc gửi giấy tờ ra dịch vụ ngoài.

04/12 follow-up: legacy list uses detail/device/overflow; hide owner/admin overflow by account_role. Device management stays owner-only.
