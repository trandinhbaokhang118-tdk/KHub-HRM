# KHub — quản lý nhân viên và lịch làm việc F&B

## Trạng thái và Docker local —04/12/2026

Runtime Docker local đã đồng bộ project/database/roles KHub, schema0065. Mở http://localhost:8080. Dùng `./scripts/docker-local.ps1 ps` hoặc `up -d --no-build`; wrapper chọn `.env.docker` riêng và `compose.local.yaml`, giữ `.env` PostgreSQLnative. Hướng dẫn mới ở [Dockerlocal](docs/operations/DOCKER-LOCAL.md), trạng thái kiểm chứng ở plans/STATUS.md. Những mục checkpoint05–07/10 bên dưới là lịch sử, không phải phiên bản/schema hiện hành; moduleHRM hiện tại xem STATUS.



## HRM nhiều cơ sở — cập nhật 07/10



Migration hiện tại0009. Ba role employee/owner/admin; owner giao/thu hồi quyền quản lý từng cơ sở cho employee. Có nghỉ phép/quota/phê duyệt và tích hợp nghỉ đã duyệt vào lịch; QR đăng ký đúng cơ sở/tuần; giao việc/checklist/gửi kiểm tra/duyệt/trả lại/lịch sử. Dữ liệu lưu PostgreSQL thật. Xem `plans/STATUS.md` và `docs/verification/HRM-2026-10-07.md` để phân biệt đã kiểm chứng local với production.



Chấm công WebAuthn/vị trí/face/liveness, lương/thanh toán/incident và các phần HRM mở rộng còn thiếu; chưa deploy production. Đặt món/POS tách khỏi phạm vi thực thi HRM này. Các checkpoint lịch sử bên dưới không thay thế trạng thái mới.



## Cập nhật nhiều cơ sở 06/10



Hiện có ba vai trò employee/owner/admin và migration0005. Mục Cơ sở cho phép thêm/sửa/chọn cơ sở thuộc sở hữu, dữ liệu nghiệp vụ theo scope. Mô tả một cơ sở/hai vai trò dưới đây là checkpoint trước mở rộng. Chấm công Face ID/vị trí, lương và thiệt hại đang thiết kế, chưa triển khai; rule ở docs/architecture/ROLE-RULES.md và plan14.





Ứng dụng một cơ sở, hai vai trò: quản lý và nhân viên. Stack: React 19/Vite/Tailwind, FastAPI, PostgreSQL/SQLAlchemy, OR-Tools, JWT/RBAC và Docker. AI API xếp thứ tự ứng viên đã hợp lệ; thiếu key hoặc lỗi provider có fallback ghi nhãn. RAG chưa bật.



## Mã nguồn và tài liệu



- [Sổ lỗi và hướng dẫn sửa nhanh](docs/operations/ERROR-PLAYBOOK.md): tra cứu trước khi xử lý lỗi; cập nhật khi gặp lỗi trong tính năng mới.



- `PROJECT_PROMPT.md`: prompt người dùng đã điền theo đề tài và workflow.

- `PROJECT_PLAN.md`, `plans/STATUS.md`: trạng thái thật và phần còn thiếu.

- `backend/app`: auth, API, nghiệp vụ, AI adapter, solver, worker, bootstrap.

- `backend/migrations`: schema versioned; không tự tạo bảng trong app startup.

- `frontend/src`: UI desktop/mobile, motion CSS và giảm chuyển động.

- `docs/architecture/IMPLEMENTATION.md`: sơ đồ và ADR.

- `docs/handover/DEPLOYMENT.md`: Docker, HTTPS, backup/restore, rollback.

- `docs/handover/USER_GUIDE.md`: quy trình hai vai trò.

- `docs/verification/VERIFICATION.md`: bằng chứng, benchmark và giới hạn release.



README.md ban đầu của người dùng và tài liệu Word/PDF/RAG được giữ nguyên.



## Chạy development



Yêu cầu Python 3.12, Node 22, PostgreSQL 17. Tạo database `khub` trước. Dùng PostgreSQL thật, không SQLite cho tests.



```powershell

Copy-Item .env.example .env

python -m venv .venv

.venv\Scripts\python -m pip install -r backend/requirements.lock -r backend/requirements-dev.txt

```



Điền `.env`: JWT_SECRET random ít nhất 32 ký tự, DATABASE_URL và mật khẩu DB thật. Có thể tạo secret bằng `python -c "import secrets; print(secrets.token_urlsafe(48))"`; lưu riêng, không commit. Mật khẩu DB Compose dùng chữ/số/-/_ để URL không cần escape.



```powershell

# DATABASE_URL dùng khub_app; MIGRATION_DATABASE_URL riêng dùng role có DDL.

# Terminal API: migration dùng URL riêng, API chỉ nhận URL runtime.

.\scripts\run-local.ps1 -Migrate

# Terminal frontend

cd frontend

npm ci

npm run dev

```



Worker cần môi trường giống API, chạy ở terminal riêng sau khi nạp `.env` (cách nạp giống `scripts/run-local.ps1`):



