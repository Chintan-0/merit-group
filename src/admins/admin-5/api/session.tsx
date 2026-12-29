"use client";

// Staff sign-in for Merit Flow. It switches on only when the site has a backend and the two public
// Supabase settings; without them the screens stay an open preview on demo data.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useState } from "react";
import { CONNECTED } from "@/lib/backend";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const client: SupabaseClient | null = CONNECTED && URL_ && KEY ? createClient(URL_, KEY) : null;

export const ROLE_NAMES: Record<string, string> = { super_admin: "Super admin", recruiter: "Recruiter", interviewer: "Interviewer" };
export type Me = { id: string; name: string; email: string; role: string; capabilities: string[] };
type Session = {
  live: boolean;
  me: Me;
  signOut: () => void;
  api: <T>(path: string, method?: string, body?: unknown) => Promise<T>;
};

const DEMO: Session = {
  live: false,
  me: { id: "demo", name: "Alex Morgan", email: "alex@example.com", role: "super_admin", capabilities: ["team.manage"] },
  signOut: () => {},
  api: async () => { throw new Error("Not connected"); },
};
const Context = createContext<Session>(DEMO);
export const useSession = () => useContext(Context);

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = (await client!.auth.getSession()).data.session?.access_token;
  const response = await fetch("/api/admin-5/" + path + "/", {
    method,
    headers: { ...(token && { Authorization: "Bearer " + token }), ...(body !== undefined && !(body instanceof FormData) && { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Something went wrong. Try again.");
  return result as T;
}

type View = "loading" | "signin" | "forgot" | "password" | "ready" | "refused";
// an invite or reset link says what it is for in the address; read it before Supabase clears it
const arrivedBy = typeof window === "undefined" ? "" : new URLSearchParams(window.location.hash.slice(1)).get("type") ?? "";

export function SignInGate({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try { setMe(await api<Me>("me")); setError(""); setView("ready"); }
    catch (e) { setError((e as Error).message); setView("refused"); }
  };
  useEffect(() => {
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      if (!data.session) return setView("signin");
      if (arrivedBy === "invite" || arrivedBy === "recovery") return setView("password");
      load();
    });
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") { setMe(null); setView("signin"); }
      if (event === "PASSWORD_RECOVERY") setView("password");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!client) return <>{children}</>;
  if (view === "ready" && me) return <Context.Provider value={{ live: true, me, api, signOut: () => { client.auth.signOut(); } }}>{children}</Context.Provider>;

  const submit = (run: (form: FormData) => Promise<void>) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(""); setNote("");
    try { await run(form); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const signIn = submit(async (f) => {
    const { error } = await client.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error) throw new Error("That email and password did not match.");
    await load();
  });
  const forgot = submit(async (f) => {
    const { error } = await client.auth.resetPasswordForEmail(String(f.get("email")), { redirectTo: window.location.origin + "/admin-5/" });
    if (error) throw new Error("Could not send the link. Try again later.");
    setNote("If that address has an account, a reset link is on its way.");
  });
  const setPassword = submit(async (f) => {
    const password = String(f.get("password"));
    if (password.length < 10) throw new Error("Use at least 10 characters.");
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new Error(error.message);
    window.history.replaceState(null, "", window.location.pathname);
    await load();
  });

  return <div className="a5 a5-signin">
    <div className="a5-box">
      <h1>Merit Flow</h1>
      {view === "loading" && <p className="a5-muted" role="status">Loading…</p>}
      {view === "signin" && <form className="a5-form" onSubmit={signIn}>
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <button type="button" className="a5-btn" onClick={() => { setError(""); setView("forgot"); }}>Forgot password</button>
      </form>}
      {view === "forgot" && <form className="a5-form" onSubmit={forgot}>
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <button className="a5-btn a5-btn--main" disabled={busy}>Send reset link</button>
        <button type="button" className="a5-btn" onClick={() => { setError(""); setNote(""); setView("signin"); }}>Back to sign in</button>
      </form>}
      {view === "password" && <form className="a5-form" onSubmit={setPassword}>
        <label>New password<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
        <button className="a5-btn a5-btn--main" disabled={busy}>Save password</button>
      </form>}
      {view === "refused" && <div className="a5-form">
        <button className="a5-btn a5-btn--main" onClick={() => { setView("loading"); load(); }}>Try again</button>
        <button className="a5-btn" onClick={() => client.auth.signOut()}>Sign out</button>
      </div>}
      {error && <p className="a5-error" role="alert">{error}</p>}
      {note && <p role="status">{note}</p>}
    </div>
  </div>;
}
