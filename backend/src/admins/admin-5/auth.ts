import type { RequestHandler, Response } from 'express';
import type { PrismaClient, Staff } from '@prisma/client';
import { RequestError } from '../../http.js';
import type { Identity } from './identity.js';
import { can, type Capability } from './permissions.js';

export const staffOf = (res: Response) => res.locals.staff as Staff;

/** Every Admin 5 request: a valid token, then an active staff row. The role comes from that row only. */
export function signedIn(prisma: PrismaClient, identity: Identity): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    const user = token ? await identity.verify(token) : null;
    if (!user) throw new RequestError(401, 'Sign in to continue');
    const staff = await prisma.staff.findUnique({ where: { authUserId: user.id } });
    if (!staff || !staff.active) throw new RequestError(403, 'This account does not have access');
    res.locals.staff = staff;
    res.set('Cache-Control', 'no-store');
    next();
  };
}

export const allow = (capability: Capability): RequestHandler => (_req, res, next) => {
  if (!can(staffOf(res).role, capability)) throw new RequestError(403, 'Your role does not allow this');
  next();
};
