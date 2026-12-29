import { createClient } from '@supabase/supabase-js';

/** What Admin 5 needs from the sign-in service. Staff and roles are kept in our own tables. */
export interface Identity {
  verify(token: string): Promise<{ id: string } | null>;
  invite(email: string): Promise<string>;
  setBanned(userId: string, banned: boolean): Promise<void>;
  /** Deletes a sign-in altogether. */
  remove?(userId: string): Promise<void>;
}

export function createIdentity(): Identity | undefined {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, SITE_URL: site } = process.env;
  if (!url || !key) return undefined;
  const { auth } = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async verify(token) {
      const { data, error } = await auth.getUser(token);
      return error || !data.user ? null : { id: data.user.id };
    },
    async invite(email) {
      const { data, error } = await auth.admin.inviteUserByEmail(email,
        site ? { redirectTo: site.replace(/\/+$/, '') + '/admin/' } : undefined);
      if (error || !data.user) throw new Error('Invite failed: ' + (error?.message ?? 'no user'));
      return data.user.id;
    },
    async remove(userId) {
      const { error } = await auth.admin.deleteUser(userId);
      if (error) throw new Error('Could not delete the login: ' + error.message);
    },
    async setBanned(userId, banned) {
      // Supabase takes a duration; a very long one stands for "until restored"
      const { error } = await auth.admin.updateUserById(userId, { ban_duration: banned ? '876000h' : 'none' });
      if (error) throw new Error('Could not update the login: ' + error.message);
    }
  };
}
