import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Prisma, type PrismaClient } from '@prisma/client';
import { RequestError } from '../../http.js';
import { checkResume, upload } from '../../resume.js';
import type { ResumeStorage } from '../../storage.js';
import { allow, staffOf } from './auth.js';
import type { Mailer } from '../../mail.js';
import { type Scanner, scan } from '../../scan.js';
import { notErased } from './erase.js';
import { interviews } from './interviews.js';
import { offers } from './offers.js';
import { email, oneOf, optional, skills, text, uuid } from './input.js';
import { log } from './log.js';
import { can } from './permissions.js';
import { move, outcomes, stages } from './rules.js';

const industries: Record<string, string> = { technology: 'Technology', professional: 'Professional services',
  agriculture: 'Agriculture', lifescience: 'Life sciences' };
const jobStatuses = ['draft', 'open', 'paused', 'closed', 'archived'] as const;
const inquiryStatuses = ['New', 'In progress', 'Contacted', 'Converted', 'Closed'] as const;
const day = (date: Date) => date.toISOString().slice(0, 10);

/** Everything the screens show, in the shape they use. An interviewer gets only their own interviews,
 *  and of those people no contact details, notes or history. */
async function snapshot(prisma: PrismaClient, me: { id: string; role: string }) {
  const all = can(me.role, 'candidates.manage');
  const booked = await prisma.interview.findMany({ take: 500, orderBy: { scheduledAt: 'desc' },
    where: all ? {} : { interviewerId: me.id, status: { not: 'cancelled' } },
    include: { interviewer: true, application: true, feedback: { orderBy: { version: 'desc' }, take: 1, include: { author: true } } } });
  const only = (ids: string[]) => (all ? {} : { id: { in: ids } });
  // salary is never sent to an interviewer
  const made = await prisma.offer.findMany({ take: all ? 500 : 0, orderBy: { createdAt: 'desc' },
    include: { revisions: { orderBy: { revision: 'desc' }, take: 1 }, approvedBy: true } });
  // ponytail: one snapshot of up to 500 of each; page and filter on the server when lists get that long
  const take = 500, orderBy = { createdAt: 'desc' as const };
  const [jobs, candidates, applications, inquiries, staff] = await Promise.all([
    prisma.job.findMany({ take, orderBy, include: { details: true }, where: only(booked.map(i => i.application.jobId)) }),
    prisma.candidate.findMany({ take, orderBy, where: only(booked.map(i => i.application.candidateId)), include: {
      erasure: true,
      resumes: { orderBy: { consentAt: 'desc' } }, notes: { orderBy: { createdAt: 'asc' }, include: { author: true } } } }),
    prisma.application.findMany({ take, orderBy, where: only(booked.map(i => i.applicationId)), include: { details: { include: { recruiter: true } } } }),
    prisma.inquiry.findMany({ take: all ? take : 0, orderBy, include: {
      details: { include: { owner: true } }, notes: { orderBy: { createdAt: 'asc' } } } }),
    prisma.staff.findMany({ orderBy: { name: 'asc' }, where: all ? {} : { id: me.id } })
  ]);
  const history = await prisma.activity.findMany({ where: { entityType: 'application', entityId: { in: applications.map(a => a.id) } },
    orderBy: { createdAt: 'asc' } });
  const describe = (row: typeof history[number]) => {
    const now = row.newValues as { stage?: string; outcome?: string } | null;
    const was = row.oldValues as { stage?: string; outcome?: string } | null;
    if (row.action === 'application.assigned') return 'Recruiter changed';
    if (row.action === 'application.created') return 'Added by staff';
    if (now?.outcome && now.outcome !== was?.outcome) return now.outcome === 'active' ? 'Reopened' : 'Marked ' + now.outcome;
    return 'Moved to ' + now?.stage;
  };
  const result = {
    offers: made.map(o => { const r = o.revisions[0]; return { id: o.id, applicationId: o.applicationId, status: o.status,
      revision: o.currentRevision, salary: r.salary, joining: day(o.joining), project: o.project, body: r.body, letter: r.letter,
      documents: o.checklist as Record<string, boolean>, approvedBy: o.approvedBy?.name ?? '', sentAt: o.sentAt ? day(o.sentAt) : '', sentVia: o.sentVia ?? '', acceptedName: o.acceptedName ?? '', signed: Boolean(o.signedPath) }; }),
    interviews: booked.map(i => { const f = i.feedback[0]; return { id: i.id, applicationId: i.applicationId,
      when: i.scheduledAt.toISOString(), round: i.round, interviewer: i.interviewer.name, interviewerId: i.interviewerId,
      link: i.meetingLink, status: i.status, feedback: f ? `${f.recommendation}\nTechnical ${f.technical}/5 · Communication ${f.communication}/5\n${f.comments}\n${f.author.name}, ${day(f.createdAt)}` : '' }; }),
    jobs: jobs.map(j => ({ id: j.id, title: j.title, industry: industries[j.industry], location: j.location, type: j.employmentType,
      mode: j.workMode, level: j.level, experience: j.experience, description: j.description, skills: j.skills.join(', '),
      openings: j.openings, status: j.status, created: day(j.createdAt), department: j.details?.department ?? '',
      responsibilities: j.details?.responsibilities ?? '', qualifications: j.details?.qualifications ?? '' })),
    candidates: candidates.map(c => ({ id: c.id, name: c.name, email: c.email, phone: c.phone ?? '', location: c.location ?? '',
      experience: c.experience ?? '', skills: c.skills, linkedin: c.linkedinUrl ?? '', tags: [], erased: Boolean(c.erasure),
      resume: c.resumes[0]?.originalName ?? 'No resume yet', resumeId: c.resumes[0]?.id ?? '',
      notes: c.notes.map(n => ({ by: n.author.name, at: day(n.createdAt), text: n.text })) })),
    applications: applications.map(a => ({ id: a.id, candidateId: a.candidateId, jobId: a.jobId, stage: a.stage,
      outcome: a.details?.outcome ?? 'active', applied: day(a.createdAt), recruiter: a.details?.recruiter?.name ?? '',
      resumeId: a.resumeId,
      history: [{ at: day(a.createdAt), text: 'Application received' },
        ...history.filter(h => h.entityId === a.id && h.action !== 'application.created')
          .map(h => ({ at: day(h.createdAt), text: describe(h) }))] })),
    inquiries: inquiries.map(q => ({ id: q.id, company: q.company, name: q.name, email: q.email, service: q.service,
      message: q.message, received: day(q.createdAt), handled: false, status: q.details?.status ?? 'New',
      owner: q.details?.owner?.name ?? '', notes: q.notes.map(n => n.text) })),
    users: staff.map(s => ({ id: s.id, name: s.name, email: s.email, role: s.role, active: s.active }))
  };
  if (all) return result;
  return { ...result,
    candidates: result.candidates.map(c => ({ ...c, email: '', phone: '', linkedin: '', notes: [] })),
    applications: result.applications.map(a => ({ ...a, recruiter: '', history: a.history.slice(0, 1) })) };
}

