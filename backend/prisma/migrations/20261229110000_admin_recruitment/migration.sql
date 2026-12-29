-- Recruitment records: two more stages, outcome and recruiter, notes, and inquiry follow-up.
ALTER TABLE public.applications DROP CONSTRAINT applications_stage_check;
ALTER TABLE public.applications ADD CONSTRAINT applications_stage_check
  CHECK (stage IN ('Applied', 'Screening', 'Interview', 'Selected', 'Offer', 'Onboarding', 'Joined'));
-- the job title as it was when the person applied
ALTER TABLE public.applications ADD COLUMN job_title text;

CREATE TABLE admin.application_details (
  application_id uuid PRIMARY KEY REFERENCES public.applications(id) ON DELETE RESTRICT,
  recruiter_id uuid REFERENCES admin.staff(id) ON DELETE RESTRICT,
  outcome text NOT NULL DEFAULT 'active' CHECK (outcome IN ('active', 'rejected', 'withdrawn')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE admin.inquiry_details (
  inquiry_id uuid PRIMARY KEY REFERENCES public.inquiries(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'In progress', 'Contacted', 'Converted', 'Closed')),
  owner_id uuid REFERENCES admin.staff(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE admin.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid REFERENCES public.candidates(id) ON DELETE RESTRICT,
  inquiry_id uuid REFERENCES public.inquiries(id) ON DELETE RESTRICT,
  author_id uuid NOT NULL REFERENCES admin.staff(id) ON DELETE RESTRICT,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(candidate_id, inquiry_id) = 1)
);
CREATE INDEX notes_candidate_idx ON admin.notes (candidate_id);
CREATE INDEX notes_inquiry_idx ON admin.notes (inquiry_id);
CREATE INDEX applications_stage_idx ON public.applications (stage, created_at);
CREATE INDEX jobs_status_idx ON public.jobs (status);

ALTER TABLE admin.application_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.inquiry_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.notes ENABLE ROW LEVEL SECURITY;
