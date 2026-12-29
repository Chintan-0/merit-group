// Jobs, candidates, applications and inquiries through the API, against a real local database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/create-app.js';
import { move } from '../src/admins/admin-5/rules.js';

test('stage rules', () => {
  const at = (stage: string, outcome = 'active') => ({ stage, outcome });
  assert.deepEqual(move(at('Applied'), { stage: 'Screening' }, null), at('Screening'));
  assert.throws(() => move(at('Applied'), { stage: 'Interview' }, null), /reason/);
  assert.deepEqual(move(at('Applied'), { stage: 'Interview' }, 'Referred'), at('Interview'));
  assert.throws(() => move(at('Interview'), { stage: 'Screening' }, null), /reason/);
  assert.throws(() => move(at('Interview'), { stage: 'Offer' }, 'x'), /Selected/);
  assert.throws(() => move(at('Offer'), { stage: 'Onboarding' }, 'x'), /accepted offer/);
  assert.throws(() => move(at('Joined'), { outcome: 'rejected' }, 'x'), /final/);
  assert.throws(() => move(at('Screening'), { outcome: 'rejected' }, null), /reason/);
  assert.deepEqual(move(at('Screening'), { outcome: 'withdrawn' }, null), at('Screening', 'withdrawn'));
  assert.throws(() => move(at('Screening', 'rejected'), { stage: 'Interview' }, null), /Reopen/);
  assert.deepEqual(move(at('Screening', 'rejected'), { outcome: 'active' }, 'New information'), at('Screening'));
});

