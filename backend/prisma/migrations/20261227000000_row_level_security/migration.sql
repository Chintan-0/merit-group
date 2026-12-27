-- Supabase can serve public tables through its data API. With row level security on and no
-- policies, only the owner role the backend connects as can read or write them.
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS _prisma_migrations ENABLE ROW LEVEL SECURITY;
