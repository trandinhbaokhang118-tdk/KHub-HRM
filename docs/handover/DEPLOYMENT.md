# Triển khai và khôi phục

## Bài học 05/12/2026 — Đã push icon nhưng website vẫn hiện bản cũ

**Triệu chứng.** GitHub đã có thay đổi ở Danh sách nhân viên, nhưng tải lại `khub.io.vn/employees` vẫn thấy bộ icon cũ. Kiểm tra trên localhost không trả lời được người dùng đang nhìn thấy gì trên production.

| Chặng | Điều đã xảy ra | Bài học |
| --- | --- | --- |
| GitHub → VPS | VPS có `khub-release.timer` kiểm tra `main` khoảng mỗi phút và chỉ deploy khi checks thành công. Lần đầu chỉ xem thư mục runtime `/opt/khub` không có `.git` nên kết luận nhầm rằng không có tự động triển khai. Checkout của quy trình release nằm ở `/opt/khub-github`. | Xem log dịch vụ release và đối chiếu SHA trước khi kết luận VPS chưa nhận commit hoặc đổ lỗi cho cache. |
| GitHub Actions | Audit frontend phát hiện dependency có lỗ hổng. Database CI mới thiếu role `khub_app` khi migration cấp quyền. Sau khi qua khởi tạo, pytest phát hiện báo cáo admin còn dùng cột bộ phận đã bỏ, test đăng ký chủ cơ sở kỳ vọng lỗi trước OTP và test chấm công so sánh hai cách viết cùng một thời điểm UTC. | Đọc log của bước lỗi theo đúng SHA. Kiểm tra trên PostgreSQL sạch, sửa truy vấn thật và sửa test theo hợp đồng hiện hành. So sánh thời điểm đã parse thay vì chuỗi `Z` và `+00:00`. |
| Docker trên VPS | Run #42 xanh nhưng migration lỗi `No module named backend.app.migrate` vì user `khub` không đọc được source được copy từ checkout giới hạn quyền. Sau khi sửa backend, migration và API chạy được, nhưng Nginx không đọc được `security-headers.conf` mode `0600`, khiến website trả HTTP 502. | Docker build thành công chưa chứng minh tiến trình chạy được. Đặt quyền đọc file cần thiết ngay trong Dockerfile và kiểm tra bằng user mặc định của image. Với Nginx, kiểm cả file được `include` và gửi request qua proxy công khai. |

