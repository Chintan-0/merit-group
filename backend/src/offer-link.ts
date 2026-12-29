// What a candidate can do with the private link to their offer. The link itself is the proof, so it is
// long, random, stored only as a hash, expires, and travels in the request body rather than the address.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import path from 'node:path';
import { Router } from 'express';
import type { Prisma, PrismaClient } from '@prisma/client';
import multer from 'multer';
import { RequestError } from './http.js';
import { type Scanner, scan } from './scan.js';
import type { ResumeStorage } from './storage.js';

const DAYS = 14;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** A new link for this offer. Any earlier one stops working. */
export async function newLink(tx: Prisma.TransactionClient, offerId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await tx.offer.update({ where: { id: offerId }, data: { linkHash: hash(token), linkExpiresAt: new Date(Date.now() + DAYS * 86_400_000) } });
  return token;
}

const signatures: Record<string, number[]> = { '.pdf': [0x25, 0x50, 0x44, 0x46, 0x2d], '.jpg': [0xff, 0xd8, 0xff],
  '.jpeg': [0xff, 0xd8, 0xff], '.png': [0x89, 0x50, 0x4e, 0x47] };
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1, fields: 4, fieldSize: 256 } });

export function offerLink(prisma: PrismaClient, storage: ResumeStorage, scanner: Scanner | undefined,
  limiter: (limit: number) => import('express').RequestHandler) {
  const router = Router();

  async function find(token: unknown) {
    const offer = typeof token === 'string' && token.length >= 40 && token.length <= 64 ? await prisma.offer.findUnique({
      where: { linkHash: hash(token) },
      include: { application: { include: { candidate: true, job: true, details: true } } } }) : null;
    // one answer for a wrong, old, expired or taken-back link
    if (!offer || !offer.linkExpiresAt || offer.linkExpiresAt < new Date() || !['sent', 'accepted', 'declined'].includes(offer.status)
      || (offer.application.details?.outcome ?? 'active') !== 'active')
      throw new RequestError(404, 'This link is no longer valid. Please contact Merit Group.');
    return offer;
  }

  router.post('/', limiter(60), async (req, res) => {
    const offer = await find(req.body?.token);
    const revision = await prisma.offerRevision.findUniqueOrThrow({ where: { offerId_revision: { offerId: offer.id, revision: offer.currentRevision } } });
    res.set('Cache-Control', 'no-store').json({ name: offer.application.candidate.name,
      job: offer.application.jobTitle ?? offer.application.job.title, letter: revision.letter, status: offer.status,
      signed: Boolean(offer.signedPath), until: offer.linkExpiresAt!.toISOString().slice(0, 10) });
  });

  router.post('/response', limiter(10), upload.single('signed'), async (req, res) => {
    const offer = await find(req.body?.token);
    const answer = req.body?.response;
    if (answer !== 'accepted' && answer !== 'declined') throw new RequestError(400, 'Choose accept or decline');
    // after accepting, the only thing left to do is return the signed copy
    const adding = offer.status === 'accepted' && answer === 'accepted' && !offer.signedPath && req.file;
    if (offer.status !== 'sent' && !adding) throw new RequestError(409, 'This offer has already been answered');
    const name = String(req.body?.name ?? '').trim();
    if (answer === 'accepted' && !adding && (name.length < 2 || name.length > 120)) throw new RequestError(400, 'Type your full name to accept');

    let signedPath: string | undefined, signedName: string | undefined;
    if (req.file && answer === 'accepted') {
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (!signatures[ext]?.every((byte, i) => req.file!.buffer[i] === byte)) throw new RequestError(400, 'Upload the signed letter as a PDF, JPG or PNG');
      await scan(scanner, req.file);
      signedPath = `offers/${randomUUID()}${ext}`;
      signedName = `Signed offer${ext}`;
      await storage.upload(req.file, signedPath);
    }
    try {
      await prisma.$transaction(async tx => {
        const { count } = await tx.offer.updateMany({
          where: { id: offer.id, linkHash: offer.linkHash, status: offer.status, signedPath: null },
          data: { status: answer, updatedAt: new Date(), ...(adding ? {} : { respondedAt: new Date(), acceptedName: answer === 'accepted' ? name : null }),
            ...(signedPath ? { signedPath, signedName, checklist: { ...(offer.checklist as object), 'Signed offer letter': true } } : {}) } });
        if (!count) throw new RequestError(409, 'This offer has already been answered');
        await tx.activity.create({ data: { action: adding ? 'offer.signed' : 'offer.' + answer, entityType: 'offer', entityId: offer.id,
          newValues: { status: answer, via: 'link' } } });
      });
    } catch (error) {
      if (signedPath) try { await storage.remove(signedPath); } catch { console.error('File cleanup required:', signedPath); }
      throw error;
    }
    res.json({ status: answer, signed: Boolean(signedPath) });
  });
  return router;
}
