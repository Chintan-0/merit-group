"use client";

// Staff sign-in for Merit Flow. It switches on only when the site has a backend and the two public
// Supabase settings; without them the screens stay an open preview on demo data.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowRight, Briefcase, Eye, EyeOff, Info, Lock, ShieldCheck, Users } from "lucide-react";
import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { asset } from "@/lib/site";
import { CONNECTED } from "@/lib/backend";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const ENABLED = Boolean(CONNECTED && URL_ && KEY);

// The sign-in library is downloaded after the form is on screen, so it never delays it.
let client: Promise<SupabaseClient> | null = null;
const supabase = () => (client ??= import("@supabase/supabase-js")
  .then((m) => m.createClient(URL_!, KEY!))
  .catch(() => { client = null; throw new Error(OFFLINE); }));
const workspace = () => import("../MeritFlow");

export const ROLE_NAMES: Record<string, string> = { super_admin: "Super admin", recruiter: "Recruiter", interviewer: "Interviewer" };
export type Me = { id: string; name: string; email: string; role: string; capabilities: string[] };
type Session = {
  live: boolean;
  me: Me;
  signOut: () => void;
  changePassword: (current: string, next: string) => Promise<void>;
  emailReset: () => Promise<void>;
  api: <T>(path: string, method?: string, body?: unknown) => Promise<T>;
};

const DEMO: Session = {
  live: false,
  me: { id: "demo", name: "Alex Morgan", email: "alex@example.com", role: "super_admin", capabilities: ["team.manage"] },
  signOut: () => {},
  changePassword: async () => { throw new Error("Not connected"); },
  emailReset: async () => { throw new Error("Not connected"); },
  api: async () => { throw new Error("Not connected"); },
};
const Context = createContext<Session>(DEMO);
export const useSession = () => useContext(Context);

