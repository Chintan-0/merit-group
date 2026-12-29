-- Undo. Deletes every interview and its feedback: back up first.
DROP TABLE IF EXISTS admin.interview_feedback, admin.interviews;
DELETE FROM public._prisma_migrations WHERE migration_name = '20261229130000_admin_interviews';
