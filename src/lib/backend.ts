/** True when the build was given BACKEND_URL (see next.config.ts). Without it the site runs as the demo. */
export const CONNECTED = process.env.CONNECTED === "1";

/** Applying needs a candidate sign-in. Off unless switched on here and in the backend (CANDIDATE_SIGNIN). */
export const CANDIDATE_ACCOUNTS = Boolean(CONNECTED && process.env.NEXT_PUBLIC_CANDIDATE_SIGNIN === "1"
  && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
