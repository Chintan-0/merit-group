-- Undo. Forgets offer links, typed acceptances and signed copies (their files stay in storage) and the
-- record of who was erased; erased details do not come back.
DROP TABLE IF EXISTS admin.erasures;
ALTER TABLE admin.offers DROP COLUMN IF EXISTS link_hash, DROP COLUMN IF EXISTS link_expires_at,
  DROP COLUMN IF EXISTS accepted_name, DROP COLUMN IF EXISTS signed_path, DROP COLUMN IF EXISTS signed_name;
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229150000_offer_links_and_erasure';
