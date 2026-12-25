# Database KHub trong pgAdmin

Hướng dẫn thao tác đầy đủ: [mục 11 — tạo database thủ công](../operations/HUONG-DAN-CAC-BUOC-THU-CONG.md#11-tạo-lại-database-thủ-công-trong-pgadmin--yêu-cầu-mới-1911).

**Review khóa luận** — Đã kiểm tra database local `khub` ở migration `0095`. Dùng kết nối **KHub - Giang vien (14 views)** và [hướng dẫn review](review/HUONG-DAN.md). Kết nối `khub_pgadmin_readonly` cũ có quyền xem một số bảng nguồn nên không dùng khi trình chiếu.

Với Docker local đã cài, mở [BAT-DAU.sql](review/BAT-DAU.sql) trong Query Tool. Không chạy lại trình cài dùng thông tin đăng nhập của PostgreSQL native trên Docker. Với môi trường native phù hợp, cài bằng `.venv/Scripts/python.exe -X utf8 scripts/install-lecturer.py`. Script đọc cấu hình local, tạo hoặc cập nhật 14 view và xác minh quyền, không tự chạy migration. Khi đăng ký lần đầu dùng chức năng Import Servers của pgAdmin với `.run/khub-lecturer.json` và giữ nguyên các server khác. Tệp mật khẩu cục bộ được bảo vệ theo người dùng Windows. Không gửi thư mục `.run`. View cũ `account_roles` được giữ cho công cụ nội bộ. Script chỉ quản lý kết nối local, không thay đổi VPS.

## Hướng dẫn cũ khi cần tạo lại database thủ công

| Trường kết nối quản trị | Giá trị |
|---|---|
| Host | `127.0.0.1` |
| Port | `55432` |
| Maintenance database | `postgres` |
| Username | `khub_owner` |
| Password | Giá trị `DB_PASSWORD` trong `.env` hiện tại |
| Database bạn cần tạo | `khub` |
| Owner khi tạo | `khub_owner` |

Sau khi tự tạo database, mở [SQL dành cho Query Tool](TAO-BANG-THU-CONG-PGADMIN.sql) và thực hiện theo mục 11. Kết quả dự kiến: migration `0034`, 85 bảng, 201 khóa ngoại, 0 tài khoản; đây là kỳ vọng, chưa phải kết quả chạy trên database mới.

`khub_app` là role API/worker giới hạn quyền. `khub_pgadmin_readonly` chỉ để xem dữ liệu sau khi cấp quyền, không dùng để tạo database. Role employee/owner/admin là quyền nghiệp vụ qua API, khác với các SQL role trên.

Kết nối pgAdmin cũ nếu báo database không tồn tại: Properties → Connection → Maintenance database đổi thành `postgres`. Để tự tạo database, dùng username `khub_owner` và mật khẩu mới từ `.env`. Không dùng master password pgAdmin làm mật khẩu PostgreSQL. Không gửi mật khẩu vào chat.

Bản sao lưu và bằng chứng cũ giữ nguyên tên để không làm sai lịch sử. Không restore dữ liệu cũ nếu muốn bắt đầu trống.
