"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow } from "./Arrow";

export function EnquiryForm() {
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    for (const key of ["industry", "service"]) {
      const el = form.current?.elements.namedItem(key) as HTMLSelectElement | null;
      const value = params.get(key);
      if (el && value && Array.from(el.options).some((o) => o.value === value)) el.value = value;
    }
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const element = e.currentTarget;
    const values = new FormData(element);
    const text = (name: string) => String(values.get(name) ?? "").trim();
    const message = !text("name") ? "Enter your name."
      : !/^\S+@\S+\.\S+$/.test(text("email")) ? "Enter a valid email address."
      : !text("message") ? "Tell us which roles you are hiring for."
      : "";
    setError(message);
    setSent(false);
    if (message) return;
    if (!text("company")) { setError("Enter your company name."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/inquiries", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(values)) });
      if (!response.ok) throw new Error("Unable to send your inquiry. Please try again.");
      setSent(true);
      element.reset();
    } catch {
      setError("Unable to send your inquiry. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <form ref={form} className="panel" id="enquiry" noValidate onSubmit={submit}>
      <div className="f2">
        <label>Your name<input name="name" autoComplete="name" /></label>
        <label>Company<input name="company" autoComplete="organization" /></label>
      </div>
      <div className="f2">
        <label>Work email<input name="email" type="email" autoComplete="email" /></label>
        <label>Industry
          <select name="industry">
            <option value="technology">Information Technology</option>
            <option value="professional">Professional Services</option>
            <option value="agriculture">Agriculture &amp; Agritech</option>
            <option value="lifescience">Biomedical &amp; Life Sciences</option>
          </select>
        </label>
      </div>
      <label>Service
        <select name="service">
          <option value="permanent-staffing">Permanent Staffing</option>
          <option value="contract-staffing">Contract Staffing</option>
          <option value="contract-to-hire">Contract-to-Hire</option>
          <option value="executive-search">Executive Search</option>
          <option value="talent-acquisition-rpo">Talent Acquisition / RPO</option>
        </select>
      </label>
      <label>Roles you are hiring for<textarea name="message" rows={4} /></label>
      <p className="err" role="alert">{error}</p>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send inquiry"} <Arrow /></button>
      <p className="done-note" id="sent" role="status" hidden={!sent}>
        Thank you. Your inquiry has been received.
      </p>
    </form>
  );
}
