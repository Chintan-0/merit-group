-- A private link lets a candidate answer an offer and return the signed letter. Only its hash is kept.
ALTER TABLE admin.offers
  ADD COLUMN link_hash text UNIQUE,
  ADD COLUMN link_expires_at timestamptz,
  ADD COLUMN accepted_name text,
  ADD COLUMN signed_path text,
  ADD COLUMN signed_name text;
-- Who had their personal details removed, and when.
CREATE TABLE admin.erasures (
  candidate_id uuid PRIMARY KEY REFERENCES public.candidates(id) ON DELETE RESTRICT,
  erased_by uuid NOT NULL REFERENCES admin.staff(id) ON DELETE RESTRICT,
  erased_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin.erasures ENABLE ROW LEVEL SECURITY;
