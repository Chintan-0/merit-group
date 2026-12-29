-- Undo the rename. Run after the rollback scripts of the later migrations.
ALTER SCHEMA admin RENAME TO admin_5;
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229090000_admin_schema_rename';
