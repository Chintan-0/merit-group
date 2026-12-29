-- Offers: one per application, every wording kept as a revision, approval before anything is sent.
CREATE TABLE admin.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending_approval', 'approved', 'sending', 'sent', 'accepted', 'declined', 'withdrawn')),
  current_revision int NOT NULL DEFAULT 1,
  approved_revision int,
  joining date NOT NULL,
  project text NOT NULL DEFAULT '',
  checklist jsonb NOT NULL DEFAULT '{}',
  approved_by uuid REFERENCES admin.staff(id) ON DELETE RESTRICT,
  approved_at timestamptz,
  sent_by uuid REFERENCES admin.staff(id) ON DELETE RESTRICT,
  sent_at timestamptz,
  sent_via text CHECK (sent_via IN ('email', 'manual')),
  message_id text,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE admin.offer_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES admin.offers(id) ON DELETE RESTRICT,
  revision int NOT NULL,
  salary text NOT NULL,
  joining date NOT NULL,
  project text NOT NULL DEFAULT '',
  body text NOT NULL,
  letter text NOT NULL,
  created_by uuid NOT NULL REFERENCES admin.staff(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (offer_id, revision)
);
ALTER TABLE admin.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.offer_revisions ENABLE ROW LEVEL SECURITY;
