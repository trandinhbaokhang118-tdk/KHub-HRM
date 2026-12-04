# Đổi nhóm Docker local sang KHub —04/12/2026

**Cập nhật tiếp theo cùng ngày:** đã hoàn tất đổi database/roles và nâng runtime lên schema0065 theo yêu cầu “đổi hết”. Cấu hình tạm `.run/.../compose.runtime.json` bên dưới chỉ ghi lại bước chuyển project, không còn là lệnh vận hành hiện hành. Dùng [DOCKER-LOCAL.md](DOCKER-LOCAL.md) và `scripts/docker-local.ps1`. Database/role active hiện là khub/khub_owner/khub_app, mọi source runtime đã đồng bộ; volumecũ chỉ giữ backup.

Đã chuyển Compose project `camoc`→`khub`, retag cùng image hiện hữu sang khub-api/worker/web/migrate. Giữ nguyên phiên bản code và biến môi trường đang chạy; không deploy RAG hoặc các thay đổi source đang được chỉnh sửa.

Backup custom PostgreSQL và pg_restore --list đã kiểm tra tại `.run/docker-rename-20261204-115532/database.dump`. Inspect cũ và cấu hình runtime chứa credential ở cùng thư mục ignored, không đưa lên Git. Dừng container cũ trước sao chép volume PostgreSQL `camoc_camoc_db`→`khub_khub_db`; đối chiếu số dòng từng bảng public trước/sau đạt. Volume cũ giữ nguyên để phục hồi. Container cũ được gỡ sau khi DB/Redis/2API mới healthy. Worker mới chạy; web/migrate giữ Created, không tự chạy migration hoặc mở frontend vốn chưa chạy trước lượt đổi tên.

## Cấu hình vận hành hiện tại

```powershell
docker compose -p khub -f .run/docker-rename-20261204-115532/compose.runtime.json ps
```

Nhóm project và tài nguyên active đã tên khub. Database/role nội bộ vẫn là legacy `camoc`, vì runtime đang dùng image/config cũ, chưa migrate sang contract source hiện hành. Không dùng `docker compose up` từ compose.yaml hiện tại để nâng cấp runtime này khi chưa chuẩn bị chuyển DB/roles/credentials/migrations; root source dùng database khub và có thể không tương thích cluster cũ. Cấu hình runtime ignored ở trên mới là cấu hình đúng cho lượt đổi tên bảo toàn phiên bản. Không xóa volume cũ hoặc chạy down -v.

## Rà soát ngoài RAG

- Source runtime/config kiểm tra backend/frontend/infra/scripts/.env.example không còn namespace camoc, ngoại trừ công cụ migration một lần được giữ trong .run và bằng chứng lịch sử.
- compose.yaml có name khub; compose.dev chỉ mở cổng DB, không override project. Tên cũ xuất phát nhãn container đã tạo từ trước, không phải name mới bị bỏ qua.
- IMPLEMENTATION.md đã sửa mô tả sai mộtcơsở/hairole/khôngRedis/chưacóattendancepayroll. ERD/class trong tài liệu vẫn chỉ lõi, cần hoàn thiện toàn bộ schema nếu dùng làm hồ sơ cuối.
- Source hiện tại có nhiều thay đổi của các task khác; không trộn hoặc phát hành chúng trong lượt đổi tên. Không chứng nhận mọi module đồng bộ giữa source và runtime.
- Chưa chạy toàn suite/test/build mới vì đây là đổi tài nguyên bằng cùng image; dùng health và đối chiếu DB cho tác động thực. Kết quả35tests và cleanrelease trước đó là evidence phiên bản trước, không tự chứng nhận mọi thay đổi mới đang trong worktree.

ERR-143: compose create không nhận --no-deps, đã tiếp từ checkpoint bằng create chuẩn. Redis healthcheck được escape `$` thành `$$` trong Compose generated để giữ shell runtime, xác nhận healthy sau recreate; credential không in log. Rollback cần dừng nhómkhub rồi tạo lại runtime từ original-inspect/volume cũ đã lưu, không ghi đồng thời hai PostgreSQL lên cùng volume.
