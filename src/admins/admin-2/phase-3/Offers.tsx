"use client";

import { useState } from "react";
import { type Db, DOCUMENTS, type Offer } from "../data";
import { Head, Modal, Person, Pill, values } from "../parts";
import { Check, Eye, FileCheck, Plus, Send, X } from "lucide-react";
import { newId, today, useAdmin } from "../Shell";

const who = (db: Db, applicationId: string) => {
  const a = db.applications.find((x) => x.id === applicationId)!;
  return { name: db.candidates.find((c) => c.id === a.candidateId)!.name, job: db.jobs.find((j) => j.id === a.jobId)!.title };
};

export function Offers() {
  const { db, change, toast, me } = useAdmin();
  const [adding, setAdding] = useState(false);
  const [letter, setLetter] = useState<Offer | null>(null);
  const ready = db.applications.filter((a) => a.outcome === "active" && (a.stage === "Selected" || a.stage === "Offer") && !db.offers.some((o) => o.applicationId === a.id));

  const update = (id: string, fn: (o: Offer) => void, text?: string) => {
    change((d) => {
      const o = d.offers.find((x) => x.id === id)!;
      fn(o);
      const a = d.applications.find((x) => x.id === o.applicationId)!;
      if (o.status === "accepted" && a.stage !== "Onboarding" && a.stage !== "Joined") a.stage = "Onboarding";
      if (text) a.history.push({ at: today(), text: text + " by " + me });
    });
    if (text) toast(text);
  };

  return <>
    <Head icon={<FileCheck size={18} aria-hidden />} title="Offers and onboarding" note="Offer letters, acceptance, joining documents and project."><button className="a2-btn a2-btn--main" onClick={() => setAdding(true)}><Plus size={15} aria-hidden />New offer</button></Head>
    {db.offers.map((o) => <article className="a2-card" key={o.id}>
      <div className="a2-row"><Person name={who(db, o.applicationId).name} sub={who(db, o.applicationId).job}><h2>{who(db, o.applicationId).name}</h2></Person><Pill>{o.status}</Pill></div>
      <p className="a2-muted">{o.salary} · joining {o.joining}</p>
      <div className="a2-row a2-row--start">
        <button className="a2-btn" onClick={() => setLetter(o)}><Eye size={14} aria-hidden />View letter</button>
        {o.status === "draft" && <button className="a2-btn a2-btn--main" onClick={() => update(o.id, (x) => { x.status = "sent"; }, "Offer marked as sent")}><Send size={14} aria-hidden />Mark as sent</button>}
        {o.status === "sent" && <><button className="a2-btn a2-btn--main" onClick={() => update(o.id, (x) => { x.status = "accepted"; }, "Offer accepted")}><Check size={14} aria-hidden />Accepted</button><button className="a2-btn" onClick={() => update(o.id, (x) => { x.status = "declined"; }, "Offer declined")}><X size={14} aria-hidden />Declined</button></>}
      </div>
      {o.status === "accepted" && <>
        <h3>Joining documents ({DOCUMENTS.filter((d) => o.documents[d]).length} of {DOCUMENTS.length})</h3>
        <div className="a2-checks">{DOCUMENTS.map((doc) => <label key={doc}><input type="checkbox" checked={!!o.documents[doc]} onChange={(e) => update(o.id, (x) => { x.documents[doc] = e.target.checked; })} />{doc}</label>)}</div>
        <form className="a2-inline" onSubmit={(e) => { const v = values(e); update(o.id, (x) => { x.project = v.project; }, "Project set"); }}>
          <label className="a2-inline">Project<input name="project" defaultValue={o.project} placeholder="Not allocated" /></label><button className="a2-btn">Save</button>
        </form>
        {db.applications.find((a) => a.id === o.applicationId)!.stage === "Joined"
          ? <p><Pill>joined</Pill></p>
          : <button className="a2-btn a2-row--start" onClick={() => { change((d) => { const a = d.applications.find((x) => x.id === o.applicationId)!; a.stage = "Joined"; a.history.push({ at: today(), text: "Joining confirmed by " + me }); }); toast("Joining confirmed"); }}>Confirm joining</button>}
      </>}
    </article>)}
    {adding && <Modal title="New offer" close={() => setAdding(false)}>
      {ready.length ? <form className="a2-form" onSubmit={(e) => { const v = values(e); change((d) => { d.offers.unshift({ id: newId("o"), applicationId: v.applicationId, status: "draft", salary: v.salary, joining: v.joining, project: "", documents: {} }); d.applications.find((a) => a.id === v.applicationId)!.stage = "Offer"; }); setAdding(false); toast("Offer drafted"); }}>
        <label>Candidate<select name="applicationId">{ready.map((a) => <option key={a.id} value={a.id}>{who(db, a.id).name} · {who(db, a.id).job}</option>)}</select></label>
        <label>Salary<input name="salary" required placeholder="$90,000" /></label>
        <label>Joining date<input type="date" name="joining" required /></label>
        <button className="a2-btn a2-btn--main">Create draft</button>
      </form> : <p>No one is waiting for an offer. Move an application to “Selected” first.</p>}
    </Modal>}
    {letter && <Modal title="Offer letter" close={() => setLetter(null)}>
      <p>Dear {who(db, letter.applicationId).name},</p>
      <p>We are pleased to offer you the role of <b>{who(db, letter.applicationId).job}</b> at Merit Group Inc., with a salary of {letter.salary}. Your joining date is {letter.joining}.</p>
      <p>Sample wording. The real letter needs to be approved before it is used.</p>
    </Modal>}
  </>;
}
