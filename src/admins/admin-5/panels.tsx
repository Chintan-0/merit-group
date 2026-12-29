"use client";

// The right-hand detail panels and the short forms that open over the page.
import { useState } from "react";
import { Check, ExternalLink, FileText, Video } from "lucide-react";
import { useMoves } from "./moves";
import { type Db, DOCUMENTS, INQUIRY_STATUSES, type InquiryStatus, type Stage, STAGES } from "./data";
import { appRef, Avatar, Badge, date, Dialog, Facts, lookup, type Modal, moveTo, type Panel, statusOf, useStore, when } from "./ui";
import { DateInput, FileInput, Select } from "./controls";

const form = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };
const team = (db: Db) => db.users.filter((u) => u.active).map((u) => u.name);
const staff = (db: Db) => db.users.filter((u) => u.active && u.role !== "Interviewer");
const idOf = (db: Db, name: string) => db.users.find((u) => u.name === name)?.id ?? "";

function ApplicationPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, live, act, open, show } = useStore();
  const moves = useMoves();
  const { app, person, job } = lookup(db, id);
  const [note, setNote] = useState("");
  const interviews = db.interviews.filter((i) => i.applicationId === id);
  return <Dialog drawer title="Application" onClose={onClose}>
    <div className="a5-person"><Avatar large name={person.name} /><div><h3>{person.name}</h3><p>{[person.email, person.phone].filter(Boolean).join(" · ")}</p><p>{person.location}</p></div></div>
    <div className="a5-stagebar">
      <label>Stage<Select value={app.outcome === "active" ? app.stage : ""} disabled={app.outcome !== "active"} onChange={(e) => moves.stage(app, e.target.value as Stage)}>
        {app.outcome !== "active" && <option value="" disabled>{app.outcome}</option>}
        {STAGES.map((s) => <option key={s}>{s}</option>)}
      </Select></label>
      <label>Recruiter<Select value={idOf(db, app.recruiter)} onChange={(e) => act.assign(id, e.target.value)}>
        <option value="">Unassigned</option>{staff(db).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </Select></label>
    </div>
    <h4>Application</h4>
    <Facts rows={[["Job", job.title], ["Application ID", appRef(id)], ["Applied", date(app.applied)], ["Status", <Badge key="s">{statusOf(app)}</Badge>]]} />
    <h4>Professional details</h4>
    <Facts rows={[["Experience", person.experience], ["Skills", <span className="a5-chips" key="k">{person.skills.map((s) => <i key={s}>{s}</i>)}</span>], ["Resume", <button key="r" className="a5-link" onClick={() => act.openResume(app.resumeId ?? "")}><FileText size={13} aria-hidden />{person.resume}</button>], ["LinkedIn", person.linkedin || "Not given"]]} />
    <h4>Notes</h4>
    {person.notes.map((n, i) => <p className="a5-note" key={i}>{n.text}<small>{n.by} · {date(n.at)}</small></p>)}
    <form className="a5-row" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; act.addNote(person.id, note.trim()); setNote(""); }}>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Add a note" /><button className="a5-btn">Add</button>
    </form>
    {!live && <><h4>Interviews</h4>
    {interviews.map((i) => <button className="a5-line" key={i.id} onClick={() => open({ kind: "interview", id: i.id })}><span>{i.round}<small>{when(i.when)} · {i.interviewer}</small></span><Badge>{i.status}</Badge></button>)}
    {app.outcome === "active" && <button className="a5-btn" onClick={() => show({ kind: "interview", applicationId: id })}>Schedule interview</button>}</>}
    <h4>Timeline</h4>
    <ol className="a5-timeline">{[...app.history].reverse().map((h, i) => <li key={i}><span>{h.text}</span><small>{date(h.at)}</small></li>)}</ol>
    <footer>
      <button className="a5-btn a5-btn--main" onClick={() => { onClose(); window.location.hash = "candidates/" + person.id; }}>Open full profile</button>
      {app.outcome === "active"
        ? <><button className="a5-btn" onClick={() => moves.outcome(app, "withdrawn")}>Withdrawn</button><button className="a5-btn a5-btn--danger" onClick={() => moves.outcome(app, "rejected")}>Reject</button></>
        : <button className="a5-btn" onClick={() => moves.outcome(app, "active")}>Reopen</button>}
    </footer>
  </Dialog>;
}

function CandidatePanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, open, go } = useStore();
  const person = db.candidates.find((c) => c.id === id)!;
  const apps = db.applications.filter((a) => a.candidateId === id);
  return <Dialog drawer title="Candidate" onClose={onClose}>
    <div className="a5-person"><Avatar large name={person.name} /><div><h3>{person.name}</h3><p>{[person.email, person.phone].filter(Boolean).join(" · ")}</p><p>{person.location}</p></div></div>
    <Facts rows={[["Experience", person.experience], ["Skills", <span className="a5-chips" key="k">{person.skills.map((s) => <i key={s}>{s}</i>)}</span>], ["Resume", person.resume], ["LinkedIn", person.linkedin || "Not given"]]} />
    <h4>Applications</h4>
    {apps.map((a) => <button className="a5-line" key={a.id} onClick={() => open({ kind: "application", id: a.id })}><span>{lookup(db, a.id).job.title}<small>{appRef(a.id)} · {date(a.applied)}</small></span><Badge>{statusOf(a)}</Badge></button>)}
    {!apps.length && <p className="a5-muted">No applications yet.</p>}
    <footer><button className="a5-btn a5-btn--main" onClick={() => go("candidates/" + id)}>Open full profile</button></footer>
  </Dialog>;
}

function InterviewPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, change, show, confirm } = useStore();
  const i = db.interviews.find((x) => x.id === id)!;
  const { person, job } = lookup(db, i.applicationId);
  return <Dialog drawer title="Interview" onClose={onClose}>
    <div className="a5-person"><Avatar large name={person.name} /><div><h3>{person.name}</h3><p>{job.title}</p><p>{person.email}</p></div></div>
    <Facts rows={[["Round", i.round], ["When", when(i.when)], ["Interviewer", i.interviewer], ["Status", <Badge key="s">{i.status}</Badge>], ["Meeting", <a key="m" className="a5-link" href={i.link} target="_blank" rel="noreferrer">{i.link.replace("https://", "")}<ExternalLink size={12} aria-hidden /></a>]]} />
    <h4>Feedback</h4>
    {i.feedback ? <p className="a5-note a5-pre">{i.feedback}</p> : i.status === "cancelled" ? <p className="a5-muted">This interview was cancelled.</p> :
      <form className="a5-form" onSubmit={(e) => { const v = form(e); change((d) => { const x = d.interviews.find((y) => y.id === id)!; x.status = "done"; x.feedback = `${v.recommend}\nTechnical ${v.technical}/5 · Communication ${v.communication}/5\n${v.comments}`; }, "Feedback saved"); }}>
        <label>Recommendation<Select name="recommend" required defaultValue=""><option value="" disabled>Choose one</option><option>Move forward</option><option>Another round</option><option>Do not move forward</option></Select></label>
        <div className="a5-two">{["technical", "communication"].map((k) => <label key={k}>{k[0].toUpperCase() + k.slice(1)}<Select name={k} defaultValue="3">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</Select></label>)}</div>
        <label>Comments<textarea name="comments" rows={3} required /></label>
        <button className="a5-btn a5-btn--main">Submit feedback</button>
      </form>}
    <footer>
      {i.status === "scheduled" && <>
        <a className="a5-btn" href={i.link} target="_blank" rel="noreferrer"><Video size={15} aria-hidden />Join</a>
        <button className="a5-btn" onClick={() => show({ kind: "interview", id })}>Reschedule</button>
        <button className="a5-btn a5-btn--danger" onClick={() => confirm("Cancel this interview?", "Cancel interview", () => change((d) => { d.interviews.find((y) => y.id === id)!.status = "cancelled"; }, "Interview cancelled"))}>Cancel interview</button>
      </>}
    </footer>
  </Dialog>;
}

function InquiryPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, act } = useStore();
  const q = db.inquiries.find((x) => x.id === id)!;
  const [note, setNote] = useState("");
  return <Dialog drawer title="Employer inquiry" onClose={onClose}>
    <div className="a5-person"><Avatar large name={q.company} /><div><h3>{q.company}</h3><p>{q.name} · {q.email}</p><p>{q.service} · {date(q.received)}</p></div></div>
    <p className="a5-note">{q.message}</p>
    <div className="a5-stagebar">
      <label>Status<Select value={q.status} onChange={(e) => act.setInquiry(id, { status: e.target.value as InquiryStatus })}>{INQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></label>
      <label>Owner<Select value={idOf(db, q.owner)} onChange={(e) => act.setInquiry(id, { ownerId: e.target.value })}><option value="">No one</option>{staff(db).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></label>
    </div>
    <h4>Follow-up notes</h4>
    {(q.notes ?? []).map((n, k) => <p className="a5-note" key={k}>{n}</p>)}
    <form className="a5-row" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; act.inquiryNote(id, note.trim()); setNote(""); }}>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened?" aria-label="Add a follow-up note" /><button className="a5-btn">Add</button>
    </form>
  </Dialog>;
}

function OfferPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, change, show } = useStore();
  const o = db.offers.find((x) => x.id === id)!;
  const { app, person, job } = lookup(db, o.applicationId);
  const set = (fn: (x: Db["offers"][number]) => void, note: string) => change((d) => fn(d.offers.find((y) => y.id === id)!), note);
  const done = DOCUMENTS.filter((k) => o.documents[k]).length;
  return <Dialog drawer title="Offer & onboarding" onClose={onClose}>
    <div className="a5-person"><Avatar large name={person.name} /><div><h3>{person.name}</h3><p>{job.title}</p></div></div>
    <Facts rows={[["Offer", <Badge key="s">{o.status}</Badge>], ["Salary", o.salary], ["Joining", date(o.joining)], ["Project", o.project || "Not allocated"], ["Stage", app.stage]]} />
    {o.status === "accepted" && <>
      <h4>Documents · {done} of {DOCUMENTS.length}</h4>
      <progress max={DOCUMENTS.length} value={done} />
      {DOCUMENTS.map((k) => <label className="a5-check" key={k}><input type="checkbox" checked={!!o.documents[k]} onChange={() => set((x) => { x.documents[k] = !x.documents[k]; }, "Checklist updated")} />{k}</label>)}
    </>}
    <footer>
      {o.status === "draft" && <button className="a5-btn a5-btn--main" onClick={() => set((x) => { x.status = "sent"; }, "Marked as sent (nothing was emailed)")}>Approve and mark sent</button>}
      {o.status === "sent" && <><button className="a5-btn a5-btn--main" onClick={() => set((x) => { x.status = "accepted"; }, "Marked accepted")}><Check size={15} aria-hidden />Mark accepted</button><button className="a5-btn" onClick={() => set((x) => { x.status = "declined"; }, "Marked declined")}>Declined</button></>}
      {o.status === "accepted" && app.stage !== "Onboarding" && app.stage !== "Joined" && <button className="a5-btn a5-btn--main" onClick={() => change((d) => moveTo(d, app.id, "Onboarding"), "Onboarding started")}>Start onboarding</button>}
      {o.status === "accepted" && app.stage === "Onboarding" && <button className="a5-btn a5-btn--main" onClick={() => change((d) => moveTo(d, app.id, "Joined"), "Joining confirmed")}>Confirm joined</button>}
      {app.stage !== "Joined" && <button className="a5-btn" onClick={() => show({ kind: "offer", applicationId: app.id, id })}>{o.status === "accepted" ? "Update joining information" : "Edit offer"}</button>}
    </footer>
  </Dialog>;
}

export function Panels({ panel, onClose }: { panel: Panel; onClose: () => void }) {
  const View = { application: ApplicationPanel, candidate: CandidatePanel, interview: InterviewPanel, inquiry: InquiryPanel, offer: OfferPanel }[panel.kind];
  return <View key={panel.kind + panel.id} id={panel.id} onClose={onClose} />;
}

