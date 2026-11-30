# Cấu trúc file triển khai

Hiện workspace chứa tài liệu nguồn và bộ plan; cây dưới đây là **cấu trúc đề xuất khi viết mã**, không phải file đã có. Giữ nguyên Word/PDF/RAG. Chọn tên package theo domain, không chia layer thành hàng chục file nhỏ không cần thiết.

```text
D:/KLTN/
├── AGENTS.md
├── plans/                         Bộ kế hoạch hiện tại
├── .agents/skills/karpathy-thesis-planning/SKILL.md
├── frontend/
│   ├── package.json               Script dev, lint, typecheck, test, build
│   ├── src/
│   │   ├── app/                   Routes, providers, authenticated layout
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── employees/
│   │   │   ├── availability/
│   │   │   ├── shifts/
│   │   │   ├── schedules/         Grid, preview, candidate drawer
│   │   │   ├── swaps/
│   │   │   ├── reports/
│   │   │   └── knowledge/         Chỉ tạo nếu cổng RAG đạt
│   │   ├── components/ui/         Form, table, modal, status, empty state
│   │   ├── lib/                   API client, date/time, query keys
│   │   └── types/                 Types từ OpenAPI
│   └── tests/                     Unit thiết yếu, integration UI
├── backend/
│   ├── pyproject.toml             Dependencies pin/lock, pytest config
│   ├── app/
│   │   ├── main.py
│   │   ├── core/                  Config, security, database, errors
│   │   ├── modules/               Mỗi module có router/schema/service/query
│   │   ├── domain/                Eligibility, overlap, rest, hours, policy
│   │   ├── optimizer/             Snapshot, CP-SAT model, diagnostic, metrics
│   │   ├── integrations/ai/       Interface, provider, fallback, validation
│   │   └── worker.py              Claim/lease/run job
│   ├── migrations/                Alembic revisions
│   └── tests/                     Unit domain, API, PostgreSQL integration
├── tests/e2e/                     Hai vai trò và workflow quan trọng
├── benchmarks/
│   ├── datasets/                  JSON/CSV giả danh + metadata + seed
│   ├── scheduling/                Greedy, solver runner, independent validator
│   ├── ai/                        Rubric, shortlist, results
│   └── results/                   CSV/JSON raw và bảng tổng hợp
├── docs/
│   ├── research/                  Biên bản, assumptions, survey
│   ├── diagrams/                  use-case, sequence, class, ERD
│   ├── adr/                       Quyết định kiến trúc
│   ├── ux/                        Wireframe, tokens, usability notes
│   ├── thesis/                    Dàn ý, chương, số liệu, nguồn
│   └── handover/                  Setup, user guide, demo script
├── infra/                         Dockerfiles, proxy config
├── scripts/                       Seed, backup/restore, benchmark entrypoints
├── compose.yaml
├── .env.example                   Tên biến và giá trị giả, không có key thật
├── .gitignore
└── README.md                      Khi có mã: cách chạy chính xác
```

## Quy ước và dependencies

Frontend TypeScript, React Router, một thư viện server-state như TanStack Query; form/schema chọn sau prototype, ưu tiên ít dependencies. TailwindCSS đúng yêu cầu. Backend FastAPI, SQLAlchemy, Alembic, PostgreSQL driver, OR-Tools, thư viện JWT/hash thích hợp. Dùng lockfile và pin image; phiên bản chốt sau kiểm tra tương thích ở T01, không trộn API của các major version.

Tên Python `snake_case`, component `PascalCase`, module theo domain. Không đặt business rule trong React components hoặc router. Dùng shared validation nhưng có independent validator trong benchmark để tránh tự kiểm chứng cùng một bug. Frontend date formatter tập trung để không lệch timezone.

## Hợp đồng chạy dự kiến

T01 tạo và chứng minh các lệnh sau thực sự hoạt động, rồi cập nhật README với lệnh chính xác: Docker Compose build/up, Alembic upgrade head, seed demo; frontend lint/typecheck/test/build; backend pytest; e2e; benchmark. Hiện chưa có `package.json`, vì vậy không chạy những lệnh này và tuyên bố đã pass.

Seed deterministic gồm tài khoản demo hai vai trò, 20 người, 4 kỹ năng, tuần 21 ca, một ca thiếu và một case swap. Chỉ tài khoản demo giả; password seed cấu hình không dùng cho production. Dataset benchmark tách seed demo UI và dữ liệu đánh giá holdout.

## Quản lý thay đổi

Mỗi task là một thay đổi review được, gồm code + migration/types liên quan + verification evidence + tài liệu affected. Không commit secrets/log nhạy cảm, cache package, DB dump dữ liệu thật hoặc thư mục output lớn. Không sửa tài liệu nguồn để “khớp” implementation; cập nhật plan/ADR minh bạch nếu scope thay đổi.
