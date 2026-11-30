-- Demo read-only: connect to database khub in pgAdmin Query Tool.
SELECT current_database(), current_user;
SELECT version_num FROM public.alembic_version;
SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;
SELECT name, demo, active FROM public.branches;
SELECT login, name, role, active FROM public.users ORDER BY role;
SELECT code, name, employment_status FROM public.employees;
SELECT b.name AS branch, u.login AS owner FROM public.branch_ownerships o JOIN public.branches b ON b.id=o.branch_id JOIN public.users u ON u.id=o.user_id;
SELECT action, created_at FROM public.audit ORDER BY created_at DESC LIMIT 20;
SELECT count(*) AS foreign_keys FROM information_schema.table_constraints WHERE constraint_schema='public' AND constraint_type='FOREIGN KEY';
