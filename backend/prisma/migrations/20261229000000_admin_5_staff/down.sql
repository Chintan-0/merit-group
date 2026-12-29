-- Undoes this migration. It deletes every staff row and the activity log: back up first.
DROP SCHEMA IF EXISTS admin_5 CASCADE;
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229000000_admin_5_staff';
