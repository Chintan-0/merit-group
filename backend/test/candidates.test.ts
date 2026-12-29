// Candidate sign-in against a real database. Skipped unless TEST_DATABASE_URL is set,
// and it refuses anything that is not on this computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/create-app.js';
import type { CandidateIdentity } from '../src/candidates.js';
import type { Identity } from '../src/admins/admin-5/identity.js';

const url = process.env.TEST_DATABASE_URL;
if (url && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local test database');

test('applying with candidate sign-in', { skip: !url }, async t => {
  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = randomUUID().slice(0, 8);
  const mail = (who: string) => `${who}-${run}@example.test`;
  const accounts = new Map<string, { id: string; email: string; confirmed: boolean }>();
  const account = (token: string, email: string, confirmed = true) => { accounts.set(token, { id: randomUUID(), email, confirmed }); return token; };
  const candidates: CandidateIdentity = { verify: async token => accounts.get(token) ?? null };
  const identity: Identity = { verify: async token => ({ id: accounts.get(token)!.id }), invite: async () => randomUUID(), setBanned: async () => {} };
  let uploads = 0;
  const storage = { upload: async () => { uploads++; }, remove: async () => {} };
  const app = createApp({ prisma, storage, candidates, identity });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', () => resolve()));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/`;
  const job = (title: string) => prisma.job.create({ data: { title, industry: 'technology', location: 'Austin', employmentType: 'Permanent',
    workMode: 'Remote', level: 'Mid', experience: '1', description: 'test', status: 'open' } });
  const [first, second] = [await job('Candidate test A ' + run), await job('Candidate test B ' + run)];
  const apply = (jobId: string, token?: string, extra: Record<string, string> = {}) => {
    const body = new FormData();
    for (const [k, v] of Object.entries({ name: 'Cara Test', email: 'typed@example.test', consent: 'true', ...extra })) body.set(k, v);
    body.set('resume', new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), 'cv.pdf');
    return fetch(`${base}jobs/${jobId}/applications`, { method: 'POST', body, headers: token ? { Authorization: 'Bearer ' + token } : {} });
  };
  const me = async (token: string) => (await (await fetch(base + 'me', { headers: { Authorization: 'Bearer ' + token } })).json()) as { email: string; phone: string; applied: string[] };

  try {
    await t.test('nobody signed out, unknown or unconfirmed can apply, and nothing is stored', async () => {
      assert.equal((await apply(first.id)).status, 401);
      assert.equal((await apply(first.id, 'made-up')).status, 401);
      assert.equal((await apply(first.id, account('unconfirmed', mail('new'), false))).status, 403);
      assert.equal(uploads, 0);
    });
    const cara = account('cara', mail('cara'));
    await t.test('the application takes the account email, not the typed one', async () => {
      assert.equal((await apply(first.id, cara, { phone: '555' })).status, 201);
      assert.equal(await prisma.candidate.count({ where: { email: 'typed@example.test', createdAt: { gte: first.createdAt } } }), 0);
      assert.deepEqual(await me(cara), { email: mail('cara'), name: 'Cara Test', phone: '555', location: '', applied: [first.id] });
    });
    await t.test('a second job uses the same record and keeps details left blank', async () => {
      assert.equal((await apply(second.id, cara)).status, 201);
      assert.equal(await prisma.candidate.count({ where: { email: mail('cara') } }), 1);
      assert.equal((await me(cara)).phone, '555');
      assert.equal((await apply(second.id, cara)).status, 409);
    });
    await t.test('a confirmed email takes over an earlier application made without an account', async () => {
      const old = await prisma.candidate.create({ data: { name: 'Earlier', email: mail('old') } });
      assert.equal((await apply(first.id, account('old', mail('old')))).status, 201);
      assert.equal((await prisma.candidateAccount.findUnique({ where: { candidateId: old.id } }))?.authUserId, accounts.get('old')!.id);
    });
    await t.test('a second account cannot take or read a linked record', async () => {
      const other = account('other', mail('cara'));
      assert.equal((await apply(second.id, other)).status, 409);
      const seen = await me(other);
      assert.deepEqual([seen.phone, seen.applied], ['', []]);
    });
    await t.test('a candidate sign-in opens nothing in the admin', async () => {
      assert.equal((await fetch(base + 'admin-5/me', { headers: { Authorization: 'Bearer ' + cara } })).status, 403);
    });
  } finally {
    server.close();
    await prisma.$disconnect();
  }
});
