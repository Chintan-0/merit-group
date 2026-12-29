import { Router, type Response } from 'express';
import type { Prisma, PrismaClient } from '@prisma/client';
import { RequestError } from '../../http.js';
import type { Mailer } from '../../mail.js';
import { newLink } from '../../offer-link.js';
import type { ResumeStorage } from '../../storage.js';
import { allow, staffOf } from './auth.js';
import { oneOf, optional, text, uuid } from './input.js';
import { fill, pdf } from './letter.js';
import { log } from './log.js';
import { can } from './permissions.js';

export const documents = ['Signed offer letter', 'ID proof', 'Address proof', 'Work authorization', 'Bank form'] as const;
const long = (date: Date) => date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

function day(value: unknown): Date {
  const date = typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) ? new Date(value + 'T00:00:00Z') : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new RequestError(400, 'Invalid joining date');
  return date;
}
const include = { application: { include: { candidate: true, job: true, details: true } } } satisfies Prisma.OfferInclude;
type Row = Prisma.OfferGetPayload<{ include: typeof include }>;

export function offers(prisma: PrismaClient, storage: ResumeStorage, mailer?: Mailer) {
  const router = Router();
  router.use(allow('offers.manage'));

  async function get(id: unknown): Promise<Row> {
    const row = await prisma.offer.findUnique({ where: { id: uuid(id) }, include });
    if (!row) throw new RequestError(404, 'Offer not found');
    return row;
  }
  const open = (app: Row['application']) => {
    if ((app.details?.outcome ?? 'active') !== 'active') throw new RequestError(409, 'This application is closed');
  };
  const current = (offerId: string, revision: number) =>
    prisma.offerRevision.findUniqueOrThrow({ where: { offerId_revision: { offerId, revision } } });

  /** The wording with this person's details in it. */
  function revision(body: Record<string, unknown>, app: Row['application']) {
    const salary = text(body.salary, 'salary', 120), joining = day(body.joining);
    const project = optional(body.project, 'project', 120) ?? '', wording = text(body.body, 'letter', 8000);
    const letter = fill(wording, { name: app.candidate.name, job: app.jobTitle ?? app.job.title, location: app.job.location,
      type: app.job.employmentType, salary, joining: long(joining), project, date: long(new Date()) });
    return { salary, joining, project, body: wording, letter };
  }

  /** A change of state that only happens if nobody else changed it first. */
  async function step(tx: Prisma.TransactionClient, id: string, from: string[], data: Prisma.OfferUncheckedUpdateManyInput) {
    const { count } = await tx.offer.updateMany({ where: { id, status: { in: from } }, data: { ...data, updatedAt: new Date() } });
    if (!count) throw new RequestError(409, 'This offer has changed. Reload and check it.');
  }

  router.post('/', async (req, res) => {
    const applicationId = uuid(req.body?.applicationId);
    const app = await prisma.application.findUnique({ where: { id: applicationId }, include: { candidate: true, job: true, details: true } });
    if (!app) throw new RequestError(404, 'Application not found');
    open(app);
    if (app.stage !== 'Selected' && app.stage !== 'Offer') throw new RequestError(409, 'An offer needs the candidate to be Selected first');
    if (await prisma.offer.findUnique({ where: { applicationId } })) throw new RequestError(409, 'There is already an offer for this application');
    const data = revision(req.body ?? {}, app);
    const me = staffOf(res);
    const offer = await prisma.$transaction(async tx => {
      const row = await tx.offer.create({ data: { applicationId, joining: data.joining, project: data.project,
        revisions: { create: { ...data, revision: 1, createdById: me.id } } } });
      if (app.stage === 'Selected') {
        await tx.application.update({ where: { id: applicationId }, data: { stage: 'Offer' } });
        await log(tx, me.id, 'application.moved', 'application', applicationId, { stage: 'Offer', outcome: 'active' }, { stage: 'Selected', outcome: 'active' });
      }
      await log(tx, me.id, 'offer.created', 'offer', row.id, { status: 'draft' });
      return row;
    });
    res.status(201).json({ id: offer.id });
  });

  // New wording is a new revision that needs approval again. After acceptance only joining details change.
  router.patch('/:id', async (req, res) => {
    const offer = await get(req.params.id);
    const me = staffOf(res);
    if (offer.status === 'accepted') {
      const data = { joining: day(req.body?.joining), project: optional(req.body?.project, 'project', 120) ?? '' };
      await prisma.$transaction(async tx => {
        await step(tx, offer.id, ['accepted'], data);
        await log(tx, me.id, 'offer.joining', 'offer', offer.id);
      });
    } else {
      open(offer.application);
      if (offer.application.stage !== 'Offer' && offer.application.stage !== 'Selected')
        throw new RequestError(409, 'Move the application to Selected before offering again');
      const data = revision(req.body ?? {}, offer.application);
      const next = offer.currentRevision + 1;
      await prisma.$transaction(async tx => {
        await step(tx, offer.id, ['draft', 'pending_approval', 'approved', 'declined', 'withdrawn'], { status: 'draft',
          currentRevision: next, approvedRevision: null, approvedById: null, approvedAt: null, sentById: null, sentAt: null,
          sentVia: null, messageId: null, respondedAt: null, linkHash: null, linkExpiresAt: null, acceptedName: null, joining: data.joining, project: data.project });
        await tx.offerRevision.create({ data: { ...data, offerId: offer.id, revision: next, createdById: me.id } });
        await tx.application.update({ where: { id: offer.applicationId }, data: { stage: 'Offer' } });
        await log(tx, me.id, 'offer.revised', 'offer', offer.id, { status: 'draft' });
      });
    }
    res.json({ id: offer.id });
  });

  router.post('/:id/submit', async (req, res) => {
    const offer = await get(req.params.id);
    await prisma.$transaction(async tx => {
      await step(tx, offer.id, ['draft'], { status: 'pending_approval' });
      await log(tx, staffOf(res).id, 'offer.submitted', 'offer', offer.id, { status: 'pending_approval' });
    });
    res.json({ id: offer.id });
  });

  /** Emails the approved letter. It is claimed first, so two clicks can never send it twice. */
  async function email(offer: Row, res: Response): Promise<{ sent: boolean; error?: string }> {
    // a send that died part way can be tried again after two minutes
    const { count } = await prisma.offer.updateMany({
      where: { id: offer.id, OR: [{ status: 'approved' }, { status: 'sending', updatedAt: { lt: new Date(Date.now() - 120_000) } }] },
      data: { status: 'sending', updatedAt: new Date() } });
    if (!count) throw new RequestError(409, 'This offer has changed. Reload and check it.');
    const me = staffOf(res);
    const app = offer.application, job = app.jobTitle ?? app.job.title;
    let messageId: string;
    try {
      const approved = await current(offer.id, offer.approvedRevision!);
      // with the website's address known, the email carries the link to answer online
      const site = process.env.SITE_URL?.replace(/\/+$/, '');
      const answer = site ? `answer online at ${site}/offer/#${await newLink(prisma, offer.id)}` : 'reply to this email with your answer';
      messageId = await mailer!.send({ to: app.candidate.email, subject: `Your offer from Merit Group: ${job}`,
        text: `Hello ${app.candidate.name},\n\nYour offer letter for ${job} is attached. Please ${answer}.\n\nMerit Group`,
        attachments: [{ filename: 'Merit-Group-offer.pdf', content: await pdf(approved.letter, long(approved.createdAt)) }] });
    } catch (error) {
      console.error('Offer email failed:', error instanceof Error ? error.message : error);
      await prisma.offer.update({ where: { id: offer.id }, data: { status: 'approved', updatedAt: new Date() } });
      return { sent: false, error: 'The email could not be sent. The offer is still approved; try sending again.' };
    }
    await prisma.$transaction(async tx => {
      await tx.offer.update({ where: { id: offer.id }, data: { status: 'sent', sentById: me.id, sentAt: new Date(), sentVia: 'email', messageId, updatedAt: new Date() } });
      await log(tx, me.id, 'offer.sent', 'offer', offer.id, { status: 'sent', via: 'email' });
    });
    return { sent: true };
  }

  // approving is the human decision; with email set up, it also sends
  router.post('/:id/approve', allow('offers.approve'), async (req, res) => {
    const offer = await get(req.params.id);
    open(offer.application);
    if (req.body?.revision !== offer.currentRevision) throw new RequestError(409, 'The letter changed after you opened it. Read it again.');
    const me = staffOf(res);
    await prisma.$transaction(async tx => {
      const { count } = await tx.offer.updateMany({ where: { id: offer.id, currentRevision: offer.currentRevision, status: { in: ['draft', 'pending_approval'] } },
        data: { status: 'approved', approvedRevision: offer.currentRevision, approvedById: me.id, approvedAt: new Date(), updatedAt: new Date() } });
      if (!count) throw new RequestError(409, 'This offer has changed. Reload and check it.');
      await log(tx, me.id, 'offer.approved', 'offer', offer.id, { status: 'approved', revision: offer.currentRevision });
    });
    res.json(mailer ? await email({ ...offer, approvedRevision: offer.currentRevision }, res) : { sent: false });
  });
  router.post('/:id/send', async (req, res) => {
    if (!mailer) throw new RequestError(409, 'Email is not set up. Download the letter and send it yourself.');
    const offer = await get(req.params.id);
    open(offer.application);
    res.json(await email(offer, res));
  });
  router.post('/:id/mark-sent', async (req, res) => {
    const offer = await get(req.params.id);
    open(offer.application);
    const me = staffOf(res);
    await prisma.$transaction(async tx => {
      await step(tx, offer.id, ['approved'], { status: 'sent', sentById: me.id, sentAt: new Date(), sentVia: 'manual' });
      await log(tx, me.id, 'offer.sent', 'offer', offer.id, { status: 'sent', via: 'manual' });
    });
    res.json({ id: offer.id });
  });

  router.post('/:id/response', async (req, res) => {
    const offer = await get(req.params.id);
    open(offer.application);
    const status = oneOf(req.body?.response, ['accepted', 'declined'] as const, 'response');
    await prisma.$transaction(async tx => {
      await step(tx, offer.id, ['sent'], { status, respondedAt: new Date() });
      await log(tx, staffOf(res).id, 'offer.' + status, 'offer', offer.id, { status });
    });
    res.json({ id: offer.id });
  });
  router.post('/:id/withdraw', async (req, res) => {
    const offer = await get(req.params.id);
    const me = staffOf(res);
    // taking back something the candidate accepted is a bigger decision
    if (offer.status === 'accepted') {
      if (!can(me.role, 'offers.approve')) throw new RequestError(403, 'Only a super admin can withdraw an accepted offer');
      if (offer.application.stage === 'Joined') throw new RequestError(409, 'This person has joined; the record is final');
    }
    await prisma.$transaction(async tx => {
      await step(tx, offer.id, ['draft', 'pending_approval', 'approved', 'sent', 'accepted'], { status: 'withdrawn' });
      if (offer.application.stage === 'Onboarding') await tx.application.update({ where: { id: offer.applicationId }, data: { stage: 'Selected' } });
      await log(tx, me.id, 'offer.withdrawn', 'offer', offer.id, { status: 'withdrawn' });
    });
    res.json({ id: offer.id });
  });

  // a new link each time it is asked for; the old one stops working
  router.post('/:id/link', async (req, res) => {
    const offer = await get(req.params.id);
    open(offer.application);
    if (offer.status !== 'sent' && offer.status !== 'accepted') throw new RequestError(409, 'Send the offer before sharing its link');
    const token = await prisma.$transaction(async tx => {
      await log(tx, staffOf(res).id, 'offer.linked', 'offer', offer.id);
      return newLink(tx, offer.id);
    });
    res.json({ token });
  });
  router.get('/:id/signed', async (req, res) => {
    const offer = await get(req.params.id);
    if (!offer.signedPath) throw new RequestError(404, 'No signed copy has been uploaded');
    if (!storage.link) throw new Error('File storage is not configured');
    const url = await storage.link(offer.signedPath, offer.signedName ?? 'Signed offer.pdf');
    await prisma.$transaction(tx => log(tx, staffOf(res).id, 'offer.signed-opened', 'offer', offer.id));
    res.json({ url });
  });

  router.patch('/:id/checklist', async (req, res) => {
    const offer = await get(req.params.id);
    const item = oneOf(req.body?.item, documents, 'document');
    if (offer.status !== 'accepted') throw new RequestError(409, 'Documents are collected after the offer is accepted');
    // one key at a time in the database, so two people ticking boxes do not undo each other
    await prisma.$executeRaw`UPDATE admin.offers SET checklist = jsonb_set(checklist, ARRAY[${item}]::text[], to_jsonb(${req.body?.done === true}::boolean)), updated_at = now() WHERE id = ${offer.id}::uuid`;
    res.json({ id: offer.id });
  });

  router.get('/:id/letter', async (req, res) => {
    const offer = await get(req.params.id);
    const now = await current(offer.id, offer.currentRevision);
    await prisma.$transaction(tx => log(tx, staffOf(res).id, 'offer.opened', 'offer', offer.id));
    res.json({ name: `Offer - ${offer.application.candidate.name}.pdf`.replace(/[\\/:*?"<>|]/g, ''),
      pdf: (await pdf(now.letter, long(now.createdAt))).toString('base64') });
  });
  return router;
}
