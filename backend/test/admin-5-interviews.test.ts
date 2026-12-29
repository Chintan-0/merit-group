// Interviews through the API, against a real local database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/create-app.js';

const url = process.env.TEST_DATABASE_URL;
if (url && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local test database');

test('interviews', { skip: !url }, async t => {
  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = randomUUID().slice(0, 8);
  const person = (role: string, n = 1) => prisma.staff.create({ data: {
    authUserId: randomUUID(), email: `int-${role}${n}-${run}@example.test`, name: `Int ${role} ${n}`, role } });
  const recruiter = await person('recruiter');
  const mine = await person('interviewer');
  const other = await person('interviewer', 2);
  const app = createApp({ prisma,
    identity: { verify: async token => ({ id: token }), invite: async () => randomUUID(), setBanned: async () => {} },
    storage: { upload: async () => {}, remove: async () => {}, link: async p => 'https://files.test/' + p } });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const call = (path: string, method = 'GET', body?: unknown, who = recruiter.authUserId) =>
    fetch(`http://127.0.0.1:${address.port}/api/admin-5/${path}`, { method,
      headers: { Authorization: 'Bearer ' + who, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  type Data = { interviews: { id: string; status: string; feedback: string; when: string; interviewer: string }[];
    candidates: { id: string; email: string; phone: string; notes: unknown[] }[]; jobs: unknown[]; applications: unknown[]; inquiries: unknown[]; users: unknown[] };
  const data = async (who?: string) => await (await call('data', 'GET', undefined, who)).json() as Data;

  const job = await prisma.job.create({ data: { title: 'Int ' + run, industry: 'technology', location: 'Remote', employmentType: 'Contract',
    workMode: 'Remote', level: 'Mid', experience: '3 years', description: 'Test', status: 'open' } });
  const candidate = await prisma.candidate.create({ data: { name: 'Int Person', email: `int-person-${run}@example.test`, phone: '555 0100' } });
  const resume = await prisma.resume.create({ data: { candidateId: candidate.id, objectPath: run + '.pdf', originalName: 'cv.pdf',
    contentType: 'application/pdf', sizeBytes: 10, consentVersion: 'draft-v1' } });
  const application = await prisma.application.create({ data: { candidateId: candidate.id, jobId: job.id, resumeId: resume.id } });
  const soon = new Date(Date.now() + 86_400_000).toISOString();
  const booking = { applicationId: application.id, interviewerId: mine.id, round: 'Screening call', when: soon, link: 'https://meet.google.com/abc-defg-hij' };
  let id = '';

  try {
    await t.test('only a real future time and an https link are accepted', async () => {
      for (const bad of [{ link: 'javascript:alert(1)' }, { link: 'http://meet.example.com/a' }, { link: 'meet.google.com/x' },
        { when: '2020-01-01T10:00:00Z' }, { when: '2030-01-01T10:00' }, { round: 'Chat' }, { interviewerId: randomUUID() }])
        assert.equal((await call('interviews', 'POST', { ...booking, ...bad })).status, 400, JSON.stringify(bad));
      assert.equal((await call('interviews', 'POST', booking, mine.authUserId)).status, 403);
      const made = await call('interviews', 'POST', booking);
      assert.equal(made.status, 201);
      id = (await made.json() as { id: string }).id;
      const seen = (await data()).interviews.find(i => i.id === id)!;
      assert.deepEqual([seen.status, seen.when, seen.interviewer], ['scheduled', soon, mine.name]);
    });
    await t.test('an interviewer sees only their own, without contact details or notes', async () => {
      const view = await data(mine.authUserId);
      assert.deepEqual([view.interviews.length, view.candidates.length, view.applications.length, view.jobs.length, view.inquiries.length, view.users.length], [1, 1, 1, 1, 0, 1]);
      assert.deepEqual([view.candidates[0].email, view.candidates[0].phone, view.candidates[0].notes], ['', '', []]);
      assert.equal((await call(`resumes/${resume.id}/link`, 'GET', undefined, mine.authUserId)).status, 200);
      const none = await data(other.authUserId);
      assert.deepEqual([none.interviews.length, none.candidates.length, none.applications.length, none.jobs.length], [0, 0, 0, 0]);
      assert.equal((await call(`resumes/${resume.id}/link`, 'GET', undefined, other.authUserId)).status, 403);
      assert.equal((await call('interviews/' + id, 'PATCH', { status: 'cancelled' }, mine.authUserId)).status, 403);
    });
    await t.test('feedback comes from the interviewer or staff, and corrections are kept as versions', async () => {
      const said = { recommendation: 'Move forward', technical: 4, communication: 5, comments: 'Clear and prepared.' };
      assert.equal((await call(`interviews/${id}/feedback`, 'POST', said, other.authUserId)).status, 404);
      assert.equal((await call(`interviews/${id}/feedback`, 'POST', { ...said, technical: 9 }, mine.authUserId)).status, 400);
      assert.equal((await call(`interviews/${id}/feedback`, 'POST', said, mine.authUserId)).status, 201);
      assert.equal((await call(`interviews/${id}/feedback`, 'POST', { ...said, comments: 'Corrected.' })).status, 201);
      const seen = (await data()).interviews.find(i => i.id === id)!;
      assert.equal(seen.status, 'done');
      assert.match(seen.feedback, /Corrected\./);
      assert.equal(await prisma.interviewFeedback.count({ where: { interviewId: id } }), 2);
      assert.equal((await call('interviews/' + id, 'PATCH', booking)).status, 409);
    });
    await t.test('reschedule, cancel, and rejecting cancels what is still booked', async () => {
      const next = async () => (await (await call('interviews', 'POST', booking)).json() as { id: string }).id;
      const one = await next();
      const later = new Date(Date.now() + 2 * 86_400_000).toISOString();
      assert.equal((await call('interviews/' + one, 'PATCH', { ...booking, when: later, interviewerId: other.id })).status, 200);
      assert.equal((await call('interviews/' + one, 'PATCH', { status: 'cancelled' })).status, 200);
      assert.equal((await call(`interviews/${one}/feedback`, 'POST', {})).status, 409);
      const two = await next();
      assert.equal((await call(`applications/${application.id}/stage`, 'PATCH', { outcome: 'rejected', reason: 'Test' })).status, 200);
      assert.equal((await prisma.interview.findUnique({ where: { id: two } }))!.status, 'cancelled');
      assert.equal((await call('interviews', 'POST', booking)).status, 409);
    });
  } finally {
    server.close();
    await prisma.$disconnect();
  }
});
