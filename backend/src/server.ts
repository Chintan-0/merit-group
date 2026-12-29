import 'dotenv/config';
// Vercel finds an Express app by an express import in the entry file.
import 'express';
import { PrismaClient } from '@prisma/client';
import { createApp } from './create-app.js';
import { createIdentity } from './admins/admin-5/identity.js';
import { createResumeStorage } from './storage.js';
import { createCandidateIdentity } from './candidates.js';
import { createMailer } from './mail.js';
import { createScanner } from './scan.js';

const prisma = new PrismaClient();
const port = Number(process.env.PORT || 4000);
// Only this machine can connect unless the host is opened (HOST, or NODE_ENV=production).
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const app = createApp({ prisma, storage: createResumeStorage(),
  trustProxy: Number(process.env.TRUST_PROXY || 0), identity: createIdentity(), mailer: createMailer(), scanner: createScanner(),
  candidates: process.env.CANDIDATE_SIGNIN === 'required' ? createCandidateIdentity() : undefined });
const server = app.listen(port, host, () => {
  console.log('Merit Group API listening on ' + host + ':' + port);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => { void prisma.$disconnect().finally(() => process.exit(0)); }));
}
