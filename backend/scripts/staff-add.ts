// Gives the first super admin their access. Create the user in Supabase first (Authentication > Users).
// Run: npm run staff:add -- <email> "<name>"
import { createClient } from '@supabase/supabase-js';
import { PrismaClient } from '@prisma/client';

const [email, name] = [process.argv[2]?.trim().toLowerCase(), process.argv[3]?.trim()];
const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
if (!email || !name) throw new Error('Give an email and a name');
if (!url || !key) throw new Error('Supabase settings are missing');

const { auth } = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await auth.admin.listUsers({ perPage: 1000 });
if (error) throw error;
const user = data.users.find(u => u.email?.toLowerCase() === email);
if (!user) throw new Error('No Supabase user with that email. Create it first.');

const prisma = new PrismaClient();
try {
  if (await prisma.staff.count()) throw new Error('Staff already exist. Invite people from Merit Flow instead.');
  await prisma.$transaction(async tx => {
    const staff = await tx.staff.create({ data: { authUserId: user.id, email, name, role: 'super_admin' } });
    await tx.activity.create({ data: { action: 'staff.created_first', entityType: 'staff', entityId: staff.id,
      newValues: { role: staff.role } } });
  });
  console.log('Super admin added.');
} finally { await prisma.$disconnect(); }
