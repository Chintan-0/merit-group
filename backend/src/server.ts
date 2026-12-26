import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { createResumeStorage } from './storage.js';

const prisma = new PrismaClient();
const port = Number(process.env.PORT || 4000);
const server = createApp({ prisma, storage: createResumeStorage() }).listen(port, '127.0.0.1', () => {
  console.log('Merit Group API listening on port ' + port);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => { void prisma.$disconnect().finally(() => process.exit(0)); }));
}
