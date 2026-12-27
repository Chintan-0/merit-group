"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONNECTED } from "@/lib/backend";
import { Arrow } from "./Arrow";
import { Select } from "./Select";

const INDUSTRY = [
  { value: "technology", label: "Information Technology" },
  { value: "professional", label: "Professional Services" },
  { value: "agriculture", label: "Agriculture & Agritech" },
  { value: "lifescience", label: "Biomedical & Life Sciences" },
];
const SERVICE = [
  { value: "permanent-staffing", label: "Permanent Staffing" },
  { value: "contract-staffing", label: "Contract Staffing" },
  { value: "contract-to-hire", label: "Contract-to-Hire" },
  { value: "executive-search", label: "Executive Search" },
  { value: "talent-acquisition-rpo", label: "Talent Acquisition / RPO" },
];

/* Sends to the API when a backend is set; otherwise it only checks the fields. */
export function EnquiryForm() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const [work, setWork] = useState(false); // false: an employer is hiring, true: a job seeker
  const [industry, setIndustry] = useState(INDUSTRY[0].value);
  const [service, setService] = useState(SERVICE[0].value);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = (key: string, list: typeof INDUSTRY) => list.find((o) => o.value === params.get(key))?.value;
    // the address is only known in the browser, after the static page has loaded
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWork(params.get("for") === "work");
    setIndustry((v) => wanted("industry", INDUSTRY) ?? v);
    setService((v) => wanted("service", SERVICE) ?? v);
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const element = e.currentTarget;
    const values = new FormData(element);
    const text = (name: string) => String(values.get(name) ?? "").trim();
    const message = !text("name") ? "Enter your name."
      : !/^\S+@\S+\.\S+$/.test(text("email")) ? "Enter a valid email address."
      : !text("message") ? (work ? "Tell us what kind of work you want." : "Tell us which roles you are hiring for.")
      : CONNECTED && !work && !text("company") ? "Enter your company name."
      : "";
    setError(message);
    setSent(false);
    if (message) return;
    if (CONNECTED) {
      setBusy(true);
      try {
        const body = { ...Object.fromEntries(values), ...(work && { source: "job-seeker", service: "job-seeker" }) };
        const response = await fetch("/api/inquiries", { method: "POST",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!response.ok) throw new Error();
      } catch {
        setError("Unable to send your inquiry. Please try again.");
        return;
      } finally { setBusy(false); }
    }
    setSent(true);
    element.reset();
    setIndustry(INDUSTRY[0].value);
    setService(SERVICE[0].value);
  }

  return (
    <form method="post" className="panel" id="enquiry" noValidate onSubmit={submit}>
      <div className="who" role="group" aria-label="What brings you here?">
        {["I am hiring", "I am looking for work"].map((label, i) => (
          <button key={label} type="button" aria-pressed={work === (i === 1)} onClick={() => { setWork(i === 1); setError(""); setSent(false); }}>
            {label}
          </button>
        ))}
      </div>
      <div className="f2">
        <label>Your name<input name="name" autoComplete="name" /></label>
        {work
          ? <label>Email<input name="email" type="email" autoComplete="email" /></label>
          : <label>Company<input name="company" autoComplete="organization" /></label>}
      </div>
      <div className="f2">
        {!work && <label>Work email<input name="email" type="email" autoComplete="email" /></label>}
        <label>Industry<Select name="industry" label="Industry" options={INDUSTRY} value={industry} onChange={setIndustry} /></label>
      </div>
      {!work && <label>Service<Select name="service" label="Service" options={SERVICE} value={service} onChange={setService} /></label>}
      <label>{work ? "What kind of work are you looking for?" : "Roles you are hiring for"}<textarea name="message" rows={4} /></label>
      {work && <p className="muted">To apply with your resume, <Link href="/profile">fill in your profile</Link>.</p>}
      <p className="err" role="alert">{error}</p>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send inquiry"} <Arrow /></button>
      <p className="done-note" id="sent" role="status" hidden={!sent}>
        {CONNECTED ? "Thank you. Your inquiry has been received." : "Thank you. In the live site your inquiry would reach our team. This demo sends nothing."}
      </p>
    </form>
  );
}
