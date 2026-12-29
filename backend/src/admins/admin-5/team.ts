import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { Prisma, type PrismaClient, type Staff } from '@prisma/client';
import { RequestError } from '../../http.js';
import { allow, staffOf } from './auth.js';
import type { Identity } from './identity.js';
import { roles } from './permissions.js';

export const staffView = (s: Staff) => ({ id: s.id, name: s.name, email: s.email, role: s.role, active: s.active });

const text = (value: unknown, name: string, max: number) => {
  const result = typeof value === 'string' ? value.trim() : '';
  if (!result || result.length > max) throw new RequestError(400, 'Invalid ' + name);
  return result;
};
const role = (value: unknown) => {
  if (!roles.includes(value as never)) throw new RequestError(400, 'Invalid role');
  return value as string;
};

export function team(prisma: PrismaClient, identity: Identity) {
  const router = Router();
  router.use(allow('team.manage'));
  const changes = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
    keyGenerator: (_req, res) => staffOf(res).id, message: { error: 'Too many changes. Try again later.' } });

  router.get('/', async (_req, res) => {
    const staff = await prisma.staff.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }] });
    res.json({ team: staff.map(staffView) });
  });

  router.post('/', changes, async (req, res) => {
    const email = text(req.body?.email, 'email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new RequestError(400, 'Invalid email');
    const data = { email, name: text(req.body?.name, 'name', 120), role: role(req.body?.role) };
    if (await prisma.staff.findUnique({ where: { email } })) throw new RequestError(409, 'This person is already on the team');
    const authUserId = await identity.invite(email);
    const person = await prisma.$transaction(async tx => {
      const created = await tx.staff.create({ data: { ...data, authUserId } });
      await tx.activity.create({ data: { staffId: staffOf(res).id, action: 'staff.invited',
        entityType: 'staff', entityId: created.id, newValues: { role: created.role } } });
      return created;
    });
    res.status(201).json(staffView(person));
  });

  router.patch('/:id', changes, async (req, res) => {
    const id = String(req.params.id);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new RequestError(400, 'Invalid ID');
    const body = req.body ?? {};
    const data: Prisma.StaffUpdateInput = {};
    if (body.name !== undefined) data.name = text(body.name, 'name', 120);
    if (body.role !== undefined) data.role = role(body.role);
    if (body.active !== undefined) {
      if (typeof body.active !== 'boolean') throw new RequestError(400, 'Invalid status');
      data.active = body.active;
    }
    const me = staffOf(res);
    // serializable, so two people cannot remove the last two super admins at once
    const { before, after } = await prisma.$transaction(async tx => {
      const before = await tx.staff.findUnique({ where: { id } });
      if (!before) throw new RequestError(404, 'Person not found');
      const leaving = before.role === 'super_admin' && before.active
        && (data.active === false || (data.role !== undefined && data.role !== 'super_admin'));
      if (leaving && await tx.staff.count({ where: { role: 'super_admin', active: true } }) <= 1)
        throw new RequestError(409, 'Keep at least one active super admin');
      if (id === me.id && data.active === false) throw new RequestError(409, 'You cannot deactivate yourself');
      const after = await tx.staff.update({ where: { id }, data });
      await tx.activity.create({ data: { staffId: me.id, action: 'staff.updated', entityType: 'staff', entityId: id,
        oldValues: { role: before.role, active: before.active }, newValues: { role: after.role, active: after.active } } });
      return { before, after };
    }, { isolationLevel: 'Serializable' });
    // Access is already decided by the row above; the ban stops new sign-ins as well.
    let warning: string | undefined;
    if (before.active !== after.active) {
      try { await identity.setBanned(after.authUserId, !after.active); }
      catch (error) {
        console.error(error instanceof Error ? error.message : error);
        warning = 'Saved, but the login itself could not be updated in Supabase.';
      }
    }
    res.json({ ...staffView(after), warning });
  });
  return router;
}
