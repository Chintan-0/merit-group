"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CANDIDATE_ACCOUNTS, CONNECTED } from "@/lib/backend";
import { type Candidate, signOut, token } from "@/lib/candidate";
import { actions, type Job } from "@/lib/store";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMIT = 4 * 1024 * 1024;

type Values = { name: string; email: string; phone: string; location: string; consent: boolean; file: File | null };
type Field = "name" | "email" | "resume" | "consent";
const EMPTY: Values = { name: "", email: "", phone: "", location: "", consent: false, file: null };
/** What was typed, so closing the panel by mistake loses nothing. Kept in memory only, never stored. */
const drafts = new Map<string, Values>();

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
const fileProblem = (file: File | null) => (!file ? "Choose your resume file."
  : !/\.(pdf|docx?)$/i.test(file.name) ? "The resume must be a PDF, DOC or DOCX file."
  : file.size > LIMIT ? "The resume must be 4 MB or smaller."
  : !file.size ? "That file is empty. Choose another one."
  : "");

function problems(v: Values): Record<Field, string> {
  return {
    name: v.name.trim() ? "" : "Enter your full name.",
    email: EMAIL.test(v.email.trim()) ? "" : "Enter a valid email address, like name@example.com.",
    resume: fileProblem(v.file),
    consent: !CONNECTED || v.consent ? "" : "Tick the box so we can process your application.",
  };
}

/** Sends the form and reports how much of it has left this device. */
function send(url: string, body: FormData, progress: (percent: number) => void, bearer?: string) {
  return new Promise<{ status: number; reference?: string; error?: string }>((resolve) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    if (bearer) request.setRequestHeader("Authorization", "Bearer " + bearer);
    request.timeout = 90_000;
    request.upload.onprogress = (e) => e.lengthComputable && progress(Math.round((e.loaded / e.total) * 100));
    request.onload = () => {
      let answer: { reference?: string; error?: string } = {};
      try { answer = JSON.parse(request.responseText); } catch { /* not JSON: treated as a server fault */ }
      resolve({ status: request.status, ...answer });
    };
    request.onerror = request.ontimeout = () => resolve({ status: 0 });
    request.send(body);
  });
}

/** After the panel has placed its own focus, so the heading is what gets read out. */
function useFocusLater(target: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const t = window.setTimeout(() => target.current?.focus({ preventScroll: true }));
    return () => window.clearTimeout(t);
  }, [target]);
}