const url = process.env.TEST_DATABASE_URL;
if (url && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local test database');

test('Admin 5 records', { skip: !url }, async t => {
  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = randomUUID().slice(0, 8);
  const person = (role: string) => prisma.staff.create({ data: {
    authUserId: randomUUID(), email: `rec-${role}-${run}@example.test`, name: 'Rec ' + role, role } });
  const recruiter = await person('recruiter');
  const interviewer = await person('interviewer');
  const files: string[] = [];
  const app = createApp({ prisma,
    identity: { verify: async token => ({ id: token }), invite: async () => randomUUID(), setBanned: async () => {} },
    storage: { upload: async (_file, p) => { files.push(p); }, remove: async () => {}, link: async (p, name) => `https://files.test/${p}?download=${name}` } });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const base = `http://127.0.0.1:${address.port}/api`;
  const call = (path: string, method = 'GET', body?: unknown, who = recruiter.authUserId) =>
    fetch(`${base}/admin-5/${path}`, { method, headers: { Authorization: 'Bearer ' + who, ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const json = async <T = { id: string }>(r: Response) => await r.json() as T;
  type Data = { jobs: { id: string; status: string; industry: string }[];
    applications: { id: string; stage: string; outcome: string; recruiter: string; history: { text: string }[] }[];
    candidates: { id: string; notes: { text: string }[]; resumeId: string }[];
    inquiries: { id: string; status: string; owner: string; notes: string[] }[] };
  const data = async () => json<Data>(await call('data'));
  const job = { title: 'Test ' + run, industry: 'Technology', location: 'Remote', type: 'Contract', mode: 'Remote',
    level: 'Mid', experience: '3 years', description: 'Test', skills: 'SQL, Node', openings: 2, department: 'Data' };
  const resume = () => { const f = new FormData(); f.set('consent', 'true');
    f.set('resume', new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), 'cv.pdf'); return f; };

  try {
    let jobId = '', candidateId = '', applicationId = '';
    await t.test('a draft stays off the website until published; paused jobs take no applications', async () => {
      const made = await call('jobs', 'POST', job);
      assert.equal(made.status, 201);
      jobId = (await json(made)).id;
      assert.equal((await fetch(`${base}/jobs/${jobId}`)).status, 404);
      assert.equal((await call(`jobs/${jobId}/status`, 'POST', { status: 'paused' })).status, 409);
      assert.equal((await call(`jobs/${jobId}/status`, 'POST', { status: 'open' })).status, 200);
      assert.equal((await fetch(`${base}/jobs/${jobId}`)).status, 200);
      assert.equal((await call('jobs', 'POST', { ...job, level: 'Boss' })).status, 400);
    });
    await t.test('a website application appears with its history', async () => {
      const form = resume();
      form.set('name', 'Web Person'); form.set('email', `web-${run}@example.test`);
      const sent = await fetch(`${base}/jobs/${jobId}/applications`, { method: 'POST', body: form });
      assert.equal(sent.status, 201);
      applicationId = (await json<{ reference: string }>(sent)).reference;
      assert.equal((await prisma.application.findUnique({ where: { id: applicationId } }))?.jobTitle, job.title);
      const found = (await data()).applications.find(a => a.id === applicationId);
      assert.equal(found?.outcome, 'active');
      assert.deepEqual(found?.history.map(h => h.text), ['Application received']);
    });
    await t.test('stage, outcome and recruiter follow the rules', async () => {
      const stage = (body: unknown) => call(`applications/${applicationId}/stage`, 'PATCH', body);
      assert.equal((await stage({ stage: 'Screening' })).status, 200);
      assert.equal((await stage({ stage: 'Selected' })).status, 400);
      assert.equal((await stage({ outcome: 'rejected', reason: 'Not enough experience' })).status, 200);
      assert.equal((await stage({ stage: 'Interview' })).status, 409);
      assert.equal((await stage({ outcome: 'active', reason: 'Second look' })).status, 200);
      assert.equal((await call(`applications/${applicationId}/assign`, 'PATCH', { recruiterId: interviewer.id })).status, 400);
      assert.equal((await call(`applications/${applicationId}/assign`, 'PATCH', { recruiterId: recruiter.id })).status, 200);
      const found = (await data()).applications.find(a => a.id === applicationId)!;
      assert.equal(found.recruiter, recruiter.name);
      assert.deepEqual(found.history.map(h => h.text),
        ['Application received', 'Moved to Screening', 'Marked rejected', 'Reopened', 'Recruiter changed']);
      const log = JSON.stringify(await prisma.activity.findMany({ where: { entityId: applicationId } }));
      assert.ok(!log.includes('experience') && !log.includes('Second look'), 'reasons stay out of the permanent log');
    });
    await t.test('a candidate added by staff needs a resume with consent before applying', async () => {
      const made = await call('candidates', 'POST', { name: 'Staff Added', email: `add-${run}@example.test`, skills: 'A, B' });
      candidateId = (await json(made)).id;
      assert.equal((await call('candidates', 'POST', { name: 'Again', email: `add-${run}@example.test` })).status, 409);
      assert.equal((await call(`candidates/${candidateId}/applications`, 'POST', { jobId })).status, 409);
      const noConsent = resume(); noConsent.delete('consent');
      assert.equal((await call(`candidates/${candidateId}/resumes`, 'POST', noConsent)).status, 400);
      const uploaded = await call(`candidates/${candidateId}/resumes`, 'POST', resume());
      assert.equal(uploaded.status, 201);
      assert.equal((await call(`candidates/${candidateId}/applications`, 'POST', { jobId })).status, 201);
      assert.equal((await call(`candidates/${candidateId}/applications`, 'POST', { jobId })).status, 409);
      const link = await call(`resumes/${(await json(uploaded)).id}/link`);
      assert.match((await json<{ url: string }>(link)).url, /^https:\/\/files\.test\/.+\?download=cv\.pdf$/);
      assert.equal((await call(`candidates/${candidateId}/notes`, 'POST', { text: 'Called' })).status, 201);
    });
    await t.test('inquiries can be followed up', async () => {
      const sent = await fetch(`${base}/inquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Emp', company: 'Co ' + run, email: 'emp@example.test', industry: 'technology', service: 's', message: 'm' }) });
      const id = (await json<{ reference: string }>(sent)).reference;
      assert.equal((await call(`inquiries/${id}`, 'PATCH', { status: 'Contacted', ownerId: recruiter.id })).status, 200);
      assert.equal((await call(`inquiries/${id}/notes`, 'POST', { text: 'Left a message' })).status, 201);
      const found = (await data()).inquiries.find(q => q.id === id)!;
      assert.deepEqual([found.status, found.owner, found.notes], ['Contacted', recruiter.name, ['Left a message']]);
    });
    await t.test('an interviewer sees none of it and can change nothing', async () => {
      const seen = await json<Data>(await call('data', 'GET', undefined, interviewer.authUserId));
      assert.deepEqual([seen.jobs, seen.candidates, seen.applications, seen.inquiries], [[], [], [], []]);
      for (const [path, method] of [['jobs', 'POST'], ['candidates', 'POST'], [`candidates/${candidateId}/notes`, 'POST'],
        [`applications/${applicationId}/stage`, 'PATCH'], [`resumes/${randomUUID()}/link`, 'GET']]) {
        assert.equal((await call(path, method, method === 'GET' ? undefined : {}, interviewer.authUserId)).status, 403, path);
      }
    });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await prisma.$disconnect();
  }
});
