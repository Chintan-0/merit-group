"use client";

// The right-hand detail panels and the short forms that open over the page.
import { useState } from "react";
import { Check, Copy, Download, ExternalLink, FileText, Video } from "lucide-react";
import { FIELDS, preview, TEMPLATE } from "./letter";
import { useSession } from "./api/session";
import { useMoves } from "./moves";
import { type Db, DOCUMENTS, INQUIRY_STATUSES, type InquiryStatus, type Stage, STAGES } from "./data";
import { appRef, Avatar, Badge, date, Dialog, Facts, lookup, type Modal, type Panel, statusOf, useStore, when } from "./ui";
import { DateInput, FileInput, Select } from "./controls";

const form = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };
const staff = (db: Db) => db.users.filter((u) => u.active && u.role !== "Interviewer");
const idOf = (db: Db, name: string) => db.users.find((u) => u.name === name)?.id ?? "";

function ApplicationPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, act, open, show } = useStore();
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
    <h4>Interviews</h4>
    {interviews.map((i) => <button className="a5-line" key={i.id} onClick={() => open({ kind: "interview", id: i.id })}><span>{i.round}<small>{when(i.when)} · {i.interviewer}</small></span><Badge>{i.status}</Badge></button>)}
    {app.outcome === "active" && <button className="a5-btn" onClick={() => show({ kind: "interview", applicationId: id })}>Schedule interview</button>}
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

/** The invitation to paste into an email or message, with the time zone spelled out. */
const invite = (name: string, job: string, round: string, at: string, link: string) => `Hello ${name},

${round} for ${job} with Merit Group
${new Date(at).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })}
Join: ${link}

Merit Group`;

function InterviewPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { db, act, show, confirm, toast } = useStore();
  const { me } = useSession();
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const i = db.interviews.find((x) => x.id === id);
  if (!i) return null;
  const { app, person, job } = lookup(db, i.applicationId);
  const manages = me.role !== "interviewer";
  const copy = () => navigator.clipboard.writeText(invite(person.name, job.title, i.round, i.when, i.link))
    .then(() => toast("Invite copied"), () => toast("Could not copy. Select the link and copy it.", true));
  return <Dialog drawer title="Interview" onClose={onClose}>
    <div className="a5-person"><Avatar large name={person.name} /><div><h3>{person.name}</h3><p>{job.title}</p><p>{person.email}</p></div></div>
    <Facts rows={[["Round", i.round], ["When", when(i.when) + " (your time)"], ["Interviewer", i.interviewer], ["Status", <Badge key="s">{i.status}</Badge>], ["Meeting", <a key="m" className="a5-link" href={i.link} target="_blank" rel="noreferrer">{i.link.replace("https://", "")}<ExternalLink size={12} aria-hidden /></a>], ["Resume", <button key="r" className="a5-link" onClick={() => act.openResume(app.resumeId ?? "")}><FileText size={13} aria-hidden />{person.resume}</button>]]} />
    <h4>Feedback</h4>
    {i.feedback && !again ? <><p className="a5-note a5-pre">{i.feedback}</p><button className="a5-link" onClick={() => setAgain(true)}>Correct this feedback</button></>
      : i.status === "cancelled" ? <p className="a5-muted">This interview was cancelled.</p> :
      <form className="a5-form" onSubmit={async (e) => { const v = form(e); setBusy(true); if (await act.giveFeedback(id, v as Parameters<typeof act.giveFeedback>[1])) setAgain(false); setBusy(false); }}>
        <label>Recommendation<Select name="recommendation" required defaultValue=""><option value="" disabled>Choose one</option><option>Move forward</option><option>Another round</option><option>Do not move forward</option></Select></label>
        <div className="a5-two">{["technical", "communication"].map((k) => <label key={k}>{k[0].toUpperCase() + k.slice(1)}<Select name={k} defaultValue="3">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</Select></label>)}</div>
        <label>Comments<textarea name="comments" rows={3} maxLength={3000} required /></label>
        <button className="a5-btn a5-btn--main" disabled={busy}>Submit feedback</button>
      </form>}
    <footer>
      {i.status === "scheduled" && <>
        <a className="a5-btn" href={i.link} target="_blank" rel="noreferrer"><Video size={15} aria-hidden />Join</a>
        {manages && <>
          <button className="a5-btn" onClick={copy}><Copy size={15} aria-hidden />Copy invite</button>
          <button className="a5-btn" onClick={() => show({ kind: "interview", id })}>Reschedule</button>
          <button className="a5-btn a5-btn--danger" onClick={() => confirm("Cancel this interview?", "Cancel interview", () => act.cancelInterview(id))}>Cancel interview</button>
        </>}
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
  const { db, act, show, confirm, today } = useStore();
  const { me } = useSession();
  const o = db.offers.find((x) => x.id === id);
  const [link, setLink] = useState("");
  if (!o) return null;
  const { app, person, job } = lookup(db, o.applicationId);
  const boss = me.role === "super_admin";
  const closed = app.outcome !== "active";
  const done = DOCUMENTS.filter((k) => o.documents[k]).length;
  const letter = o.letter ?? preview(o.body ?? TEMPLATE, { name: person.name, job: job.title, location: job.location, type: job.type, salary: o.salary, joining: o.joining, project: o.project, today });
  const edit = () => show({ kind: "offer", applicationId: app.id, id });
  const approve = () => confirm(db.mail ? `Approve and email this letter to ${person.email}?` : "Approve this offer letter?", db.mail ? "Approve and send" : "Approve", () => act.approveOffer(id, o.revision ?? 1, !!db.mail));
  const withdraw = <button className="a5-btn a5-btn--danger" onClick={() => confirm("Withdraw this offer?", "Withdraw offer", () => act.withdrawOffer(id))}>Withdraw</button>;
  return <Dialog drawer title="Offer & onboarding" onClose={onClose}>
    <div className="a5-person"><Avatar large name={person.name} /><div><h3>{person.name}</h3><p>{job.title}</p><p>{person.email}</p></div></div>
    <Facts rows={[["Offer", <Badge key="s">{o.status}</Badge>], ["Salary", o.salary], ["Joining", date(o.joining)], ["Project", o.project || "Not allocated"], ["Stage", app.stage], ...(o.approvedBy ? [["Approved by", o.approvedBy] as [string, string]] : []), ...(o.sentAt ? [["Sent", date(o.sentAt) + (o.sentVia === "email" ? " by email" : " by hand")] as [string, string]] : [])]} />
    {o.status === "pending_approval" && !boss && <p className="a5-muted">Waiting for a super admin to approve it.</p>}
    {o.status === "approved" && !db.mail && <p className="a5-muted">Email is not set up. Download the letter, send it yourself, then mark it as sent.</p>}
    {o.status === "accepted" && <>
      <h4>Documents · {done} of {DOCUMENTS.length}</h4>
      <progress max={DOCUMENTS.length} value={done} />
      {DOCUMENTS.map((k) => <label className="a5-check" key={k}><input type="checkbox" checked={!!o.documents[k]} onChange={() => act.tickDocument(id, k, !o.documents[k])} />{k}</label>)}
    </>}
    {(o.status === "sent" || o.status === "accepted") && !closed && <>
      <h4>Candidate’s private link</h4>
      <p className="a5-muted">They can read, accept or decline, and upload the signed letter. Valid for 14 days; a new link replaces the old one.</p>
      {link ? <div className="a5-row"><input readOnly aria-label="Candidate link" value={link} onFocus={(e) => e.target.select()} /><button className="a5-btn" onClick={() => void navigator.clipboard?.writeText(link)}><Copy size={15} aria-hidden />Copy</button><a className="a5-btn" href={link} target="_blank" rel="noreferrer">Open</a></div>
        : <button className="a5-btn" onClick={async () => setLink(await act.offerLink(id) ?? "")}>Create link</button>}
    </>}
    {!db.mail && (o.status === "approved" || o.status === "sent") && !closed && <>
      <h4>Email preview <Badge>Not sent</Badge></h4>
      <p className="a5-muted">Email is not set up, so nothing reaches {person.name}. This is the message they would get.</p>
      <div className="a5-mail">
        <p><b>To</b> {person.email}</p>
        <p><b>Subject</b> Your offer from Merit Group: {job.title}</p>
        <p className="a5-pre">{`Hello ${person.name},\n\nYour offer letter for ${job.title} is attached. Please answer online at ${link || "(their private link, created after the offer is marked as sent)"}.\n\nMerit Group`}</p>
        <p><b>Attachment</b> Merit-Group-offer.pdf</p>
      </div>
    </>}
    {o.acceptedName && <p className="a5-muted">Accepted online as “{o.acceptedName}”.</p>}
    {o.signed && <button className="a5-btn" onClick={() => act.openSigned(id)}><FileText size={15} aria-hidden />Signed copy</button>}
    <h4>Letter</h4>
    <p className="a5-note a5-pre">{letter}</p>
    <footer>
      <button className="a5-btn" onClick={() => act.downloadOffer(id)}><Download size={15} aria-hidden />Download PDF</button>
      {!closed && <>
        {(o.status === "draft" || o.status === "pending_approval") && boss && <button className="a5-btn a5-btn--main" onClick={approve}><Check size={15} aria-hidden />{db.mail ? "Approve and send" : "Approve"}</button>}
        {o.status === "draft" && !boss && <button className="a5-btn a5-btn--main" onClick={() => act.submitOffer(id)}>Send for approval</button>}
        {(o.status === "approved" || o.status === "sending") && db.mail && <button className="a5-btn a5-btn--main" onClick={() => act.sendOffer(id)}>Email it</button>}
        {o.status === "approved" && <button className="a5-btn" onClick={() => act.markSent(id)}>Mark as sent</button>}
        {o.status === "sent" && <><button className="a5-btn a5-btn--main" onClick={() => act.answerOffer(id, "accepted")}><Check size={15} aria-hidden />Mark accepted</button><button className="a5-btn" onClick={() => act.answerOffer(id, "declined")}>Declined</button>{withdraw}</>}
        {o.status === "accepted" && app.stage !== "Onboarding" && app.stage !== "Joined" && <button className="a5-btn a5-btn--main" onClick={() => act.moveStage(app.id, "Onboarding")}>Start onboarding</button>}
        {o.status === "accepted" && app.stage === "Onboarding" && <button className="a5-btn a5-btn--main" onClick={() => confirm(`Confirm that ${person.name} has joined? This cannot be undone.`, "Confirm joined", () => act.moveStage(app.id, "Joined"))}>Confirm joined</button>}
        {o.status === "accepted" && app.stage !== "Joined" && boss && withdraw}
        {o.status !== "sent" && o.status !== "sending" && app.stage !== "Joined" && <button className="a5-btn" onClick={edit}>{o.status === "accepted" ? "Update joining information" : o.status === "declined" || o.status === "withdrawn" ? "Offer again" : "Edit letter"}</button>}
      </>}
    </footer>
  </Dialog>;
}

