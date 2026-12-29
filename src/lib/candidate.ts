"use client";

// Candidate sign-in. Separate from the staff sign-in in Merit Flow: its own session, kept only for
// the browser tab, so it is gone when the tab closes on a shared computer.
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { CANDIDATE_ACCOUNTS } from "./backend";

let client: Promise<SupabaseClient> | null = null;
export const candidateClient = () => (client ??= import("@supabase/supabase-js")
  .then((m) => m.createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { storage: window.sessionStorage, storageKey: "merit-candidate" },
  }))
  .catch(() => { client = null; throw new Error(OFFLINE); }));

export const OFFLINE = "Could not reach the server. Check your connection and try again.";

export type Candidate = { email: string; name: string };

/** `undefined` while checking, `null` when signed out. */
export function useCandidate() {
  const [candidate, setCandidate] = useState<Candidate | null | undefined>(undefined);
  useEffect(() => {
    if (!CANDIDATE_ACCOUNTS) return;
    let active = true;
    let stop = () => {};
    candidateClient().then((c) => {
      if (!active) return;
      const { data } = c.auth.onAuthStateChange((_event, session) => {
        const user = session?.user;
        setCandidate(user?.email ? { email: user.email, name: String(user.user_metadata?.name ?? "") } : null);
      });
      stop = () => data.subscription.unsubscribe();
    }).catch(() => { if (active) setCandidate(null); });
    return () => { active = false; stop(); };
  }, []);
  return candidate;
}

export const token = async () => (await (await candidateClient()).auth.getSession()).data.session?.access_token;
export const signOut = async () => { await (await candidateClient()).auth.signOut(); };
