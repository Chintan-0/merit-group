-- Merit Flow (Admin 5): staff accounts and the activity log, kept apart from the site's tables.
CREATE SCHEMA IF NOT EXISTS admin_5;

CREATE TABLE admin_5.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin', 'recruiter', 'interviewer')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin_5.activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid REFERENCES admin_5.staff(id) ON DELETE RESTRICT,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_entity_idx ON admin_5.activity (entity_type, entity_id, created_at);

-- the log can be added to, never changed
CREATE FUNCTION admin_5.activity_is_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'activity is append only';
END $$;
CREATE TRIGGER activity_no_change BEFORE UPDATE OR DELETE ON admin_5.activity
  FOR EACH ROW EXECUTE FUNCTION admin_5.activity_is_append_only();
CREATE TRIGGER activity_no_truncate BEFORE TRUNCATE ON admin_5.activity
  FOR EACH STATEMENT EXECUTE FUNCTION admin_5.activity_is_append_only();

ALTER TABLE admin_5.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_5.activity ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON SCHEMA admin_5 FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA admin_5 FROM %I', r);
    END IF;
  END LOOP;
END $$;
