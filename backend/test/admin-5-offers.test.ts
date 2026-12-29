// Offers through the API, against a real local database and a fake mail server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/create-app.js';
import { createMailer, type Mail } from '../src/mail.js';
import { fill, pdf } from '../src/admins/admin-5/letter.js';

test('letters', async () => {
  const values = { name: 'A', job: 'B', location: 'C', type: 'D', salary: '$1', joining: 'J', project: '', date: 'T' };
  assert.equal(fill('Hi {name}, {job} {salary}', values), 'Hi A, B $1');
  assert.throws(() => fill('Hi {nmae}', values), /Unknown field/);
  // long words, many pages and letters the font lacks must not break the file
  const file = await pdf(('word '.repeat(2000) + '\n' + 'x'.repeat(400) + '\n₹ 漢字 😀'), 'January 1, 2027');
  assert.equal(file.subarray(0, 4).toString(), '%PDF');
  assert.equal(createMailer({}), undefined);
});

const url = process.env.TEST_DATABASE_URL;
if (url && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local test database');

test('offers', { skip: !url }, async t => {
  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = randomUUID().slice(0, 8);
  const person = (role: string) => prisma.staff.create({ data: { authUserId: randomUUID(), email: `off-${role}-${run}@example.test`, name: 'Off ' + role, role } });
  const boss = await person('super_admin'), recruiter = await person('recruiter'), interviewer = await person('interviewer');
  const sent: Mail[] = [];
  let broken = false;
  const serve = async (mail: boolean) => {
    const app = createApp({ prisma,
      identity: { verify: async token => ({ id: token }), invite: async () => randomUUID(), setBanned: async () => {} },
      storage: { upload: async () => {}, remove: async () => {} },
      mailer: mail ? { send: async m => { await new Promise(r => setTimeout(r, 100)); if (broken) throw new Error('down'); sent.push(m); return 'id-' + sent.length; } } : undefined });
    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => server.once('listening', () => resolve()));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No address');
    const call = (path: string, method = 'GET', body?: unknown, who = recruiter.authUserId) =>
      fetch(`http://127.0.0.1:${address.port}/api/admin-5/${path}`, { method,
        headers: { Authorization: 'Bearer ' + who, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { server, call };
  };
  const { server, call } = await serve(true);
  const plain = await serve(false);
  const job = await prisma.job.create({ data: { title: 'Off ' + run, industry: 'technology', location: 'Austin, TX', employmentType: 'Permanent',
    workMode: 'Hybrid', level: 'Mid', experience: '3 years', description: 'Test', status: 'open' } });
  const applicant = async (stage = 'Selected') => {
    const key = randomUUID().slice(0, 8);
    const c = await prisma.candidate.create({ data: { name: 'Off Person ' + key, email: `off-${key}@example.test` } });
    const r = await prisma.resume.create({ data: { candidateId: c.id, objectPath: key + '.pdf', originalName: 'cv.pdf', contentType: 'application/pdf', sizeBytes: 1, consentVersion: 'draft-v1' } });
    return { ...await prisma.application.create({ data: { candidateId: c.id, jobId: job.id, resumeId: r.id, stage } }), email: c.email };
  };
  const wording = { salary: '$95,000', joining: '2027-02-01', project: '', body: 'Dear {name}, {job}: {salary} from {joining}.' };
  const make = async (applicationId: string) => (await (await call('offers', 'POST', { applicationId, ...wording })).json() as { id: string }).id;
  const row = (id: string) => prisma.offer.findUniqueOrThrow({ where: { id }, include: { application: true } });
  const as = boss.authUserId;

  try {
    const app = await applicant();
    let id = '';
    await t.test('only a selected person gets an offer, and a misspelt field is refused', async () => {
      assert.equal((await call('offers', 'POST', { applicationId: (await applicant('Screening')).id, ...wording })).status, 409);
      assert.equal((await call('offers', 'POST', { applicationId: app.id, ...wording, body: 'Dear {nmae}' })).status, 400);
      assert.equal((await call('offers', 'POST', { applicationId: app.id, ...wording, joining: '2027-02-31' })).status, 400);
      assert.equal((await call('offers', 'POST', { applicationId: app.id, ...wording }, interviewer.authUserId)).status, 403);
      id = await make(app.id);
      assert.equal((await row(id)).application.stage, 'Offer');
      const data = await (await call('data')).json() as { offers: { id: string; letter: string }[]; mail: boolean };
      assert.match(data.offers.find(o => o.id === id)!.letter, /: \$95,000 from February 1, 2027\./);
      assert.equal(data.mail, true);
      assert.deepEqual((await (await call('data', 'GET', undefined, interviewer.authUserId)).json() as { offers: unknown[] }).offers, []);
    });
    await t.test('nothing is sent before approval, only a super admin approves, and only the letter they read', async () => {
      assert.equal((await call(`offers/${id}/send`, 'POST')).status, 409);
      assert.equal((await call(`offers/${id}/approve`, 'POST', { revision: 1 })).status, 403);
      assert.equal((await call(`offers/${id}/submit`, 'POST')).status, 200);
      assert.equal((await call('offers/' + id, 'PATCH', { ...wording, salary: '$99,000' })).status, 200);
      assert.equal((await call(`offers/${id}/approve`, 'POST', { revision: 1 }, as)).status, 409);
      assert.equal(sent.length, 0);
    });
    await t.test('approval emails the letter once; a failed email can be retried', async () => {
      broken = true;
      const failed = await (await call(`offers/${id}/approve`, 'POST', { revision: 2 }, as)).json() as { sent: boolean; error: string };
      assert.equal(failed.sent, false);
      assert.match(failed.error, /could not be sent/);
      assert.equal((await row(id)).status, 'approved');
      broken = false;
      const both = await Promise.all([call(`offers/${id}/send`, 'POST'), call(`offers/${id}/send`, 'POST')]);
      assert.deepEqual(both.map(r => r.status).sort(), [200, 409]);
      assert.equal(sent.length, 1);
      assert.equal(sent[0].to, app.email);
      assert.equal(sent[0].attachments![0].content.subarray(0, 4).toString(), '%PDF');
      assert.deepEqual([(await row(id)).status, (await row(id)).sentVia], ['sent', 'email']);
      assert.equal((await call('offers/' + id, 'PATCH', wording)).status, 409);
      const file = await (await call(`offers/${id}/letter`)).json() as { name: string; pdf: string };
      assert.match(file.name, /^Offer - .*\.pdf$/);
      assert.equal(Buffer.from(file.pdf, 'base64').subarray(0, 4).toString(), '%PDF');
    });
    await t.test('accepted, documents, onboarding, joined', async () => {
      const stage = (next: string) => call(`applications/${app.id}/stage`, 'PATCH', { stage: next });
      assert.equal((await stage('Onboarding')).status, 409);
      assert.equal((await call(`offers/${id}/response`, 'POST', { response: 'accepted' })).status, 200);
      await Promise.all(['ID proof', 'Bank form'].map(item => call(`offers/${id}/checklist`, 'PATCH', { item, done: true })));
      assert.deepEqual((await row(id)).checklist, { 'ID proof': true, 'Bank form': true });
      assert.equal((await call('offers/' + id, 'PATCH', { joining: '2027-03-01', project: 'Alpha' })).status, 200);
      assert.equal((await row(id)).status, 'accepted');
      assert.equal((await call(`offers/${id}/withdraw`, 'POST')).status, 403);
      assert.equal((await stage('Onboarding')).status, 200);
      assert.equal((await stage('Joined')).status, 200);
      assert.equal((await call(`offers/${id}/withdraw`, 'POST', undefined, as)).status, 409);
    });
    await t.test('going back or rejecting takes the offer back; offering again needs new approval', async () => {
      const next = await applicant();
      const offer = await make(next.id);
      await call(`offers/${offer}/approve`, 'POST', { revision: 1 }, as);
      assert.equal((await call(`applications/${next.id}/stage`, 'PATCH', { stage: 'Interview', reason: 'Another round' })).status, 200);
      assert.equal((await row(offer)).status, 'withdrawn');
      assert.equal((await call('offers/' + offer, 'PATCH', wording)).status, 409);
      await prisma.application.update({ where: { id: next.id }, data: { stage: 'Selected' } });
      assert.equal((await call('offers/' + offer, 'PATCH', wording)).status, 200);
      const again = await row(offer);
      assert.deepEqual([again.status, again.currentRevision, again.approvedRevision, again.application.stage], ['draft', 2, null, 'Offer']);
      assert.equal((await call(`applications/${next.id}/stage`, 'PATCH', { outcome: 'rejected', reason: 'Test' })).status, 200);
      assert.equal((await row(offer)).status, 'withdrawn');
      assert.equal((await call(`offers/${offer}/approve`, 'POST', { revision: 2 }, as)).status, 409);
    });
    await t.test('without email: approve, download, mark as sent by hand', async () => {
      const offer = await make((await applicant()).id);
      const approved = await (await plain.call(`offers/${offer}/approve`, 'POST', { revision: 1 }, as)).json() as { sent: boolean; error?: string };
      assert.deepEqual(approved, { sent: false });
      assert.equal((await plain.call(`offers/${offer}/send`, 'POST')).status, 409);
      assert.equal((await plain.call(`offers/${offer}/mark-sent`, 'POST')).status, 200);
      assert.equal((await row(offer)).sentVia, 'manual');
    });
  } finally {
    server.close();
    plain.server.close();
    await prisma.$disconnect();
  }
});