**Khắc phục đã xác nhận.** CI dùng bước migration của release để tạo role trước pytest. Backend image có quyền đọc source cho tiến trình `khub`. Hai Dockerfile frontend đặt quyền `0644` cho cấu hình Nginx. Khi website trả 502, chỉ dựng lại web từ image đã sửa quyền đọc để khôi phục phục vụ. Sau đó [GitHub Actions #44](https://github.com/trandinhbaokhang118-tdk/KHub-HRM/actions/runs/47381361818) xanh và VPS tự deploy commit `f0c8256`. `/api/health` trả `ok`, và file JavaScript của Danh sách nhân viên trên domain thật chứa thao tác mới cùng điều kiện ẩn dấu ba chấm theo role của dòng. Màn hình sau đăng nhập bằng tài khoản thật chưa được kiểm chứng trong lượt này.

### Trình tự kiểm tra khi sự cố tái diễn

1. **Chốt môi trường và commit.** Ghi URL người dùng đang mở, SHA trên `origin/main` và SHA đang phục vụ. Localhost chỉ dùng để tái hiện.
2. **Mở run ứng với đúng SHA.** Đọc lỗi chi tiết ở job đỏ để phân biệt lỗi khởi tạo DB, lỗi nghiệp vụ và cảnh báo. Dấu đỏ của các run cũ là lịch sử. Cảnh báo Node.js 20 xuất hiện trong sự cố này nhưng bước thất bại là `pytest`.
3. **Theo dõi release trên VPS.** Dùng các lệnh chỉ đọc dưới đây. `inactive` có thể là trạng thái bình thường của service chạy một lần. Kiểm tra log, kết quả và SHA trong cursor cùng nhau.

   ```bash
   systemctl list-timers khub-release.timer
   systemctl show khub-release.service -p ActiveState -p Result
   journalctl -u khub-release.service -n 40 --no-pager
   cat /var/lib/khub-release/cursor
   ```

4. **Nếu CI xanh nhưng release hỏng, kiểm image và container thực tế.** Dùng `docker compose ps` và log của dịch vụ lỗi. Với `ModuleNotFoundError` hoặc `Permission denied`, thử đọc đúng file bằng user mặc định trong image. Với 502, xem log Nginx và kiểm tra API qua domain sau khi xác định tình trạng từng container.
5. **Chốt bằng chứng trên domain thật.** Xác nhận cursor khớp SHA đã qua CI và `curl -fsS https://khub.io.vn/api/health` trả JSON trạng thái `ok`. Kiểm tra đúng trang tính năng. Với thay đổi theo role, kiểm tra sau đăng nhập bằng tài khoản được phép và báo rõ nếu mới chỉ kiểm được file JavaScript công khai.

Chi tiết sự cố và lệnh tái hiện nằm trong [sổ lỗi vận hành](../operations/ERROR-PLAYBOOK.md), các mục ERR-119, ERR-120 và ERR-148 đến ERR-150.

## Cập nhật04/12/2026

Vận hành Dockerlocal hiện hành theo [DOCKER-LOCAL.md](../operations/DOCKER-LOCAL.md): DB/roles/projectkhub và schema0065, có.env.dockerriêng. Các ghi chú05/10 và lệnh khởi tạo trong tài liệu này là baselinecho môi trườngmới, không dùng bootstrap/seed hoặc root.envnative để ghiđèDockerhiện hữu. Kết quảcleanstart/restorevàdomainVPS cóevidence trongSTATUS, không còn mặc định môi trườngDockerchưahoạtđộng. Lượt04/12chỉđồngbộlocal, khôngđổicấu hìnhVPS.

Gói Compose đã cấu hình; phải vượt qua clean-start trên máy Docker hoạt động trước vận hành. Ngày 05/10/2026 máy hiện tại lỗi Docker Inference manager, nên chưa có bằng chứng container chạy. Kiểm thử thực dùng PostgreSQL 17.11 native và server local.

## Chuẩn bị môi trường

1. Sao chép source, `.env.example` thành `.env` ngoài Git. Không sao chép `.run`, database demo, `.venv`, attachment hoặc password fixtures lên server.
2. Đặt `APP_ENV=production`, `APP_ORIGIN=https://domain-thuc`, `JWT_SECRET` random riêng, `DB_PASSWORD` owner riêng, `DB_APP_PASSWORD` runtime >=24 ký tự URL-safe và khác owner. Không dùng placeholder.
3. `WEB_PORT=8080`; web chỉ bind loopback. Reverse proxy trên host kết thúc TLS và proxy `127.0.0.1:8080`; không mở 5432/8000 ra Internet. Kiểm tra domain/HTTPS/certificate trước đăng nhập.
4. AI optional: `AI_BASE_URL` HTTPS server tin cậy có API `/chat/completions`, `AI_API_KEY`, `AI_MODEL`. Không lấy URL từ người dùng/end-user. Key chỉ backend. Thử adapter với provider thực trước đánh dấu online release.

5. Với schema0012–0013, cấu hình `MFA_ENCRYPTION_KEY` là khóa Fernet riêng, độc lập JWT_SECRET. Không đưa `.run/mfa.key` phát triển lên production. Backup khóa ở nơi hạn chế quyền cùng kế hoạch khôi phục; thiếu/sai khóa trả lỗi503 khi cần MFA, không bỏ qua MFA. Container phải nhận biến này; kiểm tra cấu hình thực trước bàn giao. Quy trình xoay khóa chưa được nghiệm thu.

6. Operator tạo admin đầu tiên bằng `python -m backend.app.admin_bootstrap`, nhập mật khẩu riêng theo prompt. Đăng nhập và thiết lập MFA trước quản trị doanh nghiệp; lưu backup codes riêng tư. Admin cấp owner inactive qua UI Doanh nghiệp; mã kích hoạt48giờ chỉ hiển thị khi cấp, owner tự đặt mật khẩu. Không seed tài khoản QA/demo lên production.

Phương án Render/AWS/Gemini hoặc VPS đang chờ người dùng chọn: xem `plans/20-PROVIDER-OPTIONS.md`. Compose chưa được chứng minh chạy sạch và chưa phải cấu hình Render có thể deploy nguyên trạng.

```bash
docker compose config --quiet
docker compose build --pull
docker compose up -d
docker compose ps
docker compose logs --tail=100 migrate api worker web
curl -f https://DOMAIN/api/health
docker compose exec api python -m backend.app.bootstrap
```

Bootstrap hỏi cơ sở, tên/login quản lý và password ẩn; từ chối database đã có branch. Không seed demo production. Sau bootstrap: đăng nhập, đổi password nếu cấp tạm, tạo skill, nhân viên, tuần, ca, khai báo rảnh bằng employee, tối ưu/apply/publish, đổi ca và kiểm tra báo cáo. Luồng E2E tương đương đã chạy native local; vẫn phải smoke trên hạ tầng đích.

Migration chạy one-shot trước API/worker. `backend.app.migrate` dùng owner tạo/đổi mật khẩu role `khub_app`, grant DML/usage, không cấp superuser/createdb/createrole hoặc DDL. Mỗi release chạy migration lại để grant bảng mới. API/worker nonroot, filesystem readonly, no-new-privileges và cap_drop ALL. DB volume persistent. Image pin version + manifest digest đã đối chiếu Docker registry (image-manifests.json); chưa build/scan OS packages. Nginx tag1.28.3-alpine không tồn tại, đã thay bằng1.30.4-alpine có manifest thật.

## TLS reverse proxy ví dụ

Proxy host do người vận hành cấu hình với certificate hợp lệ:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
}
```

Cấu hình listener 443 và certificate ở server host; redirect 80→443. HSTS chỉ bật khi HTTPS đã xác nhận. Nginx app có CSP, anti-frame, nosniff, referrer policy, cache static, body limit 1 MB và login IP rate limit. Nếu nhiều người chung NAT cần đo và điều chỉnh rate limit có kiểm chứng. Cookie production Secure/HttpOnly/Strict. API không trust proxy headers; auth limiter backend theo login bổ sung proxy limiter.

## Backup

Backup chứa dữ liệu nhân viên/session, lưu nơi hạn chế quyền, mã hóa và retention theo cơ sở. Không đưa dump vào Git.

```bash
docker compose exec -T db pg_dump -U khub -d khub -Fc > khub-backup.dump
```

Với Windows PowerShell cũ, tránh redirect binary có thể làm đổi encoding: dùng `pg_dump -f /tmp/khub.dump` trong container rồi `docker compose cp db:/tmp/khub.dump PATH`. Backup ngày 05/10 đã thử bằng pg_dump native và restore DB riêng ở schema0003:13employees/63active assignments/1template. Không suy ra container restore pass từ native test.

## Restore rehearsal / rollback

07/10: schema0016 native dump/restore DBmới khớp cả công/đơn giá/payroll/payments; kiểm tra runtimekhub_app đọc bảng mới và khôngCREATEpublic. Xem `docs/verification/WORK-PAYROLL-2026-10-07.md`. Khi nâng cấp0014–0016, migration tạo exclusion và triggers immutable/paymentguard; migration dùng tài khoản DDL, API/worker vẫn runtime DML. Chưa thay thế clean-start/scan/restore trên Docker hoặc hosting đích.

07/10: restore native schema0009 vàoDBriêng đã khớp counts các bảng mới (grant/leave/tasks) và13employees/63active assignments. Xem `docs/verification/HRM-2026-10-07.md`. Đây chưa phải chứng nhận restore container/production.

Restore vào DB/server riêng, không ghi đè production đang chạy:

```bash
createdb -U OWNER khub_restore
pg_restore -U OWNER -d khub_restore --no-owner --exit-on-error khub-backup.dump
```

Kiểm tra row counts, migration, login, lịch active, history và reports; provision runtime grants sau restore. Chỉ chuyển traffic khi đã smoke và có backup mới. Rollback code dùng image cũ tương thích schema; không chạy downgrade phá dữ liệu. Migration 0001 cố ý không có destructive downgrade. Nếu cần rollback schema, phục hồi backup trên database khác rồi chuyển có kiểm soát. Không dùng `docker compose down -v` cho production.

## Theo dõi và release gate

API health kiểm tra DB và alembic table; chưa giám sát worker SLA. Theo dõi job queued/running age, retries/failed/stale, disk/DB connections, 5xx, latency, provider quota và backup age. Log không ghi JWT/password/body. Thiết lập log retention/rotation và alert ở hosting đích. Xác nhận RPO/RTO, policy giờ/nghỉ, số concurrent users bằng người vận hành; hiện chưa có SLA đo được.

Gate bắt buộc trước public: clean Compose pass; scan images; HTTPS origin/cookie/CSP pass; production backup/restore rehearsal; real AI smoke nếu bật; review policy với cơ sở; kiểm tra UI trực quan desktop/mobile và UAT. CI config đã có nhưng chưa chạy trên remote vì chưa có repository/hosting được chỉ định.
