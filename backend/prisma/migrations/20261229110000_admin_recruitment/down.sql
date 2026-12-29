-- Undo. Deletes notes, recruiters, outcomes and inquiry follow-up: back up first.
-- Applications at Offer or Joined move back to Selected or Onboarding.
DROP TABLE IF EXISTS admin.notes, admin.inquiry_details, admin.application_details;
DROP INDEX IF EXISTS public.applications_stage_idx, public.jobs_status_idx;
ALTER TABLE public.applications DROP COLUMN IF EXISTS job_title;
UPDATE public.applications SET stage = 'Selected' WHERE stage = 'Offer';
UPDATE public.applications SET stage = 'Onboarding' WHERE stage = 'Joined';
ALTER TABLE public.applications DROP CONSTRAINT applications_stage_check;
ALTER TABLE public.applications ADD CONSTRAINT applications_stage_check
  CHECK (stage IN ('Applied', 'Screening', 'Interview', 'Selected', 'Onboarding'));
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229110000_admin_recruitment';
