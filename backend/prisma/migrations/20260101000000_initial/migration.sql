CREATE TABLE jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  industry text NOT NULL CHECK (industry IN ('technology', 'professional', 'agriculture', 'lifescience')),
  location text NOT NULL,
  employment_type text NOT NULL CHECK (employment_type IN ('Permanent', 'Contract', 'Contract-to-hire')),
  work_mode text NOT NULL CHECK (work_mode IN ('On-site', 'Hybrid', 'Remote')),
  level text NOT NULL CHECK (level IN ('Entry', 'Mid', 'Senior')),
  experience text NOT NULL,
  description text NOT NULL,
  skills text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  location text,
  target_role text,
  skills text[] NOT NULL DEFAULT '{}',
  experience text,
  linkedin_url text,
  work_authorization text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES candidates(id),
  object_path text NOT NULL UNIQUE,
  original_name text NOT NULL,
  content_type text NOT NULL,
  size_bytes integer NOT NULL,
  consent_version text NOT NULL,
  consent_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES candidates(id),
  job_id uuid NOT NULL REFERENCES jobs(id),
  resume_id uuid NOT NULL REFERENCES resumes(id),
  stage text NOT NULL DEFAULT 'Applied' CHECK (stage IN ('Applied', 'Screening', 'Interview', 'Selected', 'Onboarding')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(candidate_id, job_id)
);

CREATE TABLE inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  company text NOT NULL,
  email text NOT NULL,
  phone text,
  industry text NOT NULL,
  service text NOT NULL,
  role text,
  employment_type text,
  experience text,
  location text,
  message text NOT NULL,
  source text NOT NULL DEFAULT 'website',
  created_at timestamptz NOT NULL DEFAULT now()
);
