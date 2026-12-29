import { Router } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { RequestError } from '../../http.js';
import { allow, staffOf } from './auth.js';
import { oneOf, text, uuid } from './input.js';
import { log } from './log.js';
import { can } from './permissions.js';

const rounds = ['Screening call', 'First interview', 'Technical interview', 'Final interview'] as const;
const recommendations = ['Move forward', 'Another round', 'Do not move forward'] as const;

/** A time with its zone, so it means the same thing to everyone, and not already past. */
function time(value: unknown): Date {
  const date = typeof value === 'string' && /(Z|[+-]\d\d:\d\d)$/.test(value) ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) throw new RequestError(400, 'Invalid date and time');
  if (date.getTime() < Date.now() - 5 * 60 * 1000) throw new RequestError(400, 'Choose a time in the future');
  return date;
}
/** Only https, so a saved link can never run a script or open a file when clicked. */
function link(value: unknown): string {
  const raw = text(value, 'meeting link', 500);
  let url: URL | null = null;
  try { url = new URL(raw); } catch { /* reported below */ }
  if (url?.protocol !== 'https:') throw new RequestError(400, 'The meeting link must start with https://');
  return url.href;
}
function score(value: unknown, name: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new RequestError(400, 'Invalid ' + name);
  return n;
}

export function interviews(prisma: PrismaClient) {
  const router = Router();
  const manage = allow('candidates.manage');

  async function details(body: Record<string, unknown>) {
    const interviewer = await prisma.staff.findUnique({ where: { id: uuid(body.interviewerId) } });
    if (!interviewer?.active) throw new RequestError(400, 'Choose an active interviewer');
    return { interviewerId: interviewer.id, round: oneOf(body.round, rounds, 'round'),
      scheduledAt: time(body.when), meetingLink: link(body.link) };
  }
  /** An interviewer gets "not found" for anyone else's. */
  async function theirs(id: string, staff: { id: string; role: string }) {
    const row = await prisma.interview.findUnique({ where: { id } });
    if (!row || (!can(staff.role, 'candidates.manage') && row.interviewerId !== staff.id))
      throw new RequestError(404, 'Interview not found');
    return row;
  }

  router.post('/', manage, async (req, res) => {
    const applicationId = uuid(req.body?.applicationId);
    const data = await details(req.body ?? {});
    const application = await prisma.application.findUnique({ where: { id: applicationId }, include: { details: true } });
    if (!application) throw new RequestError(404, 'Application not found');
    if ((application.details?.outcome ?? 'active') !== 'active' || application.stage === 'Joined')
      throw new RequestError(409, 'This application is closed');
    const row = await prisma.$transaction(async tx => {
      const created = await tx.interview.create({ data: { ...data, applicationId } });
      await log(tx, staffOf(res).id, 'interview.scheduled', 'interview', created.id, { status: 'scheduled' });
      return created;
    });
    res.status(201).json({ id: row.id });
  });

  // new time, link or interviewer; or cancel
  router.patch('/:id', manage, async (req, res) => {
    const id = uuid(req.params.id);
    const row = await theirs(id, staffOf(res));
    if (row.status !== 'scheduled') throw new RequestError(409, `This interview is already ${row.status}`);
    const cancel = req.body?.status !== undefined && oneOf(req.body.status, ['cancelled'] as const, 'status');
    const data = cancel ? { status: cancel } : await details(req.body ?? {});
    await prisma.$transaction(async tx => {
      await tx.interview.update({ where: { id }, data: { ...data, updatedAt: new Date() } });
      await log(tx, staffOf(res).id, cancel ? 'interview.cancelled' : 'interview.rescheduled', 'interview', id);
    });
    res.json({ id });
  });

  router.post('/:id/feedback', allow('interviews.assigned'), async (req, res) => {
    const id = uuid(req.params.id);
    const me = staffOf(res);
    const row = await theirs(id, me);
    if (row.status === 'cancelled') throw new RequestError(409, 'This interview was cancelled');
    const data = { recommendation: oneOf(req.body?.recommendation, recommendations, 'recommendation'),
      technical: score(req.body?.technical, 'technical score'), communication: score(req.body?.communication, 'communication score'),
      comments: text(req.body?.comments, 'comments', 3000) };
    try {
      await prisma.$transaction(async tx => {
        const version = 1 + await tx.interviewFeedback.count({ where: { interviewId: id } });
        await tx.interviewFeedback.create({ data: { ...data, interviewId: id, authorId: me.id, version } });
        await tx.interview.update({ where: { id }, data: { status: 'done', updatedAt: new Date() } });
        await log(tx, me.id, 'interview.feedback', 'interview', id, { status: 'done' });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new RequestError(409, 'Feedback was just saved by someone else. Reload and check it.');
      throw error;
    }
    res.status(201).json({});
  });
  return router;
}
