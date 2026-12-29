"use client";

// Staff sign-in for Merit Flow. It switches on only when the site has a backend and the two public
// Supabase settings; without them the screens stay an open preview on demo data.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ArrowRight, Briefcase, Eye, EyeOff, Info, Lock, ShieldCheck, Users } from "lucide-react";
import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useState } from "react";
import { asset } from "@/lib/site";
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

const OFFLINE = "Could not reach the server. Check your connection and try again.";

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = (await client!.auth.getSession()).data.session?.access_token;
  const response = await fetch("/api/admin-5/" + path + "/", {
    method,
    headers: { ...(token && { Authorization: "Bearer " + token }), ...(body !== undefined && !(body instanceof FormData) && { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  }).catch(() => { throw new Error(OFFLINE); });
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
  const [fields, setFields] = useState<Record<string, string>>({});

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

  // our own field messages, in place of the browser's pop-up bubbles
  const check = (form: HTMLFormElement) => {
    const found: Record<string, string> = {};
    const data = new FormData(form);
    for (const input of form.querySelectorAll("input")) {
      const value = input.value;
      if (input.name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) found.email = value ? "Enter a valid email address." : "Enter your work email.";
      else if (!value) found[input.name] = input.name === "confirm" ? "Repeat your new password." : "Enter your password.";
      else if (input.minLength > 0 && value.length < input.minLength) found[input.name] = `Use at least ${input.minLength} characters.`;
      else if (input.name === "confirm" && value !== data.get("password")) found.confirm = "The two passwords do not match.";
    }
    setFields(found);
    const first = Object.keys(found)[0];
    if (first) form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    return !first;
  };
  const submit = (run: (form: FormData) => Promise<void>) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(""); setNote("");
    if (busy || !check(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try { await run(form); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const signIn = submit(async (f) => {
    const { error } = await client.auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
    if (error) {
      if (error.status === 429) throw new Error("Too many attempts. Wait a few minutes and try again.");
      if (!error.status || error.status >= 500) throw new Error(OFFLINE);
      throw new Error("That email and password did not match.");
    }
    setView("loading");
    setNote("Signed in. Opening your workspace…");
    await load();
    setNote("");
  });
  const forgot = submit(async (f) => {
    const { error } = await client.auth.resetPasswordForEmail(String(f.get("email")).trim(), { redirectTo: window.location.origin + "/admin/" });
    // only a connection failure is reported: any other answer could reveal whether the address has an account
    if (error && !error.status) throw new Error(OFFLINE);
    setNote("If that address has an account, a reset link is on its way.");
  });
  const setPassword = submit(async (f) => {
    const { error } = await client.auth.updateUser({ password: String(f.get("password")) });
    if (error) throw new Error(error.status ? error.message : OFFLINE);
    window.history.replaceState(null, "", window.location.pathname);
    await load();
  });

  const [title, intro] = {
    loading: ["Merit Flow", note || "Checking your sign-in…"],
    signin: ["Sign in to Merit Flow", "Use your Merit staff email and password to continue."],
    forgot: ["Reset your password", "We will email you a link to choose a new one."],
    password: ["Set your password", "Choose a password of at least 10 characters."],
    refused: ["Could not open the workspace", "Try again, or sign out and use another account."],
    ready: ["Merit Flow", ""],
  }[view];
  const go = (next: View) => { setError(""); setNote(""); setFields({}); setView(next); };
  const field = (name: string) => ({ name, error: fields[name], onInput: () => fields[name] && setFields({ ...fields, [name]: "" }) });

  return <div className="a5 a5-signin">
    <aside className="a5-brand">
      <img src={asset("/assets/logo/logo-footer.png")} width={420} height={314} alt="Merit, Excellence Across Industries" />
      <div>
        <span className="a5-eyebrow">MERIT FLOW</span>
        <h2>Merit Flow</h2>
        <p>The staff workspace for hiring at Merit Group.</p>
        <ul>
          <li><i><Briefcase size={17} aria-hidden /></i> Jobs and applications in one place</li>
          <li><i><Users size={17} aria-hidden /></i> Candidates, resumes and recruitment notes</li>
          <li><i><ShieldCheck size={17} aria-hidden /></i> Secure, invite-only staff access</li>
        </ul>
      </div>
      <small>For authorised staff only</small>
    </aside>
    <main className="a5-enter">
      <div className="a5-card">
        <img className="a5-card__mark" src={asset("/assets/logo/logo-mark.png")} alt="" />
        <h1>{title}</h1>
        <p className="a5-intro" role={view === "loading" ? "status" : undefined}>{intro}</p>
        {error && <p className="a5-error" role="alert">{error}</p>}
        {note && view !== "loading" && <p className="a5-note" role="status">{note}</p>}
        {view === "signin" && <form className="a5-form" onSubmit={signIn} noValidate>
          <Field {...field("email")} label="Work email" type="email" autoComplete="username" placeholder="name@company.com" />
          <Field {...field("password")} label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" />
          <button type="button" className="a5-textlink" onClick={() => go("forgot")}>Forgot password?</button>
          <button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Signing in…" : <>Sign in <ArrowRight size={16} aria-hidden /></>}</button>
        </form>}
        {view === "forgot" && <form className="a5-form" onSubmit={forgot} noValidate>
          <Field {...field("email")} label="Work email" type="email" autoComplete="username" placeholder="name@company.com" />
          <button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          <button type="button" className="a5-textlink a5-textlink--center" onClick={() => go("signin")}>Back to sign in</button>
        </form>}
        {view === "password" && <form className="a5-form" onSubmit={setPassword} noValidate>
          <Field {...field("password")} label="New password" type="password" autoComplete="new-password" minLength={10} />
          <Field {...field("confirm")} label="Repeat new password" type="password" autoComplete="new-password" minLength={10} />
          <button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Saving…" : "Save and continue"}</button>
        </form>}
        {view === "refused" && <div className="a5-form">
          <button className="a5-btn a5-btn--main" onClick={() => { setError(""); setView("loading"); load(); }}>Try again</button>
          <button className="a5-btn" onClick={() => client.auth.signOut()}>Sign out</button>
        </div>}
        <p className="a5-staff"><Lock size={13} aria-hidden /> For authorised staff only</p>
        {view === "signin" && <div className="a5-invite">
          <Info size={17} aria-hidden />
          <p><strong>No account yet?</strong>Ask your administrator to invite you.</p>
        </div>}
      </div>
    </main>
  </div>;
}

function Field({ label, error, type, ...input }: { label: string; error?: string; type: string; name: string; autoComplete: string; placeholder?: string; minLength?: number; onInput: () => void }) {
  const [shown, setShown] = useState(false);
  const id = "a5-" + input.name;
  const secret = type === "password";
  return <div className="a5-field">
    <label htmlFor={id}>{label}</label>
    <span className={secret ? "a5-password" : undefined}>
      <input {...input} id={id} type={secret && shown ? "text" : type} required aria-invalid={error ? true : undefined} aria-describedby={error ? id + "-error" : undefined} />
      {secret && <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown}>
        {shown ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
      </button>}
    </span>
    {error && <small id={id + "-error"}>{error}</small>}
  </div>;
}
