import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { createResumeStorage } from './storage.js';

const prisma = new PrismaClient();
const port = Number(process.env.PORT || 4000);
// Only this machine can connect unless the host is opened (HOST, or NODE_ENV=production).
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const app = createApp({ prisma, storage: createResumeStorage(), adminToken: process.env.ADMIN_TOKEN,
  trustProxy: Number(process.env.TRUST_PROXY || 0) });
const server = app.listen(port, host, () => {
  console.log('Merit Group API listening on ' + host + ':' + port);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => { void prisma.$disconnect().finally(() => process.exit(0)); }));
}
