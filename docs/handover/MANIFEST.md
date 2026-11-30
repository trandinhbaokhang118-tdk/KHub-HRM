# Danh mục bàn giao ứng dụng

Source: backend/, frontend/src/, frontend/package.json + package-lock.json, scripts/, infra/, compose*.yaml, .env.example, .dockerignore, .github/workflows/check.yml.

Database: backend/migrations/, alembic.ini, requirements.lock. Dump demo/local ở .run là ignored và chứa session; không đưa vào package public. Sản phẩm thực cần bootstrap trên DB mới. Tạo backup vận hành theo DEPLOYMENT.md và giữ riêng hạn chế quyền.

Tài liệu: APP_README.md, PROJECT_PROMPT.md, PROJECT_PLAN.md, AGENTS.md, plans/, docs/architecture/, docs/ux/, docs/handover/, docs/verification/. Các tài liệu nguồn Word/PDF/ảnh RAG giữ nguyên; không coi là nội dung app đã ingest.

Kiểm thử: backend/tests/, frontend/src/time.test.ts và api.test.ts, tests/e2e/, scripts/e2e.mjs, scripts/benchmark.py, scripts/benchmark-api.py, scripts/independent_validator.py. Raw receipt local ở test-results ignored; summary không có token ở docs/verification/e2e-results.json.

Không đóng gói: .env, .venv, node_modules, .run, database passwords, provider keys, session tokens hoặc browser profile. Dist có thể build lại bằng npm ci/npm run build; image digest được ghi sau build/scan thực.

Chưa bàn giao: public URL, image đã scan/clean-start, báo cáo khóa luận/slide hoàn chỉnh, bản ghi demo, khảo sát/UAT và AI quality evaluation thật. Không ghi các mục này là đã hoàn thành chỉ vì có plan.
