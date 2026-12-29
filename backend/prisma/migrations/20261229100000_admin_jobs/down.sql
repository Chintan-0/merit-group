-- Undo. Paused and archived jobs become closed; the extra job fields are deleted.
DROP TABLE IF EXISTS admin.job_details;
UPDATE public.jobs SET status = 'closed' WHERE status IN ('paused', 'archived');
ALTER TABLE public.jobs DROP CONSTRAINT jobs_status_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_status_check CHECK (status IN ('draft', 'open', 'closed'));
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229100000_admin_jobs';
