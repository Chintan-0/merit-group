import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { jobView } from '../job-view.js';

/** Admin 1: the read-only operations screen. It has no sign-in, so keep it to data that may be seen. */
export function adminOne(prisma: PrismaClient) {
  const router = Router();
  router.get('/jobs', async (_req, res) => {
    const jobs = await prisma.job.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
    res.json({ jobs: jobs.map(jobView) });
  });
  return router;
}
