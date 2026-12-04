# KHub Docker local —04/12/2026

Runtime local đã chuyển hoàn toàn sang projectkhub/databasekhub/roleskhub_owner,khub_app/schema0065. Volume activekhub_khub_db. HaiAPI/worker/Redis/DB/nginx cùngorigin http://localhost:8080. Không dùng credential PostgreSQLnative trong.env để ghi lên Docker và không đổi cấu hình VPS.

## Lệnh vận hành

```powershell
./scripts/docker-local.ps1 ps
./scripts/docker-local.ps1 up -d --no-build
./scripts/docker-local.ps1 logs --tail=50 api worker web
```

Wrapper chọn `.env.docker` và `compose.local.yaml`; chúng truyền credential riêng vào container. `.env.docker` nằm trong Gitignore và Dockerignore, không đưa vào chat/Git hoặc bản bàn giao. Không gọi `docker compose up` thiếu cấu hình local: file.env là cấu hình PostgreSQLnative riêng, có thể khác mật khẩu Docker.

## Build phiên bản mới

```powershell
./scripts/docker-local.ps1 build api worker migrate
.venv/Scripts/python.exe scripts/seal-frontend-build.py --build
./scripts/docker-local.ps1 build web
./scripts/docker-local.ps1 up -d --no-build
```

Frontendlocal đóng gói dist host đãbuild bằng Dockerfile.prebuilt để tránh BuildKit/VMmemoryfailure; seal script kiểm source không đổi trong quá trìnhbuild. Backendbuild chứa sourcehiện tại, không có thay đổi mãRAG trong lượt đồngbộ. Xem STATUS cho trạng thái model, không suy raAIhoạt động chỉ vì endpointđãđónggói.

## Dữ liệu và khôi phục

Trước đổiDB/role, pg_dumpcustom và catalog đãgiữ `.run/khub-sync-20261204-120036/database.dump`, kèmhash trong result.json. Bảnbackupđãrestore vàoDBriêngkhub_pre_sync_check; so hashID/login/passwordhashcủausers khớp, không in thông tin tài khoản. 42bảngtrước migration không giảm sốdòng. Mật khẩu tài khoản ứng dụng giữ nguyên. Phiên đăng nhập cũ có thể cần đăng nhập lại do namespaceJWT/cookie đã đổi từ bảncũ.

`camoc_camoc_db` chỉ là volumebackup offline giữnguyên đểrollback, không còn là dữ liệu runtimeactive. Không xóa hoặc đổi tên tài liệu/bằngchứng/backup lịch sử chỉ để xóa chuỗi cũ. Không chạy down -v hoặc restoređèkhub. Networkcamoc_default và tagimagecamoc đãgỡ sau kiểm tra không còn sửdụng.

Khôi phục phải dùng DBmới và credentialriêng; bảnbackupcũ chứa schema0016 nên cần migrate trên bảnkhôi phục trước phục vụ APIhiện tại. DBcheck không phải runtime; không khởi chạy worker trên đó.