/** The letter builder: the details, the wording, and what the candidate will read. */
function OfferBuilder({ applicationId, id, onClose }: { applicationId: string; id?: string; onClose: () => void }) {
  const { db, act, open, today } = useStore();
  const old = db.offers.find((o) => o.id === id);
  const { person, job } = lookup(db, applicationId);
  const joiningOnly = old?.status === "accepted";
  const [draft, setDraft] = useState({ salary: old?.salary ?? "", joining: old?.joining ?? "", project: old?.project ?? "", body: old?.body ?? TEMPLATE });
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof draft) => (e: { target: { value: string } }) => { const value = e.target.value; setDraft((d) => ({ ...d, [key]: value })); };
  return <Dialog title={joiningOnly ? "Joining information" : old ? "Edit offer letter" : "Prepare offer"} onClose={onClose}>
    <form className="a5-form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      const saved = await act.saveOffer(old?.id ?? "", { applicationId, ...draft });
      setBusy(false);
      if (!saved) return;
      onClose();
      open({ kind: "offer", id: saved });
    }}>
      <p className="a5-muted">{person.name} · {job.title}</p>
      <div className="a5-two">
        {!joiningOnly && <label>Salary *<input required maxLength={120} placeholder="e.g. $95,000 per year" value={draft.salary} onChange={set("salary")} /></label>}
        <label>Joining date *<DateInput type="date" required value={draft.joining} onChange={set("joining")} /></label>
      </div>
      <label>Project<input maxLength={120} value={draft.project} onChange={set("project")} /></label>
      {!joiningOnly && <>
        <label>Letter wording<textarea rows={10} required maxLength={8000} value={draft.body} onChange={set("body")} /></label>
        <p className="a5-muted">These are filled in for you: {FIELDS}</p>
        <h4>Preview</h4>
        <p className="a5-note a5-pre">{preview(draft.body, { ...draft, name: person.name, job: job.title, location: job.location, type: job.type, today })}</p>
      </>}
      <div className="a5-row a5-row--end"><button type="button" className="a5-btn" onClick={onClose}>Cancel</button><button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Saving…" : "Save"}</button></div>
    </form>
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
      <form className="a5-form" onSubmit={async (e) => {
        const v = form(e);
        setBusy(true);
        const id = await act.saveInterview(old?.id ?? "", { applicationId: v.application ?? chosen, when: v.when, round: v.round, interviewerId: v.interviewer, link: v.link });
        setBusy(false);
        if (!id) return;
        onClose();
        open({ kind: "interview", id });
      }}>
        <label>Candidate *<Select name="application" required defaultValue={chosen} disabled={!!old}><option value="" disabled>Choose a candidate</option>{db.applications.filter((a) => a.outcome === "active" && a.stage !== "Joined").map((a) => <option key={a.id} value={a.id}>{lookup(db, a.id).person.name} · {lookup(db, a.id).job.title}</option>)}</Select></label>
        <div className="a5-two"><label>Round<Select name="round" defaultValue={old?.round}>{["Screening call", "First interview", "Technical interview", "Final interview"].map((r) => <option key={r}>{r}</option>)}</Select></label>
          <label>Date and time *<DateInput name="when" type="datetime-local" required defaultValue={old?.when} /></label></div>
        <label>Interviewer<Select name="interviewer" defaultValue={old ? old.interviewerId ?? idOf(db, old.interviewer) : undefined}>{db.users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></label>
        <label>Meeting link *<input name="link" type="url" required pattern="https://.*" title="Starts with https://" placeholder="Paste a Google Meet, Zoom or Teams link" defaultValue={old?.link} /></label>
        <div className="a5-row a5-row--end"><button type="button" className="a5-btn" onClick={onClose}>Cancel</button><button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Saving…" : old ? "Save changes" : "Schedule"}</button></div>
      </form>
    </Dialog>;
  }

  if (modal.kind === "offer") return <OfferBuilder applicationId={modal.applicationId} id={modal.id} onClose={onClose} />;

  return <Dialog title="Invite a team member" onClose={onClose}>
    <form className="a5-form" onSubmit={(e) => { const v = form(e); change((d) => { d.users.push({ id: "u" + uid(), name: v.name, email: v.email, role: v.role as Db["users"][number]["role"], active: true }); }, "Added (no email was sent)"); onClose(); }}>
      <label>Name *<input name="name" required autoFocus /></label><label>Work email *<input name="email" type="email" required /></label>
      <label>Role<Select name="role" defaultValue="Recruiter"><option>Super admin</option><option>Recruiter</option><option>Interviewer</option></Select></label>
      {buttons("Send invite")}
    </form>
  </Dialog>;
}
