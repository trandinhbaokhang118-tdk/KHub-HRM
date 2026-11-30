-- KHub: chi doc. Chay trong Query Tool cua connection KHub - Database chi doc.
BEGIN READ ONLY;

SELECT current_database() AS database_name,
       current_user AS sql_role,
       current_setting('transaction_read_only') AS read_only,
       current_setting('TimeZone') AS timezone;

SELECT version_num AS migration_head FROM public.alembic_version;

-- Quyen ung dung: khong doc email, password_hash, MFA secret hoac session token.
SELECT role, count(*) AS account_count
FROM khub_review.account_roles
GROUP BY role ORDER BY role;

SELECT active, count(*) AS branch_grants
FROM public.branch_managements
GROUP BY active ORDER BY active;

SELECT 'ownerships' AS relation, count(*) FROM public.branch_ownerships
UNION ALL
SELECT 'employee_accounts', count(*) FROM public.employees WHERE user_id IS NOT NULL;

-- Danh sach bang va cot: chi metadata, khong lay du lieu nhan vien.
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- Danh sach khoa ngoai thuc te, bao gom bang auth chi o muc metadata.
SELECT con.conname AS constraint_name,
       source.relname AS source_table,
       target.relname AS target_table,
       pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con
JOIN pg_class source ON source.oid = con.conrelid
JOIN pg_namespace ns ON ns.oid = source.relnamespace
JOIN pg_class target ON target.oid = con.confrelid
WHERE con.contype = 'f' AND ns.nspname = 'public'
ORDER BY source.relname, con.conname;

-- FK phan loai phai dung loai va co so.
SELECT count(*) AS invalid_catalog_references
FROM public.employees e
LEFT JOIN public.catalog_entries p ON p.id = e.position_id
LEFT JOIN public.catalog_entries l ON l.id = e.level_id
LEFT JOIN public.catalog_entries a ON a.id = e.area_id
WHERE (e.position_id IS NOT NULL AND (p.kind <> 'position' OR p.branch_id <> e.branch_id))
   OR (e.level_id IS NOT NULL AND (l.kind <> 'level' OR l.branch_id <> e.branch_id))
   OR (e.area_id IS NOT NULL AND (a.kind <> 'area' OR a.branch_id <> e.branch_id));

SELECT has_table_privilege(current_user, 'public.employees', 'SELECT') AS can_read_business,
       has_table_privilege(current_user, 'public.employees', 'INSERT,UPDATE,DELETE') AS can_write_business,
       has_table_privilege(current_user, 'public.users', 'SELECT') AS can_read_auth,
       has_schema_privilege(current_user, 'public', 'CREATE') AS can_change_schema;

COMMIT;
