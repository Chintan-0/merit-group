ALTER TABLE jobs ADD COLUMN openings integer NOT NULL DEFAULT 1 CHECK (openings > 0);
