// Removes one person's personal details and files. The applications stay, without a name, so that
// counts and history still add up. It cannot be undone, and backups made earlier still hold the data.
import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { RequestError } from '../../http.js';
import type { ResumeStorage } from '../../storage.js';
import { allow, staffOf } from './auth.js';
import type { Identity } from './identity.js';
import { uuid } from './input.js';
import { log } from './log.js';

export async function notErased(prisma: PrismaClient, candidateId: string): Promise<void> {
  if (await prisma.erasure.findUnique({ where: { candidateId } })) throw new RequestError(409, 'This person’s details were deleted');
}

export function erase(prisma: PrismaClient, storage: ResumeStorage, identity: Identity) {
  const router = Router();
  router.post('/candidates/:id/erase', allow('candidates.anonymise'), async (req, res) => {
    const id = uuid(req.params.id);
    const person = await prisma.candidate.findUnique({ where: { id }, include: {
      account: true, resumes: true, applications: { include: { offer: true } } } });
    if (!person) throw new RequestError(404, 'Candidate not found');
    await notErased(prisma, id);
    if (person.applications.some(a => a.stage === 'Joined'))
      throw new RequestError(409, 'This person joined, so their record is an employment record and stays');

    // files first: if storage fails, nothing is marked as deleted and it can simply be tried again
    const files = [...person.resumes.map(r => r.objectPath), ...person.applications.flatMap(a => a.offer?.signedPath ?? [])];
    for (const file of files) await storage.remove(file);

    const me = staffOf(res);
    const applications = person.applications.map(a => a.id);
    const offers = person.applications.flatMap(a => a.offer?.id ?? []);
    await prisma.$transaction(async tx => {
      await tx.erasure.create({ data: { candidateId: id, erasedById: me.id } });
      await tx.candidate.update({ where: { id }, data: { name: 'Deleted candidate', email: `deleted-${id}@deleted.invalid`,
        phone: null, location: null, targetRole: null, experience: null, linkedinUrl: null, workAuthorization: null, skills: [] } });
      for (const r of person.resumes)
        await tx.resume.update({ where: { id: r.id }, data: { objectPath: 'deleted/' + r.id, originalName: 'Deleted file' } });
      await tx.candidateAccount.deleteMany({ where: { candidateId: id } });
      await tx.note.deleteMany({ where: { candidateId: id } });
      await tx.interview.updateMany({ where: { applicationId: { in: applications }, status: 'scheduled' }, data: { status: 'cancelled' } });
      await tx.interview.updateMany({ where: { applicationId: { in: applications } }, data: { meetingLink: 'https://deleted.invalid' } });
      await tx.interviewFeedback.updateMany({ where: { interview: { applicationId: { in: applications } } }, data: { comments: '' } });
      await tx.offerRevision.updateMany({ where: { offerId: { in: offers } }, data: { salary: '', project: '', body: '', letter: '' } });
      await tx.offer.updateMany({ where: { id: { in: offers }, status: { notIn: ['declined'] } }, data: { status: 'withdrawn' } });
      await tx.offer.updateMany({ where: { id: { in: offers } }, data: { project: '', checklist: {}, linkHash: null,
        acceptedName: null, signedPath: null, signedName: null, messageId: null } });
      for (const applicationId of applications)
        await tx.applicationDetails.upsert({ where: { applicationId }, create: { applicationId, outcome: 'withdrawn' }, update: { outcome: 'withdrawn' } });
      await log(tx, me.id, 'candidate.erased', 'candidate', id);
    }, { timeout: 30000 });

    // the website sign-in goes too, unless the same login is also a staff member
    let loginLeft = false;
    const login = person.account?.authUserId;
    if (login && !await prisma.staff.findUnique({ where: { authUserId: login } })) {
      try { await identity.remove?.(login); } catch (error) {
        console.error('Sign-in cleanup required:', login, error instanceof Error ? error.message : error);
        loginLeft = true;
      }
    }
    res.json({ id, loginLeft });
  });
  return router;
}
