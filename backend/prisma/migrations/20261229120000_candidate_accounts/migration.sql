-- Which sign-in belongs to which candidate. A table of its own, so the existing tables do not change.
CREATE TABLE public.candidate_accounts (
  auth_user_id uuid PRIMARY KEY,
  candidate_id uuid NOT NULL UNIQUE REFERENCES public.candidates(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- as for the other tables: nothing through Supabase's data API, only the backend's own connection
ALTER TABLE public.candidate_accounts ENABLE ROW LEVEL SECURITY;
