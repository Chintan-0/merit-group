-- Interviews and screening calls with a meeting link, and what was said afterwards.
CREATE TABLE admin.interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE RESTRICT,
  interviewer_id uuid NOT NULL REFERENCES admin.staff(id) ON DELETE RESTRICT,
  round text NOT NULL CHECK (round IN ('Screening call', 'First interview', 'Technical interview', 'Final interview')),
  scheduled_at timestamptz NOT NULL,
  meeting_link text NOT NULL CHECK (meeting_link LIKE 'https://%'),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'done', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX interviews_time_idx ON admin.interviews (scheduled_at);
CREATE INDEX interviews_interviewer_idx ON admin.interviews (interviewer_id, scheduled_at);
CREATE INDEX interviews_application_idx ON admin.interviews (application_id);

-- never edited: a correction is a new version
CREATE TABLE admin.interview_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id uuid NOT NULL REFERENCES admin.interviews(id) ON DELETE RESTRICT,
  version int NOT NULL,
  author_id uuid NOT NULL REFERENCES admin.staff(id) ON DELETE RESTRICT,
  recommendation text NOT NULL CHECK (recommendation IN ('Move forward', 'Another round', 'Do not move forward')),
  technical int NOT NULL CHECK (technical BETWEEN 1 AND 5),
  communication int NOT NULL CHECK (communication BETWEEN 1 AND 5),
  comments text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (interview_id, version)
);

ALTER TABLE admin.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.interview_feedback ENABLE ROW LEVEL SECURITY;
