// The candidate's offer link, their applications, deleting personal data and the virus check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/create-app.js';
import { createScanner } from '../src/scan.js';

const url = process.env.TEST_DATABASE_URL;
if (url && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local test database');

test('offer link, my applications, erasure and scanning', { skip: !url }, async t => {
  assert.equal(createScanner({}), undefined);
  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = randomUUID().slice(0, 8);
  const person = (role: string) => prisma.staff.create({ data: { authUserId: randomUUID(), email: `ln-${role}-${run}@example.test`, name: 'Ln ' + role, role } });
  const boss = await person('super_admin'), recruiter = await person('recruiter');
  const files = new Set<string>(), removedLogins: string[] = [];
  const email = `ln-${run}@example.test`, authId = randomUUID();
  let verdict: 'clean' | 'infected' | 'down' = 'clean';
  const app = createApp({ prisma,
    identity: { verify: async token => ({ id: token }), invite: async () => randomUUID(), setBanned: async () => {}, remove: async id => { removedLogins.push(id); } },
    candidates: { verify: async token => token === 'me' ? { id: authId, email, confirmed: true } : token === 'other' ? { id: randomUUID(), email: 'x' + email, confirmed: true } : null },
    storage: { upload: async (_f, p) => { files.add(p); }, remove: async p => { files.delete(p); }, link: async p => 'https://files.test/' + p },
    scanner: { clean: async () => { if (verdict === 'down') throw new Error('offline'); return verdict === 'clean'; } } });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const base = `http://127.0.0.1:${address.port}/api/`;
  const call = (path: string, method = 'GET', body?: unknown, who?: string) => fetch(base + path, { method,
    headers: { ...(who ? { Authorization: 'Bearer ' + who } : {}), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const form = (fields: Record<string, string>, file?: [string, string, string]) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(fields)) data.set(k, v);
    if (file) data.set(file[0], new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), file[2]);
    return data;
  };
  const pdfFile = (field: string): [string, string, string] => [field, '', 'letter.pdf'];
  const job = await prisma.job.create({ data: { title: 'Ln ' + run, industry: 'technology', location: 'Austin, TX', employmentType: 'Permanent',
    workMode: 'Hybrid', level: 'Mid', experience: '3 years', description: 'Test', status: 'open' } });

  try {
    let applicationId = '', candidateId = '';
    await t.test('an infected file, or one that could not be checked, is refused', async () => {
      const apply = () => call(`jobs/${job.id}/applications`, 'POST', form({ name: 'Link Person', consent: 'true', phone: '555' }, pdfFile('resume')), 'me');
      verdict = 'infected';
      assert.equal((await apply()).status, 400);
      verdict = 'down';
      assert.equal((await apply()).status, 503);
      assert.equal(files.size, 0);
      verdict = 'clean';
      const ok = await apply();
      assert.equal(ok.status, 201);
      applicationId = (await ok.json() as { reference: string }).reference;
      candidateId = (await prisma.application.findUniqueOrThrow({ where: { id: applicationId } })).candidateId;
    });
    await t.test('my applications shows only my own, without staff details', async () => {
      assert.equal((await call('me/applications')).status, 401);
      assert.deepEqual(await (await call('me/applications', 'GET', undefined, 'other')).json(), { applications: [] });
      const mine = (await (await call('me/applications', 'GET', undefined, 'me')).json() as { applications: object[] }).applications;
      assert.equal(mine.length, 1);
      assert.deepEqual(Object.keys(mine[0]).sort(), ['applied', 'interview', 'job', 'location', 'reference', 'status']);
    });

    await prisma.application.update({ where: { id: applicationId }, data: { stage: 'Selected' } });
    const offerId = (await (await call('admin-5/offers', 'POST', { applicationId, salary: '$1', joining: '2027-02-01', body: 'Hi {name}, {salary}' }, recruiter.authUserId)).json() as { id: string }).id;
    let token = '';
    const link = async () => (await (await call(`admin-5/offers/${offerId}/link`, 'POST', undefined, recruiter.authUserId)).json() as { token: string }).token;
    const respond = (fields: Record<string, string>, withFile = false) => call('offer/response', 'POST', form(fields, withFile ? pdfFile('signed') : undefined));

    await t.test('the link works only for a sent offer, and only the newest one', async () => {
      assert.equal((await call(`admin-5/offers/${offerId}/link`, 'POST', undefined, recruiter.authUserId)).status, 409);
      await call(`admin-5/offers/${offerId}/approve`, 'POST', { revision: 1 }, boss.authUserId);
      await call(`admin-5/offers/${offerId}/mark-sent`, 'POST', undefined, recruiter.authUserId);
      const old = await link();
      token = await link();
      assert.equal((await call('offer', 'POST', { token: old })).status, 404);
      assert.equal((await call('offer', 'POST', { token: 'x'.repeat(43) })).status, 404);
      const view = await (await call('offer', 'POST', { token })).json() as Record<string, unknown>;
      assert.equal(view.letter, 'Hi Link Person, $1');
      assert.notEqual((await prisma.offer.findUniqueOrThrow({ where: { id: offerId } })).linkHash, token);
    });
    await t.test('accept with a typed name, then return the signed copy', async () => {
      assert.equal((await respond({ token, response: 'accepted', name: '' })).status, 400);
      assert.equal((await respond({ token, response: 'accepted', name: 'Link Person' })).status, 200);
      assert.equal((await respond({ token, response: 'declined' })).status, 409);
      verdict = 'infected';
      assert.equal((await respond({ token, response: 'accepted' }, true)).status, 400);
      verdict = 'clean';
      assert.equal((await respond({ token, response: 'accepted' }, true)).status, 200);
      assert.equal((await respond({ token, response: 'accepted' }, true)).status, 409);
      const offer = await prisma.offer.findUniqueOrThrow({ where: { id: offerId } });
      assert.deepEqual([offer.status, offer.acceptedName, offer.signedPath?.startsWith('offers/')], ['accepted', 'Link Person', true]);
      assert.equal((await call(`admin-5/offers/${offerId}/signed`, 'GET', undefined, recruiter.authUserId)).status, 200);
      assert.equal(files.size, 2);
    });
    await t.test('only a super admin deletes personal data, and nothing personal is left', async () => {
      await call(`admin-5/candidates/${candidateId}/notes`, 'POST', { text: 'Private note' }, recruiter.authUserId);
      assert.equal((await call(`admin-5/candidates/${candidateId}/erase`, 'POST', undefined, recruiter.authUserId)).status, 403);
      assert.equal((await call(`admin-5/candidates/${candidateId}/erase`, 'POST', undefined, boss.authUserId)).status, 200);
      const gone = await prisma.candidate.findUniqueOrThrow({ where: { id: candidateId }, include: {
        resumes: true, notes: true, account: true, applications: { include: { details: true, offer: { include: { revisions: true } } } } } });
      assert.doesNotMatch(JSON.stringify(gone), /Link Person|Private note|letter\.pdf|555|\$1/);
      assert.doesNotMatch(JSON.stringify(gone), new RegExp(email));
      assert.equal(gone.applications[0].details?.outcome, 'withdrawn');
      assert.equal(files.size, 0);
      assert.deepEqual(removedLogins, [authId]);
      assert.equal((await call('offer', 'POST', { token })).status, 404);
      assert.equal((await call(`admin-5/candidates/${candidateId}`, 'PATCH', { name: 'Back', email }, boss.authUserId)).status, 409);
      assert.equal((await call(`admin-5/applications/${applicationId}/stage`, 'PATCH', { outcome: 'active', reason: 'x' }, boss.authUserId)).status, 409);
      assert.equal((await call(`admin-5/candidates/${candidateId}/erase`, 'POST', undefined, boss.authUserId)).status, 409);
    });
  } finally {
    server.close();
    await prisma.$disconnect();
  }
});
