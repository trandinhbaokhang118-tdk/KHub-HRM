# KHub VPS preview — 03/12/2026

## Target and isolation
Ubuntu 24.04, 3 vCPU, 6 GB RAM, 80 GB disk. Root directory `/opt/khub`; Compose project `khub`; dedicated PostgreSQL volume. No local database, development `.env`, MFA key or fixture accounts were uploaded.

Source archive: 430 allowlisted files, SHA256 `b63b17568d6497b114b88a90ced52ff2bc5648964136b0c6beae1af3977eaedc`. Includes current working-tree changes and migrations; not a clean Git commit release.

## Preview configuration
Server-only `.env` generated with separate owner/runtime passwords, Redis/JWT secrets and a Fernet key. Never print or commit it. `APP_ENV=production`, `APP_ORIGIN=https://localhost:8443`. SMTP, AI, Google, AWS and native push are not configured. No public registration email delivery has been verified.

Server-only `compose.override.yaml` mounts `infra/nginx.preview.conf` and a 30-day localhost self-signed certificate. HTTPS listens at `127.0.0.1:8443`; original web HTTP remains at `127.0.0.1:8080`. Neither is published to the public interface. API, database and Redis have no published host ports. No firewall or SSH server settings changed.

From Windows PowerShell, keep the following running to access the preview:

```powershell
ssh -N -L 8443:127.0.0.1:8443 root@180.93.61.231
```

Open `https://localhost:8443`. Temporary certificate is self-signed: certificate trust must be handled for this localhost preview only. This is not domain/public HTTPS acceptance or real-device camera acceptance.

Create the first admin interactively on the VPS (operator chooses password; never paste it in chat):

```bash
cd /opt/khub
docker compose exec api python -m backend.app.admin_bootstrap
```

Do not seed demo data. Follow MFA setup in the app. Empty database starts with no admin.

## Operations
```bash
cd /opt/khub
docker compose ps
docker compose logs --tail=100 migrate api worker web
curl --fail --insecure https://localhost:8443/api/health
```

Logs for initial setup are `/opt/khub/build.log`, `start.log` and `deploy.log`. Never run `docker compose down -v`. Back up database and `.env`/Fernet key into separate restricted encrypted storage before real use. A local volume is not a backup. Offsite backups, restore rehearsal, image scan and monitoring are not yet configured or verified.

## Public release gates
Before adding a domain: review ERR-119 dependencies, run image scans and full target smoke. Configure DNS, a valid TLS certificate, APP_ORIGIN/ALLOWED_HOSTS, trusted proxy headers/client IP, SMTP and backup/restore. Remove preview certificate/config in a controlled change while preserving `.env` and DB volume. Do not reset secrets for an existing database.

## Verification
SSH authenticated; Docker Compose configuration accepted; backend compileall succeeded. Remote image build and service checks pending at initial writing. Final results are appended below.

Final infrastructure checks: web Docker build succeeded (282.6 seconds build stage, chunk-size warning); Compose up succeeded. Migration0062 exit0; API replicas, DB and Redis healthy; worker and web running. nginx -t passed; HTTPS /api/health returned status ok/version1.0.0 and /login HTTP200. Host sockets confirm web bound only to127.0.0.1:8080/8443; onlySSH public. Admin has not been created; no account credentials have been generated or printed. Remote build is authoritative; local early build session result was lost and is not claimed as pass.

## Admin MFA preview exception — explicit request 03/12
Operator requested temporary admin MFA pause. `ADMIN_MFA_TEMPORARILY_DISABLED=true` on this VPS skips admin login/access MFA requirements only. Password, active account, JWT/session validation and RBAC remain. Existing MFA secrets and verified flags are retained unchanged. Owner/employee MFA is unaffected. Enrollment/recovery-specific safeguards remain; no recovery code/secret is printed. To restore: set flag false in server .env, then docker compose up -d --force-recreate api worker. Default example false. This exception supersedes the earlier unconditional production-MFA statement for this explicitly requested preview only.

## Domain connected 03/12/2026
Public A records khub.io.vn/www.khub.io.vn confirmed by Google and Cloudflare at180.93.61.231. Installed official Caddy package, systemd service; /etc/caddy/Caddyfile proxies khub.io.vn to127.0.0.1:8080 and redirects www to canonical origin. ACME Let’s Encrypt valid certificates issued for both. APP_ORIGIN=https://khub.io.vn; ALLOWED_HOSTS includes canonical/www and loopbackhealth. Existing secrets, data, MFApause retained. Server config backup created in root-only config-backup timestamp directory before mutation.