```powershell

.venv\Scripts\python -m backend.app.worker

# Database mới: tạo quản lý thực, hỏi mật khẩu ẩn

.venv\Scripts\python -m backend.app.bootstrap

```



Mở [ứng dụng local](http://localhost:5173). API health `http://127.0.0.1:8000/api/health`, docs development `http://127.0.0.1:8000/api/docs`. Development proxy Vite trỏ API 127.0.0.1:8000; production Nginx cùng origin.



Demo chỉ tạo bằng lệnh rõ ràng trên DB trống: đặt `DEMO_PASSWORD` >=12 ký tự rồi `python -m backend.app.seed`. Accounts mới: `manager@khub.local`, `nv01@khub.local` đến `nv12@khub.local`. Database demo đã seed trước ngày 14/10 vẫn giữ login cũ để không khóa tài khoản. Mật khẩu là biến đã cung cấp, không hardcode credential production. Seed không chạy tự động; giao diện demo có banner. Không dùng database demo cho vận hành thật.



## Checks



Để chạy bộ PostgreSQL từ Terminal có kết nối được local backend:



```powershell

cd D:\KLTN

.\scripts\verify-postgres.ps1

```



Script kiểm tra `/api/health`, xác minh database kiểm thử riêng có tên kết thúc `_test`, rồi chạy `backend/tests`. Đặt `TEST_DATABASE_URL` trong environment hoặc `.env` local, ví dụ database `khub_test` ở cổng55432. Chỉ biến test này được đọc khi environment chưa đặt; không dùng `DATABASE_URL` vận hành. Thiếu cấu hình sẽ dừng, không dùng mật khẩu mặc định. Fixtures dọn dữ liệu trong testDB; script không tạo database hoặc thay database vận hành. Không chạy đồng thời các bộ test cùng database.



Kết quả nằm trong `test-results/postgres-<timestamp>-<pid>/result.json` và `pytest.xml` khi pytest đã chạy. `blocked_health`/`blocked_test_database` nghĩa là chưa chạy assertions; exit0 của pytest vẫn cần đối chiếu mục skipped trong JUnit. `-ValidateOnly` chỉ kiểm tra cấu hình, không kết nối và không chạy test.



```powershell

# TEST_DATABASE_URL phải trỏ database riêng có tên kết thúc _test.

# Test suite TRUNCATE database này; tuyệt đối không trỏ DB vận hành.

.venv\Scripts\python -m pytest backend/tests -q

.venv\Scripts\ruff check backend

cd frontend

npm run typecheck

npm run lint

npm test

npm run build

npm audit

```



Backend audit: cài `pip-audit` rồi `pip-audit -r backend/requirements.lock`. Benchmark từ root: `python scripts/benchmark.py`; output `docs/verification/benchmark.json`, dữ liệu mô phỏng, không phải khảo sát thực tế.



Browser E2E dùng Tabbit đã cài và tab demo quan sát được. Đặt `E2E_LOGIN`, `E2E_PASSWORD`, `E2E_TAB`, optional `E2E_URL`, chạy `node scripts/e2e.mjs manager-workflow` từ root. Luồng này ghi lịch thật vào **fixture demo đang chọn**, cần seed mới để chạy lại. Receipt lưu `test-results` (ignored). Employee workflow, template và ba bước đổi ca có scripts riêng. Không chạy E2E trên dữ liệu production. CI hiện chạy API/PG, frontend checks và Docker build; chưa tự động chạy UI E2E qua Tabbit trên GitHub runner.



## Giới hạn được công bố



Giờ thống kê là giờ phân công, chưa phải giờ làm thực tế. Policy demo cần quản lý xác nhận trước dùng thật. Chưa có deploy public, smoke AI provider thật, image vulnerability scan hoặc xác nhận clean Docker startup trên máy này. Xem gate release trong tài liệu kiểm chứng; không diễn giải việc build frontend thành chứng nhận production.



## Chạy dev với terminal riêng (Windows)

Từ `D:\KLTN`, chạy `.\dev.cmd` hoặc `.\dev.ps1`. Mỗi lần chạy sẽ thay thế Backend/Frontend/Worker đã xác minh thuộc workspace và mở cửa sổ PowerShell riêng: `KHub - Backend`, `KHub - Frontend`, `KHub - Worker`, `KHub - Database`. Dịch vụ ngoài workspace chiếm cổng8000/5173 sẽ làm lệnh dừng và báo PID, không tự tắt process đó. Frontend lắng nghe LAN như luồng dev điện thoại hiện tại.

Ctrl+C trong từng cửa sổ dừng dịch vụ tương ứng. Cửa sổ Database chỉ theo dõi log cluster PostgreSQL hiện có; đóng cửa sổ không tắt database. Dev không tự chạy migration. Khi cần migration, dừng Backend trước khi chạy `.\scripts\run-local.ps1 -Migrate` để tránh trùng cổng; sau đó Ctrl+C và chạy dev để trở lại bố cục terminal riêng.