/** `account` is the signed-in candidate, when applying needs one. */
export function ApplyForm({ job, account, onBack, onBusy, onDone }: { job: Job; account?: Candidate; onBack: () => void; onBusy: (busy: boolean) => void; onDone: (reference: string, email: string) => void }) {
  // a draft belongs to whoever typed it
  const key = job.id + (account ? " " + account.email : "");
  const [v, setValues] = useState<Values>(() => drafts.get(key) ?? { ...EMPTY, name: account?.name ?? "", email: account?.email ?? "" });
  const [applied, setApplied] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failed, setFailed] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const sending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = progress !== null;

  useFocusLater(heading);

  // what is already on file fills the empty fields
  const email = account?.email;
  useEffect(() => {
    if (!email) return;
    let active = true;
    token().then((t) => fetch("/api/me/", { headers: { Authorization: "Bearer " + t } })).then((r) => (r.ok ? r.json() : null)).then((me) => {
      if (!active || !me) return;
      setApplied(me.applied.includes(job.id));
      setValues((now) => ({ ...now, name: now.name || me.name, phone: now.phone || me.phone, location: now.location || me.location }));
    }).catch(() => { /* the form still works, just not filled in */ });
    return () => { active = false; };
  }, [email, job.id]);

  const set = (patch: Partial<Values>) => {
    const next = { ...v, ...patch };
    drafts.set(key, next);
    setValues(next);
    setFailed("");
  };
  /** A message goes away as soon as the value is right; new ones wait until the field is left. */
  const change = (field: Field | null, patch: Partial<Values>) => {
    set(patch);
    if (field && errors[field]) setErrors({ ...errors, [field]: problems({ ...v, ...patch })[field] });
  };
  const leave = (field: "name" | "email") => {
    if (v[field]) setErrors((e) => ({ ...e, [field]: problems(v)[field] }));
  };
  const pick = (file: File | null) => {
    set({ file });
    setErrors((e) => ({ ...e, resume: file ? fileProblem(file) : "" }));
  };

  const missing = [!v.name.trim() && "full name", !v.email.trim() && "email address", !v.file && "resume", CONNECTED && !v.consent && "consent"].filter(Boolean);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    const found = problems(v);
    setErrors(found);
    const first = (Object.keys(found) as Field[]).find((k) => found[k]);
    if (first) return document.getElementById("ap-" + first)?.focus();
    const file = v.file!, email = account?.email ?? v.email.trim();
    if (!CONNECTED) {
      drafts.delete(key);
      return onDone(actions.apply(v.name.trim(), email, job.id, file.name).id, email);
    }
    const body = new FormData();
    body.set("name", v.name.trim());
    body.set("email", email);
    body.set("phone", v.phone.trim());
    body.set("location", v.location.trim());
    body.set("consent", "true");
    body.set("resume", file);
    sending.current = true;
    onBusy(true);
    setFailed("");
    setProgress(0);
    const bearer = account ? await token().catch(() => undefined) : undefined;
    const answer = await send(`/api/jobs/${job.id}/applications/`, body, setProgress, bearer);
    sending.current = false;
    onBusy(false);
    setProgress(null);
    if (answer.status === 201 && answer.reference) {
      drafts.delete(key);
      return onDone(answer.reference, email);
    }
    if (answer.status === 401 && account) return void signOut();
    if (answer.status === 400 && /resume|upload/i.test(answer.error ?? "")) return setErrors({ resume: answer.error });
    setFailed(answer.status === 0 ? "We couldn't reach the server. Check your connection and try again. Your details are still here."
      : answer.status === 409 ? "You have already applied for this job with this email address."
      : answer.status === 404 ? "This job is no longer accepting applications."
      : answer.status === 413 ? "The resume must be 4 MB or smaller."
      : answer.status === 429 || answer.status === 400 ? answer.error ?? "Please check your details and try again."
      : "Something went wrong on our side. Your application was not sent. Please try again.");
  }

  const described = (field: Field) => ({ id: "ap-" + field, "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? `ap-${field}-error` : undefined });
  const message = (field: Field) => errors[field] && <p className="ap__error" id={`ap-${field}-error`} role="alert">{errors[field]}</p>;

  return (
    <>
      <header className="ap__head">
        <button type="button" className="ap__back" onClick={onBack} disabled={busy}>← Back to job details</button>
        <h2 ref={heading} tabIndex={-1}>Apply for this position</h2>
        <p><b>{job.title}</b> · {job.location} · {job.type} · {job.mode}</p>
      </header>
      <form className="ap__form" noValidate onSubmit={submit} onDragOver={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()}>
        <div className="ap__body">
          {account && <p className="ap__who">Signed in as <b>{account.email}</b><button type="button" className="ap__back" disabled={busy} onClick={() => { drafts.clear(); void signOut(); }}>Sign out</button></p>}
          {applied && <p className="ap__failed" role="status">You have already applied for this job.</p>}
          <fieldset disabled={busy}>
            <legend>1. Personal information</legend>
            <div className="ap__grid">
              <div className="ap__field">
                <label htmlFor="ap-name">Full name <i aria-hidden="true">*</i></label>
                <input {...described("name")} autoComplete="name" required maxLength={120} value={v.name} onChange={(e) => change("name", { name: e.target.value })} onBlur={() => leave("name")} />
                {message("name")}
              </div>
              <div className="ap__field">
                <label htmlFor="ap-email">Email address <i aria-hidden="true">*</i></label>
                <input {...described("email")} type="email" autoComplete="email" required readOnly={!!account} maxLength={254} value={v.email} onChange={(e) => change("email", { email: e.target.value })} onBlur={() => leave("email")} />
                {message("email")}
              </div>
              <div className="ap__field">
                <label htmlFor="ap-phone">Phone <small>(optional)</small></label>
                <input id="ap-phone" type="tel" autoComplete="tel" maxLength={40} value={v.phone} onChange={(e) => change(null, { phone: e.target.value })} />
              </div>
              <div className="ap__field">
                <label htmlFor="ap-location">Current location <small>(optional)</small></label>
                <input id="ap-location" autoComplete="address-level2" maxLength={120} placeholder="City, state" value={v.location} onChange={(e) => change(null, { location: e.target.value })} />
              </div>
            </div>
          </fieldset>

          <fieldset disabled={busy}>
            <legend>2. Resume <i aria-hidden="true">*</i></legend>
            <input ref={picker} {...described("resume")} className="ap__file" type="file" accept=".pdf,.doc,.docx" aria-label="Upload your resume, PDF, DOC or DOCX, up to 4 MB" aria-required="true"
              onChange={(e) => { pick(e.target.files?.[0] ?? v.file); e.target.value = ""; }} />
            {!v.file ? (
              <label htmlFor="ap-resume" className={over ? "ap__drop is-over" : "ap__drop"}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) pick(e.dataTransfer.files[0] ?? null); }}>
                <b>Upload your resume</b>
                <span>Drag and drop your file here, or <u>browse files</u></span>
                <small>PDF, DOC or DOCX · Maximum 4 MB</small>
              </label>
            ) : (
              <div className={errors.resume ? "ap__chosen is-bad" : "ap__chosen"} onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); if (!busy && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); }}>
                <p><b>{v.file.name}</b><small>{size(v.file.size)} · sent when you submit</small></p>
                <button type="button" onClick={() => picker.current?.click()}>Replace</button>
                <button type="button" onClick={() => pick(null)}>Remove</button>
              </div>
            )}
            {message("resume")}
          </fieldset>

          {CONNECTED && (
            <fieldset disabled={busy}>
              <legend>3. Consent</legend>
              <label className="ap__check">
                <input {...described("consent")} type="checkbox" required checked={v.consent} onChange={(e) => change("consent", { consent: e.target.checked })} />
                <span>I consent to the processing of my application and resume for recruitment purposes. <i aria-hidden="true">*</i></span>
              </label>
              <p className="ap__privacy">See how your details are used in the <Link href="/privacy" target="_blank">Privacy Policy</Link> (opens in a new tab).</p>
              {message("consent")}
            </fieldset>
          )}
          {!CONNECTED && <p className="note">Demo: your details stay in this browser. The file itself is not read or uploaded.</p>}
        </div>

        <footer className="ap__foot">
          {failed && <p className="ap__failed" role="alert">{failed}</p>}
          {busy && (
            <div className="ap__progress" role="status">
              <progress max={100} value={progress ?? 0} aria-label="Sending your application" />
              <span>{progress! < 100 ? `Sending your resume… ${progress}%` : "Saving your application…"}</span>
            </div>
          )}
          <button className="btn btn--block" type="submit" disabled={busy || applied || missing.length > 0} aria-describedby={missing.length ? "ap-missing" : undefined}>
            {busy ? "Submitting…" : "Submit application"}
          </button>
          {!busy && missing.length > 0 && <p className="ap__missing" id="ap-missing">Still needed: {missing.join(", ")}.</p>}
        </footer>
      </form>
    </>
  );
}

export function Applied({ job, reference, email, onClose }: { job: Job; reference: string; email: string; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  useFocusLater(heading);
  return (
    <div className="ap__done">
      <span aria-hidden="true">✓</span>
      <h2 ref={heading} tabIndex={-1}>Application received!</h2>
      <p>We&apos;ve successfully received your application for <b>{job.title}</b>.</p>
      <dl>
        <div><dt>Application ID</dt><dd>{reference}<button type="button" onClick={() => void navigator.clipboard?.writeText(reference).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</button></dd></div>
        <div><dt>Job</dt><dd>{job.title}</dd></div>
        <div><dt>Your email</dt><dd>{email}</dd></div>
        <div><dt>Status</dt><dd>Received</dd></div>
      </dl>
      <p className="muted">Please keep your application ID. A confirmation email is not sent yet.</p>
      {!CONNECTED && <Link className="btn" href="/portal">Track it in the portal</Link>}
      {CANDIDATE_ACCOUNTS && <Link className="btn" href="/account">View my applications</Link>}
      <button type="button" className={CONNECTED ? "btn" : "btn btn--ghost"} onClick={onClose}>Return to Careers</button>
    </div>
  );
}
