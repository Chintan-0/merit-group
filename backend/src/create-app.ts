import express, { type ErrorRequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Prisma, type PrismaClient } from '@prisma/client';
import { adminOne } from './admins/admin-1.js';
import { jobView } from './job-view.js';
import type { ResumeStorage } from './storage.js';

const industries = ['technology', 'professional', 'agriculture', 'lifescience'];
const extensions = new Set(['.pdf', '.doc', '.docx']);
const mimeTypes = new Set(['application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1, fields: 16, fieldSize: 16384 } });

class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function field(value: unknown, name: string, max = 200, required = true): string | null {
  const result = typeof value === 'string' ? value.trim() : '';
  if ((required && !result) || result.length > max) throw new RequestError(400, 'Invalid ' + name);
  return result || null;
}
function required(value: unknown, name: string, max = 200): string {
  return field(value, name, max)!;
}
function email(value: unknown): string {
  const result = required(value, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new RequestError(400, 'Invalid email');
  return result;
}
function uuid(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))
    throw new RequestError(400, 'Invalid ID');
  return value;
}
// The file name and declared type come from the sender, so check the first bytes too.
const signatures: Record<string, number[]> = {
  '.pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
  '.doc': [0xd0, 0xcf, 0x11, 0xe0],
  '.docx': [0x50, 0x4b, 0x03, 0x04]
};

// A short label for why the database failed, safe to show: never the message itself.
function databaseProblem(error: unknown): string {
  const text = error instanceof Error ? error.message : '';
  if (/Environment variable not found/.test(text)) return 'a database setting is missing';
  if (/must start with the protocol|invalid port|Error parsing connection string|invalid domain/i.test(text)) return 'the database address is badly formed';
  if (/Tenant or user not found/i.test(text)) return 'the database user or region in the address is wrong';
  if (/Authentication failed|password authentication/i.test(text)) return 'the database password is wrong';
  if (/Can't reach database server|Timed out|ENOTFOUND/i.test(text)) return 'the database server cannot be reached';
  if (/Query Engine|libquery_engine/i.test(text)) return 'the database engine is missing from the build';
  if (/prepared statement/i.test(text)) return 'add ?pgbouncer=true to the database address';
  return 'unknown database error';
}

type Options = { prisma: PrismaClient; storage: ResumeStorage; trustProxy?: number; adminOneOpen?: boolean };

export function createApp({ prisma, storage, trustProxy = 0, adminOneOpen = false }: Options) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  const limiter = (limit: number) => rateLimit({ windowMs: 15 * 60 * 1000, limit,
    standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Try again later.' } });
  const submissions = limiter(10);
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  });
  app.get('/api/health/database', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'connected', checkedAt: new Date().toISOString() });
    } catch (error) {
      console.error('Database check failed:', error instanceof Error ? error.message : error);
      res.status(503).json({ status: 'error', problem: databaseProblem(error) });
    }
  });
  app.get('/api/jobs', async (req, res) => {
    if (req.query.status !== undefined && req.query.status !== 'open') throw new RequestError(400, 'Invalid status');
    const where: Prisma.JobWhereInput = { status: 'open' };
    if (req.query.industry) {
      const industry = required(req.query.industry, 'industry');
      if (!industries.includes(industry)) throw new RequestError(400, 'Invalid industry');
      where.industry = industry;
    }
    if (req.query.location) where.location = { contains: required(req.query.location, 'location'), mode: 'insensitive' };
    if (req.query.type) where.employmentType = required(req.query.type, 'type');
    if (req.query.mode) where.workMode = required(req.query.mode, 'mode');
    if (req.query.level) where.level = required(req.query.level, 'level');
    if (req.query.q) {
      const q = required(req.query.q, 'search');
      where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } },
        { skills: { has: q } }];
    }
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0)
      throw new RequestError(400, 'Invalid pagination');
    const [total, jobs] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.findMany({ where, take: limit, skip: offset, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] })
    ]);
    res.json({ jobs: jobs.map(jobView), total, limit, offset });
  });
  app.get('/api/jobs/:id', async (req, res) => {
    const job = await prisma.job.findFirst({ where: { id: uuid(req.params.id), status: 'open' } });
    if (!job) throw new RequestError(404, 'Job not found');
    res.json(jobView(job));
  });

  async function submit(body: Record<string, unknown>, file: Express.Multer.File | undefined, jobId?: string) {
    if (!file) throw new RequestError(400, 'Resume is required');
    const ext = path.extname(file.originalname).toLowerCase();
    if (!extensions.has(ext) || !mimeTypes.has(file.mimetype)) throw new RequestError(400, 'Use a PDF, DOC or DOCX resume');
    if (body.consent !== 'true') throw new RequestError(400, 'Consent is required');
    if (!signatures[ext].every((byte, i) => file.buffer[i] === byte)) throw new RequestError(400, 'The resume file is not a valid PDF, DOC or DOCX');
    const candidate = {
      name: required(body.name, 'name', 120), email: email(body.email),
      phone: field(body.phone, 'phone', 40, false), location: field(body.location, 'location', 120, false),
      targetRole: field(body.targetRole, 'target role', 120, false),
      skills: (field(body.skills, 'skills', 1000, false) || '').split(',').map(s => s.trim()).filter(Boolean),
      experience: field(body.experience, 'experience', 120, false),
      linkedinUrl: field(body.linkedinUrl, 'LinkedIn URL', 500, false),
      workAuthorization: field(body.workAuthorization, 'work authorization', 120, false)
    };
    const objectPath = randomUUID() + ext;
    let uploaded = false;
    try {
      return await prisma.$transaction(async tx => {
        if (jobId && !await tx.job.findFirst({ where: { id: jobId, status: 'open' } }))
          throw new RequestError(404, 'Job not found');
        const person = await tx.candidate.upsert({ where: { email: candidate.email }, create: candidate, update: {} });
        if (jobId && await tx.application.findUnique({ where: { candidateId_jobId: { candidateId: person.id, jobId } } }))
          throw new RequestError(409, 'An application already exists for this job');
        await storage.upload(file, objectPath);
        uploaded = true;
        const resume = await tx.resume.create({ data: { candidateId: person.id, objectPath,
          originalName: path.basename(file.originalname), contentType: file.mimetype,
          sizeBytes: file.size, consentVersion: 'draft-v1' } });
        if (!jobId) return resume.id;
        const application = await tx.application.create({ data: { candidateId: person.id, jobId, resumeId: resume.id } });
        return application.id;
      }, { timeout: 30000 });
    } catch (error) {
      if (uploaded) {
        try { await storage.remove(objectPath); } catch { console.error('Resume cleanup required:', objectPath); }
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new RequestError(409, 'An application already exists for this job');
      throw error;
    }
  }
  app.post('/api/jobs/:id/applications', submissions, upload.single('resume'), async (req, res) => {
    const reference = await submit(req.body, req.file, uuid(req.params.id));
    res.status(201).json({ reference });
  });
  app.post('/api/resumes', submissions, upload.single('resume'), async (req, res) => {
    const reference = await submit(req.body, req.file);
    res.status(201).json({ reference });
  });
  app.post('/api/inquiries', submissions, async (req, res) => {
    const b = req.body || {};
    const industry = required(b.industry, 'industry');
    if (!industries.includes(industry)) throw new RequestError(400, 'Invalid industry');
    // Job seekers use the same form and have no company.
    const seeker = b.source === 'job-seeker';
    const inquiry = await prisma.inquiry.create({ data: {
      name: required(b.name, 'name', 120), company: seeker ? 'Job seeker' : required(b.company, 'company', 160),
      email: email(b.email), phone: field(b.phone, 'phone', 40, false), industry,
      service: required(b.service, 'service', 120), role: field(b.role, 'role', 160, false),
      employmentType: field(b.employmentType, 'employment type', 80, false),
      experience: field(b.experience, 'experience', 120, false), location: field(b.location, 'location', 120, false),
      message: required(b.message, 'message', 5000), source: field(b.source, 'source', 120, false) || 'website'
    } });
    res.status(201).json({ reference: inquiry.id });
  });
  // each admin has its own routes; removing one means deleting its file and this line
  // Admin 1 has no sign-in and lists draft jobs, so it stays off unless switched on.
  if (adminOneOpen) app.use('/api/admin-1', adminOne(prisma));
  app.use((_req, res) => { res.status(404).json({ error: 'Not found' }); });
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof RequestError) { res.status(error.status).json({ error: error.message }); return; }
    if (error instanceof multer.MulterError) { res.status(400).json({ error: 'Invalid upload or resume exceeds 4 MB' }); return; }
    if (error.type === 'entity.parse.failed') { res.status(400).json({ error: 'Invalid JSON' }); return; }
    console.error('Request failed:', error.message);
    res.status(500).json({ error: 'Unable to complete request' });
  };
  app.use(errors);
  return app;
}
