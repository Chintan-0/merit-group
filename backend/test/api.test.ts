import test from 'node:test';
import assert from 'node:assert/strict';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import type { ResumeStorage } from '../src/storage.js';

async function withApp(prisma: unknown, storage: ResumeStorage, fn: (base: string) => Promise<void>) {
  const server = createApp({ prisma: prisma as PrismaClient, storage }).listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  try { await fn('http://127.0.0.1:' + address.port); }
  finally { await new Promise<void>(resolve => server.close(() => resolve())); }
}
const storage: ResumeStorage = {
  async upload() { throw new Error('Unexpected upload'); },
  async remove() {}
};
test('health checks Prisma connectivity', async () => {
  await withApp({ $queryRaw: async () => [1] }, storage, async base => {
    const response = await fetch(base + '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });
});
test('job list matches Next.js job fields', async () => {
  const prisma = { job: {
    count: async () => 1,
    findMany: async () => [{ id: 'id', title: 'Analyst', industry: 'professional', location: 'Remote',
      employmentType: 'Permanent', workMode: 'Remote', level: 'Mid', experience: '3 years',
      description: 'Role', skills: [], status: 'open', createdAt: new Date() }]
  } };
  await withApp(prisma, storage, async base => {
    const response = await fetch(base + '/api/jobs?industry=professional');
    const body = await response.json() as { jobs: { type: string; mode: string; desc: string }[] };
    assert.equal(response.status, 200);
    assert.equal(body.jobs[0].type, 'Permanent');
    assert.equal(body.jobs[0].mode, 'Remote');
    assert.equal(body.jobs[0].desc, 'Role');
  });
});
test('invalid filters and missing consent are rejected', async () => {
  await withApp({}, storage, async base => {
    assert.equal((await fetch(base + '/api/jobs?industry=invalid')).status, 400);
    const form = new FormData();
    form.set('name', 'Test');
    form.set('email', 'test@example.com');
    form.set('resume', new Blob(['test'], { type: 'application/pdf' }), 'resume.pdf');
    assert.equal((await fetch(base + '/api/resumes', { method: 'POST', body: form })).status, 400);
  });
});
test('inquiry is persisted through Prisma', async () => {
  const prisma = { inquiry: { create: async ({ data }: { data: { email: string } }) => {
    assert.equal(data.email, 'test@example.com'); return { id: 'inquiry' };
  } } };
  await withApp(prisma, storage, async base => {
    const response = await fetch(base + '/api/inquiries', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', company: 'Example', email: 'TEST@example.com',
        industry: 'technology', service: 'permanent-staffing', message: 'Hiring' }) });
    assert.equal(response.status, 201);
    assert.equal((await response.json() as { reference: string }).reference, 'inquiry');
  });
});

test('all jobs need the admin key', async () => {
  const prisma = { job: { count: async () => 0, findMany: async () => [] } };
  const server = createApp({ prisma: prisma as unknown as PrismaClient, storage, adminToken: 'key' }).listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const url = 'http://127.0.0.1:' + address.port + '/api/jobs?status=all';
  try {
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await fetch(url, { headers: { Authorization: 'Bearer wrong' } })).status, 401);
    assert.equal((await fetch(url, { headers: { Authorization: 'Bearer key' } })).status, 200);
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
});
test('a renamed file is not accepted as a resume', async () => {
  await withApp({}, storage, async base => {
    const form = new FormData();
    form.set('name', 'Test');
    form.set('email', 'test@example.com');
    form.set('consent', 'true');
    form.set('resume', new Blob(['not a pdf'], { type: 'application/pdf' }), 'resume.pdf');
    assert.equal((await fetch(base + '/api/resumes', { method: 'POST', body: form })).status, 400);
  });
});
test('submissions are rate limited', async () => {
  await withApp({}, storage, async base => {
    const post = () => fetch(base + '/api/inquiries', { method: 'POST' });
    for (let i = 0; i < 10; i++) assert.equal((await post()).status, 400);
    assert.equal((await post()).status, 429);
  });
});
