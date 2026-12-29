import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { PrismaClient } from '@prisma/client';
import type { ResumeStorage } from '../../storage.js';
import type { Mailer } from '../../mail.js';
import type { Scanner } from '../../scan.js';
import { erase } from './erase.js';
import { records } from './records.js';
import { signedIn, staffOf } from './auth.js';
import type { Identity } from './identity.js';
import { capabilities } from './permissions.js';
import { staffView, team } from './team.js';

/** Admin 5 (Merit Flow). Everything here needs a signed-in, active staff member. */
export function adminFive(prisma: PrismaClient, identity: Identity, storage: ResumeStorage, mailer?: Mailer, scanner?: Scanner) {
  const router = Router();
  // only refused requests count, so normal work is never slowed
  router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
    skipSuccessfulRequests: true, message: { error: 'Too many requests. Try again later.' } }));
  router.use(signedIn(prisma, identity));
  router.get('/me', (_req, res) => {
    const me = staffOf(res);
    res.json({ ...staffView(me), capabilities: capabilities(me.role) });
  });
  router.use('/team', team(prisma, identity));
  router.use(erase(prisma, storage, identity));
  router.use(records(prisma, storage, mailer, scanner));
  return router;
}
