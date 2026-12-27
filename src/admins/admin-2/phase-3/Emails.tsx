"use client";

import { useState } from "react";
import { DataTable, Head, values } from "../parts";
import { Mail, Save, Send } from "lucide-react";
import { newId, today, useAdmin } from "../Shell";

export function Emails() {
  const { db, change, toast } = useAdmin();
  const [templateId, setTemplateId] = useState(db.templates[0].id);
  const [applicationId, setApplicationId] = useState(db.applications[0].id);
  const template = db.templates.find((t) => t.id === templateId)!;
  const application = db.applications.find((a) => a.id === applicationId)!;
  const person = db.candidates.find((c) => c.id === application.candidateId)!;
  const role = db.jobs.find((j) => j.id === application.jobId)!.title;
  const fill = (text: string) => text.replaceAll("{name}", person.name).replaceAll("{role}", role);

  return <>
    <Head icon={<Mail size={18} aria-hidden />} title="Emails" note="Edit templates and preview them. This preview sends nothing." />
    <div className="a2-filters">
      <label className="a2-inline">Template<select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>{db.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label className="a2-inline">Candidate<select value={applicationId} onChange={(e) => setApplicationId(e.target.value)}>{db.applications.map((a) => <option key={a.id} value={a.id}>{db.candidates.find((c) => c.id === a.candidateId)!.name}</option>)}</select></label>
    </div>
    <div className="a2-two">
      <form key={templateId} className="a2-card a2-form" onSubmit={(e) => { const v = values(e); change((d) => { Object.assign(d.templates.find((t) => t.id === templateId)!, v); }); toast("Template saved"); }}>
        <h2>Template</h2>
        <label>Subject<input name="subject" defaultValue={template.subject} required /></label>
        <label>Message<textarea name="body" rows={6} defaultValue={template.body} required /></label>
        <p className="a2-muted">{"{name}"} and {"{role}"} are filled in for each person.</p>
        <button className="a2-btn"><Save size={14} aria-hidden />Save template</button>
      </form>
      <div>
        <section className="a2-card">
          <h2>Preview</h2>
          <p className="a2-muted">To: {person.email}</p>
          <p><b>{fill(template.subject)}</b></p>
          <p className="a2-mail">{fill(template.body)}</p>
          <button className="a2-btn a2-btn--main" onClick={() => { change((d) => { d.outbox.unshift({ id: newId("e"), to: person.email, subject: fill(template.subject), at: today() }); }); toast("Added to the outbox. Nothing was sent."); }}><Send size={14} aria-hidden />Send (preview)</button>
        </section>
      <h2 className="a2-sub">Outbox</h2>
      <DataTable rows={db.outbox} empty="No emails yet." columns={[
        { label: "To", sort: (m) => m.to, cell: (m) => m.to },
        { label: "Subject", sort: (m) => m.subject, cell: (m) => m.subject },
        { label: "Date", sort: (m) => m.at, cell: (m) => m.at },
      ]} />
      </div>
    </div>
  </>;
}