const OFFLINE = "Could not reach the server. Check your connection and try again.";

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = (await (await supabase()).auth.getSession()).data.session?.access_token;
  const response = await fetch("/api/admin-5/" + path + "/", {
    method,
    headers: { ...(token && { Authorization: "Bearer " + token }), ...(body !== undefined && !(body instanceof FormData) && { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  }).catch(() => { throw new Error(OFFLINE); });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Something went wrong. Try again.");
  return result as T;
}

// The current password is checked first, so someone at an unlocked screen cannot change it.
async function changePassword(email: string, current: string, next: string) {
  const client = await supabase();
  const check = await client.auth.signInWithPassword({ email, password: current });
  if (check.error) {
    if (check.error.status === 429) throw new Error("Too many attempts. Wait a few minutes and try again.");
    if (!check.error.status || check.error.status >= 500) throw new Error(OFFLINE);
    throw new Error("Your current password is not correct.");
  }
  const { error } = await client.auth.updateUser({ password: next, current_password: current });
  if (error) throw new Error(error.status ? error.message : OFFLINE);
}
async function emailReset(email: string) {
  const { error } = await (await supabase()).auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/admin/" });
  if (error) throw new Error(error.status === 429 ? "Too many emails were requested. Try again later." : error.status ? error.message : OFFLINE);
}

type View = "loading" | "signin" | "forgot" | "password" | "ready" | "refused";
// an invite or reset link says what it is for in the address; read it before Supabase clears it
const arrivedBy = typeof window === "undefined" ? "" : new URLSearchParams(window.location.hash.slice(1)).get("type") ?? "";

const FEATURES = [
  [Briefcase, "Recruitment management", "Manage job openings and applications from one workspace."],
  [Users, "Candidate management", "Access candidate profiles, resumes and recruitment history."],
  [ShieldCheck, "Secure team access", "A private workspace designed for authorised Merit Group staff."],
] as const;

export function SignInGate({ children }: { children: ReactNode }) {
  // The server sends the sign-in form itself, so it is on screen before any script has run.
  const [view, setView] = useState<View>("signin");
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const sending = useRef(false);
  const email = useRef("");

  const load = async () => {
    try {
      // the workspace downloads while the staff record is checked
      const [person] = await Promise.all([api<Me>("me"), workspace()]);
      setMe(person); setError(""); setView("ready");
    } catch (e) { setError((e as Error).message); setView("refused"); }
  };
  useEffect(() => {
    setMounted(true);
    if (!ENABLED) return;
    let returning = arrivedBy === "invite" || arrivedBy === "recovery";
    try { returning ||= Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch {}
    if (returning) setView("loading");
    let active = true;
    let stop = () => {};
    supabase().then(async (client) => {
      if (!active) return;
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") { setMe(null); setView("signin"); }
        if (event === "PASSWORD_RECOVERY") setView("password");
      });
      stop = () => data.subscription.unsubscribe();
      if (!returning) return;
      const session = (await client.auth.getSession()).data.session;
      if (!active) return;
      if (!session) return setView("signin");
      if (arrivedBy === "invite" || arrivedBy === "recovery") return setView("password");
      load();
    }).catch(() => { if (active && returning) { setError(OFFLINE); setView("signin"); } });
    return () => { active = false; stop(); };
  }, []);
  // only once the right screen is in place
  useEffect(() => { if (mounted) delete document.documentElement.dataset.a5Returning; }, [mounted]);

  if (!ENABLED) return <>{children}</>;
  if (view === "ready" && me) return <Context.Provider value={{ live: true, me, api, changePassword: (current, next) => changePassword(me.email, current, next), emailReset: () => emailReset(me.email), signOut: () => { supabase().then((c) => c.auth.signOut()); } }}>{children}</Context.Provider>;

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
    if (sending.current || !check(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    sending.current = true;
    setBusy(true);
    try { await run(form); } catch (e) { setError((e as Error).message); }
    sending.current = false;
    setBusy(false);
  };
  const signIn = submit(async (f) => {
    const client = await supabase();
    workspace().catch(() => {});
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
    const client = await supabase();
    const { error } = await client.auth.resetPasswordForEmail(String(f.get("email")).trim(), { redirectTo: window.location.origin + "/admin/" });
    // only a connection failure is reported: any other answer could reveal whether the address has an account
    if (error && !error.status) throw new Error(OFFLINE);
    setNote("If that address has an account, a reset link is on its way.");
  });
  const setPassword = submit(async (f) => {
    const client = await supabase();
    const { error } = await client.auth.updateUser({ password: String(f.get("password")) });
    if (error) throw new Error(error.status ? error.message : OFFLINE);
    window.history.replaceState(null, "", window.location.pathname);
    setNote("Password saved. Opening your workspace…");
    setView("loading");
    await load();
    setNote("");
  });

  const [title, intro] = {
    loading: ["Merit Flow", note || "Checking your sign-in…"],
    signin: ["Welcome back", "Sign in to continue to Merit Flow."],
    forgot: ["Reset your password", "We will email you a link to choose a new one."],
    password: ["Set your password", "Choose a password of at least 10 characters."],
    refused: ["Could not open the workspace", "Try again, or sign out and use another account."],
    ready: ["Merit Flow", ""],
  }[view];
  const go = (next: View) => { setError(""); setNote(""); setFields({}); setView(next); };
  const field = (name: string) => ({
    name, error: fields[name],
    // the address is kept when you move between sign in and reset
    defaultValue: name === "email" ? email.current : undefined,
    onInput: (e: FormEvent<HTMLInputElement>) => {
      if (name === "email") email.current = e.currentTarget.value;
      if (fields[name]) setFields({ ...fields, [name]: "" });
    },
  });
  // disabled until the page can handle it, so a form is never sent the browser's own way
  const button = (label: ReactNode, waiting: string) => <button className="a5-btn a5-btn--main" disabled={busy || !mounted}>
    {busy ? <><span className="a5-spin" aria-hidden /> {waiting}</> : label}
  </button>;

  return <div className={"a5 a5-signin" + (view === "loading" ? " is-checking" : "")}>
    {/* covers the form while a signed-in person is being checked */}
    <div className="a5-splash" role="status">
      <img src={asset("/assets/logo/logo-mark.png")} alt="" />
      <span className="a5-spin" aria-hidden />
      <p>{note || "Opening your workspace…"}</p>
    </div>
    <aside className="a5-brand">
      <img src={asset("/assets/logo/logo-footer.png")} width={420} height={314} alt="Merit, Excellence Across Industries" />
      <div>
        <span className="a5-eyebrow">MERIT FLOW | STAFF WORKSPACE</span>
        <h2>Your recruitment workspace.</h2>
        <p>Everything your team needs to manage jobs, candidates and hiring activities in one place.</p>
        <ul>
          {FEATURES.map(([Icon, name, text]) => <li key={name}><i><Icon size={17} aria-hidden /></i><span><strong>{name}</strong>{text}</span></li>)}
        </ul>
      </div>
      <small>MERIT GROUP · FOR AUTHORISED STAFF ONLY</small>
    </aside>
    <main className="a5-enter">
      <div className="a5-card">
        <img className="a5-card__mark" src={asset("/assets/logo/logo-mark.png")} alt="" />
        <h1>{title}</h1>
        <p className="a5-intro" role={view === "loading" ? "status" : undefined}>{intro}</p>
        {error && <p className="a5-error" role="alert">{error}</p>}
        {note && view !== "loading" && <p className="a5-note" role="status">{note}</p>}
        {view === "signin" && <form className="a5-form" method="post" onSubmit={signIn} noValidate>
          <Field {...field("email")} label="Work email" type="email" autoComplete="username" placeholder="name@company.com" />
          <Field {...field("password")} label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" />
          <button type="button" className="a5-textlink" onClick={() => go("forgot")}>Forgot password?</button>
          {button(<>Sign in <ArrowRight size={16} aria-hidden /></>, "Signing in…")}
        </form>}
        {view === "forgot" && <form className="a5-form" method="post" onSubmit={forgot} noValidate>
          <Field {...field("email")} label="Work email" type="email" autoComplete="username" placeholder="name@company.com" />
          {button("Send reset link", "Sending…")}
          <button type="button" className="a5-textlink a5-textlink--center" onClick={() => go("signin")}>Back to sign in</button>
        </form>}
        {view === "password" && <form className="a5-form" method="post" onSubmit={setPassword} noValidate>
          <Field {...field("password")} label="New password" type="password" autoComplete="new-password" minLength={10} />
          <Field {...field("confirm")} label="Repeat new password" type="password" autoComplete="new-password" minLength={10} />
          {button("Save and continue", "Saving…")}
        </form>}
        {view === "refused" && <div className="a5-form">
          <button className="a5-btn a5-btn--main" onClick={() => { setError(""); setView("loading"); load(); }}>Try again</button>
          <button className="a5-btn" onClick={() => supabase().then((c) => c.auth.signOut())}>Sign out</button>
        </div>}
        <p className="a5-staff"><Lock size={13} aria-hidden /> Secure access for authorised Merit Group staff.</p>
        {view === "signin" && <div className="a5-invite">
          <Info size={17} aria-hidden />
          <p><strong>Need access to Merit Flow?</strong>Ask your administrator for an invitation.</p>
        </div>}
      </div>
    </main>
  </div>;
}

export function Field({ label, error, type, ...input }: { label: string; error?: string; type: string; name: string; autoComplete: string; placeholder?: string; minLength?: number; defaultValue?: string; onInput?: (e: FormEvent<HTMLInputElement>) => void }) {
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