Nginx trusts forwarded client IP only from Docker host gateway172.30.0.1/32 (hostCaddy via loopbackpublishedport); X-Forwarded-Proto=https. App remains private behind Caddy; DBRedisAPI not published. Nginx and Caddy config validation pass, backend recreated healthy, HTTP308->HTTPS and www301->canonical, /login200 and /api/healthok via real TLS validation (no insecure flag). Public access configured; does not mean full production release gates passed. ERR119 dependencies, SMTP/AI/provider smoke, offsite backup/restore and monitoring remain outstanding. Admin MFA remains temporarily disabled at explicit user request.

## Google OAuth —03/12/2026
Operator saved Google client HTTPSorigin/callback. Server GOOGLE_CLIENT_ID/SECRET provisioned from matching local client via SSH, root-only env backup retained; no credential output. API replicas/worker recreated; APIhealthy. Public status configured:true, redirect_uri=https://khub.io.vn/api/v1/auth/google/callback. Real provider authorization smoke: PKCE S256, scope openid email, flow cookie present; Google sign-in HTTP200 without redirect_uri_mismatch or OAuth error. This does not certify identity linking/token exchange/login completion. First password-login to KHub then link Google under account settings; unmatched Google identities cannot auto-create users or grant roles.


## Chuyển dữ liệu local lên VPS —03/12/2026
Theo yêu cầu trực tiếp người dùng, đã xuất local PostgreSQL bằng pg_dump custom/no-owner/no-acl, chuyển SSH, khôi phục database staging khub_import_20261203 bằng pg_restore --exit-on-error. Đối chiếu108bảng khớp số dòng, schema0062;9users/17employees/2branches. Không sửa database local. Source dump438351bytes ở .run/deploy/local-20261203.dump (Gitignored).

VPS có1user trước chuyển; backup custom và kiểm tra pg_restore --list thành công: /opt/khub/backups/before-local-import-20261203.dump. Sau dừng api/worker tạo thêm final-before-cutover-20261203.dump. Database cũ được đổi tên khub_before_import_20261203, staging đổi thành khub; không drop database/volume. Website hiện dùng tài khoản và dữ liệu local; tài khoản chỉ có ở VPS cũ nằm trong DB dự phòng, không hợp nhất tự động.

Giữ JWT/Google/provider secrets và MFAkey VPS. Kiểm staging xác nhận0user có MFAsecret/pending; kiểm tra key source chỉ nội bộ không in giá trị. Ba Googleflow local được đánh dấu hết hạn vì khác origin/JWT; không đổi identity/link Google. Khóa nguồn tạm được xóa sau hoàn tất. Giữ bản dump trong thư mục root700/file600.

Sau cutover: runtime khub_app đọc108tables,9users/17employees/2branches; rolsuperfalse/schemaCREATEfalse.2APIhealthy/DBRedishealthy/workerup; public HTTPS /api/health200 statusok, /app200. Không dùng mật khẩu thật để nghiệmthu login, chưa xác nhận thao tác người dùng sau đăng nhập. Backup ngoài VPS và lịch tự động chưa thiết lập.

Rollback nếu cần: dừng api/worker, lưu DB hiện tại, đổi tên khub sang tên dự phòng mới và khub_before_import_20261203 về khub qua kết nối postgres sau ngắt connection, khởi động api/worker và kiểm health. Không chạy drop/down-v; dữ liệu mới sau cutover cần xem xét trước rollback.

## Subscription checkout deployment —03/12/2026
Deployed scoped subscription module/migration0063/models/router, Subscription UI/catalog and two SePay form-action hosts. Backup /opt/khub/backups/subscription-20261203-220652/source.tar.gz + database.dump (464935bytes, restricted). Buildapiweb + migrationimage/run succeeded; schema0063/orders0; API replicas healthy; nginx-t/HTTPShealth200. Public POST /api/v1/payments/sepay/ipn with empty JSON returns503 unconfigured, not404. Credentials all absent; sandbox default/readyfalse, payments not enabled. User has only sandbox. LIVE merchant/key + matched IPN secret and actual provider verification pending. No paid order created. No LifeSync configuration changed.