export function Modals({ modal, onClose }: { modal: Modal; onClose: () => void }) {
  const { db, live, act, change, open } = useStore();
  const [busy, setBusy] = useState(false);
  const [wantsJob, setWantsJob] = useState("");
  const buttons = (label: string) => <div className="a5-row a5-row--end"><button type="button" className="a5-btn" onClick={onClose}>Cancel</button><button className="a5-btn a5-btn--main">{label}</button></div>;
  const uid = () => Date.now().toString(36);

  if (modal.kind === "candidate") return <Dialog title="Add a candidate" onClose={onClose}>
    <form className="a5-form" onSubmit={async (e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const file = data.get("resume") as File | null;
      const { job, resume: _r, ...fields } = Object.fromEntries(data) as Record<string, string>;
      setBusy(true);
      const ok = await act.addCandidate(fields as unknown as Parameters<typeof act.addCandidate>[0], job, file?.size ? file : null);
      setBusy(false);
      if (ok) onClose();
    }}>
      <label>Full name *<input name="name" required autoFocus /></label>
      <div className="a5-two"><label>Email *<input name="email" type="email" required /></label><label>Phone<input name="phone" /></label></div>
      <div className="a5-two"><label>Location<input name="location" /></label><label>Experience<input name="experience" placeholder="e.g. 4 years" /></label></div>
      <label>Skills<input name="skills" placeholder="Separate with commas" /></label>
      <label>Apply to<Select name="job" value={wantsJob} onChange={(e) => setWantsJob(e.target.value)}><option value="">No job yet</option>{db.jobs.filter((j) => j.status === "open").map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</Select></label>
      {live && <>
        <label>Resume{wantsJob ? " *" : ""}<FileInput name="resume" accept=".pdf,.doc,.docx" required={!!wantsJob} /></label>
        <label className="a5-check"><input type="checkbox" required={!!wantsJob} />The candidate has agreed to Merit Group storing their details and resume</label>
      </>}
      <div className="a5-row a5-row--end"><button type="button" className="a5-btn" onClick={onClose}>Cancel</button><button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Saving…" : "Add candidate"}</button></div>
    </form>
  </Dialog>;

  if (modal.kind === "interview") {
    const old = db.interviews.find((i) => i.id === modal.id);
    const chosen = old?.applicationId ?? modal.applicationId ?? "";
    return <Dialog title={old ? "Reschedule interview" : "Schedule an interview"} onClose={onClose}>
      <form className="a5-form" onSubmit={(e) => {
        const v = form(e); const id = old?.id ?? "i" + uid();
        change((d) => {
          const next = { id, applicationId: v.application ?? chosen, when: v.when, round: v.round, interviewer: v.interviewer, link: v.link, status: "scheduled" as const, feedback: "" };
          if (old) Object.assign(d.interviews.find((i) => i.id === id)!, next); else d.interviews.push(next);
        }, old ? "Interview rescheduled" : "Interview scheduled (no invite was sent)");
        onClose();
        open({ kind: "interview", id });
      }}>
        <label>Candidate *<Select name="application" required defaultValue={chosen} disabled={!!old}><option value="" disabled>Choose a candidate</option>{db.applications.filter((a) => a.outcome === "active" && a.stage !== "Joined").map((a) => <option key={a.id} value={a.id}>{lookup(db, a.id).person.name} · {lookup(db, a.id).job.title}</option>)}</Select></label>
        <div className="a5-two"><label>Round<Select name="round" defaultValue={old?.round}>{["Screening call", "First interview", "Technical interview", "Final interview"].map((r) => <option key={r}>{r}</option>)}</Select></label>
          <label>Date and time *<DateInput name="when" type="datetime-local" required defaultValue={old?.when} /></label></div>
        <label>Interviewer<Select name="interviewer" defaultValue={old?.interviewer}>{team(db).map((n) => <option key={n}>{n}</option>)}</Select></label>
        <label>Meeting link *<input name="link" type="url" required placeholder="Google Meet or Teams link" defaultValue={old?.link} /></label>
        {buttons(old ? "Save new time" : "Schedule")}
      </form>
    </Dialog>;
  }

  if (modal.kind === "offer") {
    const old = db.offers.find((o) => o.id === modal.id);
    const { person, job } = lookup(db, modal.applicationId);
    return <Dialog title={old ? "Joining information" : "Prepare offer"} onClose={onClose}>
      <form className="a5-form" onSubmit={(e) => {
        const v = form(e); const id = old?.id ?? "o" + uid();
        change((d) => {
          if (old) Object.assign(d.offers.find((o) => o.id === id)!, { salary: v.salary, joining: v.joining, project: v.project });
          else { d.offers.push({ id, applicationId: modal.applicationId, status: "draft", salary: v.salary, joining: v.joining, project: v.project, documents: {} }); moveTo(d, modal.applicationId, "Offer"); }
        }, old ? "Saved" : "Offer drafted");
        onClose();
        open({ kind: "offer", id });
      }}>
        <p className="a5-muted">{person.name} · {job.title}</p>
        <div className="a5-two"><label>Salary *<input name="salary" required defaultValue={old?.salary} /></label><label>Joining date *<DateInput name="joining" type="date" required defaultValue={old?.joining} /></label></div>
        <label>Project<input name="project" defaultValue={old?.project} /></label>
        {buttons(old ? "Save" : "Save draft")}
      </form>
    </Dialog>;
  }

  return <Dialog title="Invite a team member" onClose={onClose}>
    <form className="a5-form" onSubmit={(e) => { const v = form(e); change((d) => { d.users.push({ id: "u" + uid(), name: v.name, email: v.email, role: v.role as Db["users"][number]["role"], active: true }); }, "Added (no email was sent)"); onClose(); }}>
      <label>Name *<input name="name" required autoFocus /></label><label>Work email *<input name="email" type="email" required /></label>
      <label>Role<Select name="role" defaultValue="Recruiter"><option>Super admin</option><option>Recruiter</option><option>Interviewer</option></Select></label>
      {buttons("Send invite")}
    </form>
  </Dialog>;
}
