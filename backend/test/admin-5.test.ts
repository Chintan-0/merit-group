// Sign-in and role checks against a real database. Skipped unless TEST_DATABASE_URL is set,
// and it refuses anything that is not on this computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/create-app.js';
import type { Identity } from '../src/admins/admin-5/identity.js';

const url = process.env.TEST_DATABASE_URL;
if (url && !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local test database');

test('Admin 5 sign-in, roles and team', { skip: !url }, async t => {
  const prisma = new PrismaClient({ datasourceUrl: url });
  const run = randomUUID().slice(0, 8);
  const banned: string[] = [];
  // the token stands for the person's Supabase user id
  const identity: Identity = {
    verify: async token => (/^[0-9a-f-]{36}$/.test(token) ? { id: token } : null),
    invite: async () => randomUUID(),
    setBanned: async (id, value) => { if (value) banned.push(id); }
  };
  // other active super admins would hide the "last one" rule, so park them for this run
  await prisma.staff.updateMany({ data: { active: false } });
  const person = (role: string, active = true) => prisma.staff.create({ data: {
    authUserId: randomUUID(), email: `${role}-${active}-${run}@example.test`, name: role, role, active } });
  const boss = await person('super_admin');
  const recruiter = await person('recruiter');
  const interviewer = await person('interviewer');
  const gone = await person('recruiter', false);

  const app = createApp({ prisma, identity, storage: { upload: async () => {}, remove: async () => {} } });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const call = (path: string, who?: string, method = 'GET', body?: unknown) =>
    fetch(`http://127.0.0.1:${address.port}/api/admin-5/${path}`, { method,
      headers: { ...(who && { Authorization: 'Bearer ' + who }), 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });

  try {
    await t.test('no token, a bad token, a stranger and a deactivated person are refused', async () => {
      assert.equal((await call('me')).status, 401);
      assert.equal((await call('me', 'nonsense')).status, 401);
      assert.equal((await call('me', randomUUID())).status, 403);
      assert.equal((await call('me', gone.authUserId)).status, 403);
    });
    await t.test('the role comes from the database', async () => {
      const me = await (await call('me', interviewer.authUserId)).json() as { role: string; capabilities: string[] };
      assert.equal(me.role, 'interviewer');
      assert.deepEqual(me.capabilities, ['interviews.assigned']);
    });
    await t.test('only a super admin reaches the team', async () => {
      for (const who of [recruiter, interviewer]) {
        assert.equal((await call('team', who.authUserId)).status, 403);
        assert.equal((await call('team', who.authUserId, 'POST', { name: 'X', email: 'x@example.test', role: 'super_admin' })).status, 403);
        assert.equal((await call('team/' + who.id, who.authUserId, 'PATCH', { role: 'super_admin' })).status, 403);
      }
      assert.equal((await call('team', boss.authUserId)).status, 200);
    });
    await t.test('invite, duplicate and bad role', async () => {
      const body = { name: 'New', email: `New-${run}@example.test`, role: 'recruiter' };
      const made = await call('team', boss.authUserId, 'POST', body);
      assert.equal(made.status, 201);
      assert.equal((await made.json() as { email: string }).email, `new-${run}@example.test`);
      assert.equal((await call('team', boss.authUserId, 'POST', body)).status, 409);
      assert.equal((await call('team', boss.authUserId, 'POST', { ...body, email: 'y@example.test', role: 'owner' })).status, 400);
    });
    await t.test('deactivating takes effect on the next request', async () => {
      assert.equal((await call('me', recruiter.authUserId)).status, 200);
      assert.equal((await call('team/' + recruiter.id, boss.authUserId, 'PATCH', { active: false })).status, 200);
      assert.equal((await call('me', recruiter.authUserId)).status, 403);
      assert.deepEqual(banned, [recruiter.authUserId]);
    });
    await t.test('the last super admin stays', async () => {
      assert.equal((await call('team/' + boss.id, boss.authUserId, 'PATCH', { role: 'recruiter' })).status, 409);
      assert.equal((await call('team/' + boss.id, boss.authUserId, 'PATCH', { active: false })).status, 409);
    });
    await t.test('changes are logged and the log cannot be edited', async () => {
      const rows = await prisma.activity.findMany({ where: { staffId: boss.id } });
      assert.deepEqual(rows.map(r => r.action).sort(), ['staff.invited', 'staff.updated']);
      await assert.rejects(prisma.activity.update({ where: { id: rows[0].id }, data: { action: 'x' } }));
      await assert.rejects(prisma.activity.delete({ where: { id: rows[0].id } }));
    });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await prisma.$disconnect();
  }
});
