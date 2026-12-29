-- Undo. Deletes every offer and letter: back up first. Move anyone past Offer back first.
UPDATE public.applications SET stage = 'Selected' WHERE stage IN ('Offer', 'Onboarding', 'Joined')
  AND id IN (SELECT application_id FROM admin.offers);
DROP TABLE IF EXISTS admin.offer_revisions, admin.offers;
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229140000_admin_offers';