function jobInput(body: Record<string, unknown>) {
  const openings = Number(body.openings ?? 1);
  if (!Number.isInteger(openings) || openings < 1 || openings > 1000) throw new RequestError(400, 'Invalid openings');
  const industry = Object.keys(industries).find(key => industries[key] === body.industry);
  if (!industry) throw new RequestError(400, 'Invalid industry');
  return {
    job: { title: text(body.title, 'title'), industry, location: text(body.location, 'location', 120),
      employmentType: oneOf(body.type, ['Permanent', 'Contract', 'Contract-to-hire'], 'employment type'),
      workMode: oneOf(body.mode, ['On-site', 'Hybrid', 'Remote'], 'work mode'),
      level: oneOf(body.level, ['Entry', 'Mid', 'Senior'], 'level'), experience: text(body.experience, 'experience', 120),
      description: text(body.description, 'description', 5000), skills: skills(body.skills), openings },
    details: { department: optional(body.department, 'department', 120),
      responsibilities: optional(body.responsibilities, 'responsibilities', 5000),
      qualifications: optional(body.qualifications, 'qualifications', 5000) }
  };
}

const person = (body: Record<string, unknown>) => ({ name: text(body.name, 'name', 120), email: email(body.email),
  phone: optional(body.phone, 'phone', 40), location: optional(body.location, 'location', 120),
  experience: optional(body.experience, 'experience', 120),
  skills: body.skills === undefined ? undefined : skills(body.skills) });

