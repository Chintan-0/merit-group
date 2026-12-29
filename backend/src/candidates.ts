// Candidate sign-in. Switched on with CANDIDATE_SIGNIN=required; off, anyone can apply as before.
// Staff are a separate list (admin.staff), so a candidate's sign-in opens nothing in the admin.
import type { Candidate, Prisma, PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import type { Request } from 'express';
import { RequestError } from './http.js';

export type Account = { id: string; email: string; confirmed: boolean };
export interface CandidateIdentity {
  verify(token: string): Promise<Account | null>;
}

export function createCandidateIdentity(): CandidateIdentity {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  // refuse to start rather than quietly leave applying open
  if (!url || !key) throw new Error('CANDIDATE_SIGNIN needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  const { auth } = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async verify(token) {
      const { data, error } = await auth.getUser(token);
      const user = data?.user;
      return error || !user?.email ? null : { id: user.id, email: user.email.toLowerCase(), confirmed: !!user.email_confirmed_at };
    }
  };
}

/** The signed-in person, with a confirmed email address, or a refusal. */
export async function signedIn(identity: CandidateIdentity, req: Request): Promise<Account> {
  const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1];
  const account = token ? await identity.verify(token) : null;
  if (!account) throw new RequestError(401, 'Sign in to apply');
  if (!account.confirmed) throw new RequestError(403, 'Confirm your email address first');
  return account;
}

type Details = Omit<Prisma.CandidateCreateInput, 'email'>;

/** The candidate record for this account. An earlier record is taken over only by its confirmed email. */
export async function candidateFor(tx: Prisma.TransactionClient, account: Account, details: Details): Promise<Candidate> {
  // blank optional fields never wipe what is already held
  const update = Object.fromEntries(Object.entries(details).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
  const link = await tx.candidateAccount.findUnique({ where: { authUserId: account.id } });
  if (link) return tx.candidate.update({ where: { id: link.candidateId }, data: update });
  const person = await tx.candidate.upsert({ where: { email: account.email }, create: { ...details, email: account.email }, update });
  if (await tx.candidateAccount.findUnique({ where: { candidateId: person.id } }))
    throw new RequestError(409, 'This email address belongs to another account. Please contact us.');
  await tx.candidateAccount.create({ data: { authUserId: account.id, candidateId: person.id } });
  return person;
}

/** What the apply form fills in, and which jobs were already applied for. */
export async function profile(prisma: PrismaClient, account: Account) {
  const link = await prisma.candidateAccount.findUnique({ where: { authUserId: account.id } });
  const person = await prisma.candidate.findUnique({
    where: link ? { id: link.candidateId } : { email: account.email },
    include: { account: true, applications: { select: { jobId: true } } }
  });
  // a record another account holds is not shown
  const mine = person && (!person.account || person.account.authUserId === account.id) ? person : null;
  return { email: account.email, name: mine?.name ?? '', phone: mine?.phone ?? '', location: mine?.location ?? '',
    applied: mine?.applications.map((a) => a.jobId) ?? [] };
}
