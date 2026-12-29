-- Jobs can be paused or archived, and carry the extra fields Admin 5 asks for.
ALTER TABLE public.jobs DROP CONSTRAINT jobs_status_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_status_check CHECK (status IN ('draft', 'open', 'paused', 'closed', 'archived'));

CREATE TABLE admin.job_details (
  job_id uuid PRIMARY KEY REFERENCES public.jobs(id) ON DELETE RESTRICT,
  department text,
  responsibilities text,
  qualifications text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin.job_details ENABLE ROW LEVEL SECURITY;
