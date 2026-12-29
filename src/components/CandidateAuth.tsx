"use client";

// Register, sign in and password reset for candidates, used in the apply panel and on the account pages.
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { candidateClient, OFFLINE, signOut, useCandidate } from "@/lib/candidate";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD = 10;
export type AuthMode = "signin" | "register" | "forgot";

type Problem = { message: string; code?: string; status?: number };
const explain = (e: Problem) =>
  e.status === 429 ? "Too many attempts. Wait a few minutes and try again."
  : !e.status || e.status >= 500 ? OFFLINE
  : e.code === "invalid_credentials" ? "That email and password did not match."
  : e.message;

function Field({ id, label, error, ...input }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }) {
  const [shown, setShown] = useState(false);
  const secret = input.type === "password";
  return (
    <div className="ap__field">
      <label htmlFor={id}>{label}</label>
      <div className="cand__box">
        <input id={id} name={id.replace(/^c-/, "")} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined} {...input} type={secret && shown ? "text" : input.type} />
        {secret && <button type="button" aria-pressed={shown} aria-label="Show password" onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>}
      </div>
      {error && <p className="ap__error" id={id + "-error"} role="alert">{error}</p>}
    </div>
  );
}

/** `back` is the address the confirmation email returns to. */
export function CandidateAuth({ mode: first, back, onMode }: { mode: AuthMode; back: string; onMode?: (mode: AuthMode) => void }) {
  const [mode, setMode] = useState(first);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState("");
  const [note, setNote] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const sending = useRef(false);
  const email = useRef("");
  useEffect(() => { setReady(true); }, []);

  const go = (next: AuthMode) => { setMode(next); onMode?.(next); setErrors({}); setFailed(""); setNote(""); setSentTo(""); setUnconfirmed(false); };
  const redirect = () => window.location.origin + back;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    const data = new FormData(e.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    const found: Record<string, string> = {};
    if (mode === "register" && !value("name").trim()) found.name = "Enter your full name.";
    if (!EMAIL.test(value("email").trim())) found.email = "Enter a valid email address, like name@example.com.";
    if (mode === "signin" && !value("password")) found.password = "Enter your password.";
    if (mode === "register" && value("password").length < PASSWORD) found.password = `Use at least ${PASSWORD} characters.`;
    setErrors(found);
    setFailed(""); setNote(""); setUnconfirmed(false);
    const wrong = Object.keys(found)[0];
    if (wrong) return (e.currentTarget.elements.namedItem(wrong) as HTMLInputElement).focus();
    const address = value("email").trim();
    sending.current = true;
    setBusy(true);
    try {
      const { auth } = await candidateClient();
      if (mode === "signin") {
        const { error } = await auth.signInWithPassword({ email: address, password: value("password") });
        if (error?.code === "email_not_confirmed") { setUnconfirmed(true); setFailed("Confirm your email first. We sent you a link when you registered."); }
        else if (error) setFailed(explain(error));
      } else if (mode === "register") {
        // the answer is the same for a new address and one already registered, so accounts cannot be probed
        const { error } = await auth.signUp({ email: address, password: value("password"), options: { data: { name: value("name").trim() }, emailRedirectTo: redirect() } });
        if (error) setFailed(explain(error));
        else setSentTo(address);
      } else {
        const { error } = await auth.resetPasswordForEmail(address, { redirectTo: window.location.origin + "/reset-password/" });
        if (error && (!error.status || error.status === 429)) setFailed(explain(error));
        else setNote("If that address has an account, a reset link is on its way.");
      }
    } catch (err) {
      setFailed((err as Error).message);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  async function resend() {
    const { auth } = await candidateClient();
    const { error } = await auth.resend({ type: "signup", email: email.current.trim(), options: { emailRedirectTo: redirect() } });
    setFailed(error ? explain(error) : "");
    if (!error) { setUnconfirmed(false); setNote("A new confirmation link is on its way."); }
  }

  if (sentTo)
    return (
      <div className="cand" role="status">
        <h3>Check your email</h3>
        <p>We sent a confirmation link to <b>{sentTo}</b>. Open it to finish creating your account and continue.</p>
        <p className="muted">Nothing after a few minutes? Check your spam folder. If you already have an account, sign in instead.</p>
        <button type="button" className="btn btn--block" onClick={() => go("signin")}>Back to sign in</button>
      </div>
    );

  return (
    <form className="cand" noValidate onSubmit={submit} key={mode}>
      {mode === "register" && <Field id="c-name" label="Full name" autoComplete="name" maxLength={120} error={errors.name} />}
      <Field id="c-email" label="Email address" type="email" autoComplete="email" maxLength={254} error={errors.email} defaultValue={email.current} onInput={(e) => { email.current = e.currentTarget.value; }} />
      {mode !== "forgot" && <Field id="c-password" label="Password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} error={errors.password} />}
      {mode === "register" && <p className="cand__hint">At least {PASSWORD} characters.</p>}
      {mode === "signin" && <button type="button" className="ap__back cand__forgot" onClick={() => go("forgot")}>Forgot password?</button>}
      {failed && <p className="ap__failed" role="alert">{failed} {unconfirmed && <button type="button" className="ap__back" onClick={resend}>Send the link again</button>}</p>}
      {note && <p className="cand__note" role="status">{note}</p>}
      {/* off until the page can handle it, so a password is never sent the browser's own way */}
      <button type="submit" className="btn btn--block" disabled={busy || !ready}>
        {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}
      </button>
      {mode === "register" && <p className="cand__hint">By creating an account you agree to the <Link href="/terms" target="_blank">Terms</Link> and <Link href="/privacy" target="_blank">Privacy Policy</Link>.</p>}
      <p className="cand__swap">
        {mode === "signin" ? <>New to Merit? <button type="button" className="ap__back" onClick={() => go("register")}>Create an account</button></>
          : <>{mode === "register" ? "Already have an account?" : "Remembered it?"} <button type="button" className="ap__back" onClick={() => go("signin")}>Sign in</button></>}
      </p>
    </form>
  );
}

const TITLES: Record<AuthMode, [string, string]> = {
  signin: ["Sign in", "Sign in to apply for roles at Merit Group."],
  register: ["Create your account", "One account for your applications."],
  forgot: ["Reset your password", "We will email you a link to choose a new one."],
};

/** The /login, /register and /forgot-password pages. */
export function CandidatePage({ mode: first }: { mode: AuthMode }) {
  const [mode, setMode] = useState(first);
  const candidate = useCandidate();
  return (
    <section className="band band--paper">
      <div className="wrap cand__page">
        {candidate ? (
          <div className="cand">
            <h1>You are signed in</h1>
            <p>{candidate.email}</p>
            <Link className="btn btn--block" href="/account">My applications</Link>
            <Link className="btn btn--ghost btn--block" href="/careers">Browse open roles</Link>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => void signOut()}>Sign out</button>
          </div>
        ) : (
          <>
            <h1>{TITLES[mode][0]}</h1>
            <p className="muted">{TITLES[mode][1]}</p>
            <CandidateAuth mode={first} back="/careers/" onMode={setMode} />
          </>
        )}
      </div>
    </section>
  );
}

/** The /reset-password page: where the link in the reset email lands. */
export function CandidateReset() {
  const candidate = useCandidate();
  const [error, setError] = useState("");
  const [failed, setFailed] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("new") ?? "");
    const problem = password.length < PASSWORD ? `Use at least ${PASSWORD} characters.` : password !== data.get("again") ? "The two passwords do not match." : "";
    setError(problem); setFailed("");
    if (problem) return;
    setBusy(true);
    try {
      const { error } = await (await candidateClient()).auth.updateUser({ password });
      if (error) setFailed(explain(error));
      else setDone(true);
    } catch (err) {
      setFailed((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <section className="band band--paper">
      <div className="wrap cand__page">
        <h1>{done ? "Password updated" : "Set a new password"}</h1>
        {done ? <Link className="btn btn--block" href="/careers">Browse open roles</Link>
          : candidate === undefined ? <p className="muted" role="status">Checking your link…</p>
          : !candidate ? <><p>This link has expired or was already used.</p><Link className="btn btn--block" href="/forgot-password">Send a new link</Link></>
          : (
            <form className="cand" noValidate onSubmit={submit}>
              <Field id="c-new" label="New password" type="password" autoComplete="new-password" error={error} />
              <Field id="c-again" label="Repeat new password" type="password" autoComplete="new-password" />
              {failed && <p className="ap__failed" role="alert">{failed}</p>}
              <button type="submit" className="btn btn--block" disabled={busy}>{busy ? "Please wait…" : "Update password"}</button>
            </form>
          )}
      </div>
    </section>
  );
}