const clash = (message: string) => (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new RequestError(409, message);
  throw error;
};
async function found<T>(row: Promise<T | null>, what: string): Promise<T> {
  const result = await row;
  if (!result) throw new RequestError(404, what + ' not found');
  return result;
}
/** An active recruiter or super admin, or nobody. */
async function assignee(prisma: PrismaClient, value: unknown) {
  if (value === '' || value === null) return null;
  const staff = await prisma.staff.findUnique({ where: { id: uuid(value) } });
  if (!staff?.active || !can(staff.role, 'candidates.manage')) throw new RequestError(400, 'Choose an active recruiter');
  return staff.id;
}

export function records(prisma: PrismaClient, storage: ResumeStorage, mailer?: Mailer, scanner?: Scanner) {
  const router = Router();

  router.get('/data', async (_req, res) => {
    res.json({ ...await snapshot(prisma, staffOf(res)), mail: Boolean(mailer) });
  });

  const jobs = Router();
  jobs.use(allow('jobs.manage'));
  jobs.post('/', async (req, res) => {
    const { job, details } = jobInput(req.body ?? {});
    const status = oneOf(req.body?.status ?? 'draft', ['draft', 'open'] as const, 'status');
    const created = await prisma.$transaction(async tx => {
      const row = await tx.job.create({ data: { ...job, status, details: { create: details } } });
      await log(tx, staffOf(res).id, 'job.created', 'job', row.id, { status });
      return row;
    });
    res.status(201).json({ id: created.id });
  });
  jobs.patch('/:id', async (req, res) => {
    const id = uuid(req.params.id);
    const { job, details } = jobInput(req.body ?? {});
    await found(prisma.job.findUnique({ where: { id } }), 'Job');
    await prisma.$transaction(async tx => {
      await tx.job.update({ where: { id }, data: { ...job, updatedAt: new Date(),
        details: { upsert: { create: details, update: details } } } });
      await log(tx, staffOf(res).id, 'job.updated', 'job', id);
    });
    res.json({ id });
  });
  jobs.post('/:id/status', async (req, res) => {
    const id = uuid(req.params.id);
    const status = oneOf(req.body?.status, jobStatuses, 'status');
    const before = await found(prisma.job.findUnique({ where: { id } }), 'Job');
    // draft -> open <-> paused -> closed -> archived; a closed job can reopen
    const from: Record<string, string[]> = { draft: [], open: ['draft', 'paused', 'closed'], paused: ['open'],
      closed: ['open', 'paused', 'draft'], archived: ['closed', 'draft'] };
    if (!from[status].includes(before.status)) throw new RequestError(409, `A ${before.status} job cannot become ${status}`);
    await prisma.$transaction(async tx => {
      await tx.job.update({ where: { id }, data: { status, updatedAt: new Date() } });
      await log(tx, staffOf(res).id, 'job.status', 'job', id, { status }, { status: before.status });
    });
    res.json({ id, status });
  });
  router.use('/jobs', jobs);

  const manage = allow('candidates.manage');

  router.post('/candidates', manage, async (req, res) => {
    const data = person(req.body ?? {});
    const row = await prisma.$transaction(async tx => {
      const created = await tx.candidate.create({ data });
      await log(tx, staffOf(res).id, 'candidate.created', 'candidate', created.id);
      return created;
    }).catch(clash('A candidate with that email already exists'));
    res.status(201).json({ id: row.id });
  });
  router.patch('/candidates/:id', manage, async (req, res) => {
    const id = uuid(req.params.id);
    const data = person(req.body ?? {});
    await found(prisma.candidate.findUnique({ where: { id } }), 'Candidate');
    await notErased(prisma, id);
    await prisma.$transaction(async tx => {
      await tx.candidate.update({ where: { id }, data });
      await log(tx, staffOf(res).id, 'candidate.updated', 'candidate', id);
    }).catch(clash('Another candidate already uses that email'));
    res.json({ id });
  });
  router.post('/candidates/:id/notes', manage, async (req, res) => {
    const candidateId = uuid(req.params.id);
    const note = text(req.body?.text, 'note', 2000);
    await found(prisma.candidate.findUnique({ where: { id: candidateId } }), 'Candidate');
    await notErased(prisma, candidateId);
    await prisma.note.create({ data: { candidateId, authorId: staffOf(res).id, text: note } });
    res.status(201).json({});
  });
  router.post('/candidates/:id/resumes', manage, upload.single('resume'), async (req, res) => {
    const candidateId = uuid(req.params.id);
    const { file, ext } = checkResume(req.file, req.body?.consent);
    await found(prisma.candidate.findUnique({ where: { id: candidateId } }), 'Candidate');
    await notErased(prisma, candidateId);
    await scan(scanner, file);
    const objectPath = randomUUID() + ext;
    await storage.upload(file, objectPath);
    try {
      const resume = await prisma.$transaction(async tx => {
        const row = await tx.resume.create({ data: { candidateId, objectPath, originalName: path.basename(file.originalname),
          contentType: file.mimetype, sizeBytes: file.size, consentVersion: 'staff-v1' } });
        await log(tx, staffOf(res).id, 'resume.added', 'resume', row.id);
        return row;
      });
      res.status(201).json({ id: resume.id });
    } catch (error) {
      try { await storage.remove(objectPath); } catch { console.error('Resume cleanup required:', objectPath); }
      throw error;
    }
  });
  router.post('/candidates/:id/applications', manage, async (req, res) => {
    const candidateId = uuid(req.params.id), jobId = uuid(req.body?.jobId);
    const job = await found(prisma.job.findUnique({ where: { id: jobId } }), 'Job');
    await notErased(prisma, candidateId);
    if (job.status !== 'open') throw new RequestError(409, 'That job is not open');
    const resume = await prisma.resume.findFirst({ where: { candidateId }, orderBy: { consentAt: 'desc' } });
    if (!resume) throw new RequestError(409, 'Upload a resume with consent first');
    const me = staffOf(res);
    const row = await prisma.$transaction(async tx => {
      const created = await tx.application.create({ data: { candidateId, jobId, resumeId: resume.id, jobTitle: job.title,
        details: { create: { recruiterId: me.id } } } });
      await log(tx, me.id, 'application.created', 'application', created.id, { stage: 'Applied' });
      return created;
    }).catch(clash('This person has already applied for that job'));
    res.status(201).json({ id: row.id });
  });
  router.get('/resumes/:id/link', allow('interviews.assigned'), async (req, res) => {
    const id = uuid(req.params.id);
    // an interviewer may open only the resume of someone they are booked to interview
    const me = staffOf(res);
    if (!can(me.role, 'candidates.manage') && !await prisma.interview.findFirst({ where: { interviewerId: me.id,
      status: { not: 'cancelled' }, application: { resumeId: id } } })) throw new RequestError(403, 'Your role does not allow this');
    const resume = await found(prisma.resume.findUnique({ where: { id } }), 'Resume');
    if (!storage.link) throw new Error('Resume storage is not configured');
    const url = await storage.link(resume.objectPath, resume.originalName);
    await prisma.$transaction(tx => log(tx, staffOf(res).id, 'resume.opened', 'resume', resume.id));
    res.json({ url });
  });

  router.patch('/applications/:id/stage', manage, async (req, res) => {
    const id = uuid(req.params.id);
    const stage = req.body?.stage === undefined ? undefined : oneOf(req.body.stage, stages, 'stage');
    const outcome = req.body?.outcome === undefined ? undefined : oneOf(req.body.outcome, outcomes, 'outcome');
    const reason = optional(req.body?.reason, 'reason', 1000);
    const me = staffOf(res);
    await prisma.$transaction(async tx => {
      const app = await found(tx.application.findUnique({ where: { id }, include: { details: true } }), 'Application');
      if (await tx.erasure.findUnique({ where: { candidateId: app.candidateId } })) throw new RequestError(409, 'This person’s details were deleted');
      const before = { stage: app.stage, outcome: app.details?.outcome ?? 'active' };
      const offer = await tx.offer.findUnique({ where: { applicationId: id } });
      const after = move(before, { stage, outcome }, reason, offer?.status === 'accepted');
      // leaving the offer behind takes it back; only a super admin can do that to an accepted one
      const rank = (name: string) => stages.indexOf(name as never);
      const back = rank(after.stage) < rank('Offer') && rank(before.stage) >= rank('Offer');
      const lost = after.outcome !== 'active' && before.outcome === 'active';
      if (offer && (back || lost) && !['declined', 'withdrawn'].includes(offer.status)) {
        if (offer.status === 'accepted' && after.outcome !== 'withdrawn' && !can(me.role, 'offers.approve'))
          throw new RequestError(403, 'Only a super admin can take back an accepted offer');
        await tx.offer.update({ where: { id: offer.id }, data: { status: 'withdrawn', updatedAt: new Date() } });
        await log(tx, me.id, 'offer.withdrawn', 'offer', offer.id, { status: 'withdrawn' });
      }
      await tx.application.update({ where: { id }, data: { stage: after.stage } });
      await tx.applicationDetails.upsert({ where: { applicationId: id },
        create: { applicationId: id, outcome: after.outcome }, update: { outcome: after.outcome } });
      // no call should stay booked for someone who is no longer in the running
      if (after.outcome !== 'active') await tx.interview.updateMany({ where: { applicationId: id, status: 'scheduled' },
        data: { status: 'cancelled', updatedAt: new Date() } });
      await log(tx, me.id, 'application.moved', 'application', id, after, before);
      // free text is personal data, so it lives in a note rather than in the permanent log
      const what = after.outcome !== before.outcome ? (after.outcome === 'active' ? 'Reopened' : 'Marked ' + after.outcome) : 'Moved to ' + after.stage;
      if (reason) await tx.note.create({ data: { candidateId: app.candidateId, authorId: me.id, text: what + ': ' + reason } });
    }, { isolationLevel: 'Serializable' });
    res.json({ id });
  });
  router.patch('/applications/:id/assign', manage, async (req, res) => {
    const id = uuid(req.params.id);
    const recruiterId = await assignee(prisma, req.body?.recruiterId);
    await found(prisma.application.findUnique({ where: { id } }), 'Application');
    await prisma.$transaction(async tx => {
      await tx.applicationDetails.upsert({ where: { applicationId: id },
        create: { applicationId: id, recruiterId }, update: { recruiterId } });
      await log(tx, staffOf(res).id, 'application.assigned', 'application', id, { recruiterId });
    });
    res.json({ id });
  });

  router.use('/interviews', interviews(prisma));
  router.use('/offers', offers(prisma, storage, mailer));

  const inquiries = allow('inquiries.manage');
  router.patch('/inquiries/:id', inquiries, async (req, res) => {
    const inquiryId = uuid(req.params.id);
    const data: { status?: string; ownerId?: string | null } = {};
    if (req.body?.status !== undefined) data.status = oneOf(req.body.status, inquiryStatuses, 'status');
    if (req.body?.ownerId !== undefined) data.ownerId = await assignee(prisma, req.body.ownerId);
    await found(prisma.inquiry.findUnique({ where: { id: inquiryId } }), 'Inquiry');
    await prisma.$transaction(async tx => {
      await tx.inquiryDetails.upsert({ where: { inquiryId }, create: { inquiryId, ...data }, update: data });
      await log(tx, staffOf(res).id, 'inquiry.updated', 'inquiry', inquiryId, data);
    });
    res.json({ id: inquiryId });
  });
  router.post('/inquiries/:id/notes', inquiries, async (req, res) => {
    const inquiryId = uuid(req.params.id);
    const note = text(req.body?.text, 'note', 2000);
    await found(prisma.inquiry.findUnique({ where: { id: inquiryId } }), 'Inquiry');
    await prisma.note.create({ data: { inquiryId, authorId: staffOf(res).id, text: note } });
    res.status(201).json({});
  });
  return router;
}
