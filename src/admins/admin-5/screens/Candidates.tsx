"use client";

// The candidate directory, and the full profile with its five tabs.
import { useState } from "react";
import { FileText, Plus } from "lucide-react";
import { type Candidate } from "../data";
import type { CandidateFields } from "../actions";
import { appRef, Avatar, Badge, date, Dialog, Empty, Facts, Head, lookup, Menu, SearchBox, statusOf, Table, Tabs, useStore, when } from "../ui";
import { FileInput, Select } from "../controls";

const SIZE = 8;

export function Candidates() {
  const { db, open, show } = useStore();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const latest = (c: Candidate) => db.applications.filter((a) => a.candidateId === c.id).sort((a, b) => b.applied.localeCompare(a.applied))[0];
  const role = (c: Candidate) => { const a = latest(c); return a ? lookup(db, a.id).job.title : "No application"; };
  const rows = db.candidates.filter((c) => (c.name + " " + c.location + " " + c.skills.join(" ") + " " + role(c)).toLowerCase().includes(search.toLowerCase()));
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const at = Math.min(page, pages - 1);

  return <>
    <Head title="Candidates" note="Everyone who has applied or been added.">
      <button className="a5-btn a5-btn--main" onClick={() => show({ kind: "candidate" })}><Plus size={15} aria-hidden />Add candidate</button>
    </Head>
    <div className="a5-controls"><SearchBox value={search} onChange={(v) => { setSearch(v); setPage(0); }} label="Search name, skill, role or place" /></div>
    <Table rows={rows.slice(at * SIZE, (at + 1) * SIZE)} onRow={(c) => open({ kind: "candidate", id: c.id })} empty="No candidates match that search." columns={[
      { label: "Name", cell: (c) => <span className="a5-who"><Avatar name={c.name} /><button className="a5-name" onClick={(e) => { e.stopPropagation(); open({ kind: "candidate", id: c.id }); }}>{c.name}</button></span> },
      { label: "Role", cell: role },
      { label: "Experience", cell: (c) => c.experience, narrow: true },
      { label: "Location", cell: (c) => c.location },
      { label: "Skills", cell: (c) => <span className="a5-chips">{c.skills.slice(0, 3).map((s) => <i key={s}>{s}</i>)}</span> },
      { label: "Latest status", narrow: true, cell: (c) => latest(c) ? <Badge>{statusOf(latest(c))}</Badge> : "—" },
    ]} />
    <div className="a5-pager"><span>{rows.length} candidate{rows.length === 1 ? "" : "s"}</span>{pages > 1 && <><button className="a5-btn" disabled={!at} onClick={() => setPage(at - 1)}>Previous</button><span>{at + 1} of {pages}</span><button className="a5-btn" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</button></>}</div>
  </>;
}

export function Profile({ id }: { id: string }) {
  const { db, live, act, change, open, show, confirm, go } = useStore();
  const [tab, setTab] = useState("overview");
  const [edit, setEdit] = useState<"" | "details" | "note">("");
  const [uploading, setUploading] = useState(false);
  const person = db.candidates.find((c) => c.id === id);
  if (!person) return <Empty>That candidate is no longer here. <a href="#candidates">Back to candidates</a></Empty>;
  const apps = db.applications.filter((a) => a.candidateId === id);
  const interviews = db.interviews.filter((i) => apps.some((a) => a.id === i.applicationId));
  const activity = apps.flatMap((a) => a.history.map((h) => ({ ...h, job: lookup(db, a.id).job.title }))).sort((a, b) => b.at.localeCompare(a.at));

  return <>
    <div className="a5-head">
      <div className="a5-person"><Avatar large name={person.name} /><div><h1>{person.name}</h1><p>{[person.email, person.phone, person.location].filter(Boolean).join(" · ")}</p></div></div>
      <div className="a5-head-actions"><Menu label="Manage candidate" trigger={<>Actions</>} actions={[
        { label: "Edit details", run: () => setEdit("details") },
        { label: "Add a note", run: () => setEdit("note") },
        ...(apps[0] && !live ? [{ label: "Schedule interview", run: () => show({ kind: "interview", applicationId: apps[0].id }) }] : []),
        ...(live ? [] : [{ label: "Delete candidate", danger: true, run: () => confirm("Delete " + person.name + "?", "Delete", () => { go("candidates"); window.setTimeout(() => change((d) => {
          const gone = d.applications.filter((a) => a.candidateId === id).map((a) => a.id);
          d.candidates = d.candidates.filter((c) => c.id !== id);
          d.applications = d.applications.filter((a) => a.candidateId !== id);
          d.interviews = d.interviews.filter((i) => !gone.includes(i.applicationId));
          d.offers = d.offers.filter((o) => !gone.includes(o.applicationId));
        }, "Candidate deleted"), 50); }) }]),
      ]} /></div>
    </div>
    <Tabs label="Profile sections" value={tab} onChange={setTab} tabs={[["overview", "Overview"], ["applications", "Applications", apps.length], ["documents", "Resume & documents"], ["interviews", "Interviews", interviews.length], ["activity", "Activity"]]} />

    <section className="a5-box a5-profile">
      {tab === "overview" && <>
        <Facts rows={[["Experience", person.experience], ["Skills", <span className="a5-chips" key="s">{person.skills.map((s) => <i key={s}>{s}</i>)}</span>], ["LinkedIn", person.linkedin || "Not given"]]} />
        <h4>Notes</h4>
        {person.notes.map((n, i) => <p className="a5-note" key={i}>{n.text}<small>{n.by} · {date(n.at)}</small></p>)}
        {!person.notes.length && <p className="a5-muted">No notes yet. Use Actions to add one.</p>}
      </>}
      {tab === "applications" && <form className="a5-row" onSubmit={(e) => { e.preventDefault(); const job = String(new FormData(e.currentTarget).get("job")); if (job) act.apply(id, job); }}>
        <Select name="job" aria-label="Add to a job" defaultValue=""><option value="">Add to an open job…</option>{db.jobs.filter((j) => j.status === "open" && !apps.some((a) => a.jobId === j.id)).map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</Select><button className="a5-btn">Add</button>
      </form>}
      {tab === "applications" && (apps.length ? apps.map((a) => <button className="a5-line" key={a.id} onClick={() => open({ kind: "application", id: a.id })}><span>{lookup(db, a.id).job.title}<small>{appRef(a.id)} · applied {date(a.applied)}</small></span><Badge>{statusOf(a)}</Badge></button>) : <Empty>No applications yet.</Empty>)}
      {tab === "documents" && <>
        {(!live || person.resumeId) ? <button className="a5-line" onClick={() => act.openResume(person.resumeId ?? "")}><span><FileText size={15} aria-hidden /> {person.resume}<small>Private file. Each download is recorded.</small></span></button> : <Empty>No resume yet.</Empty>}
        <form className="a5-form" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const file = new FormData(form).get("resume") as File; if (!file?.size || uploading) return; setUploading(true); if (await act.addResume(id, file)) form.reset(); setUploading(false); }}>
          <label>Add a resume (PDF, DOC or DOCX, up to 4 MB)<FileInput name="resume" accept=".pdf,.doc,.docx" required /></label>
          <label className="a5-check"><input type="checkbox" required />The candidate has agreed to Merit Group storing it</label>
          <div><button className="a5-btn" disabled={uploading}>{uploading ? "Uploading…" : "Upload"}</button></div>
        </form>
      </>}
      {tab === "interviews" && (interviews.length ? interviews.map((i) => <button className="a5-line" key={i.id} onClick={() => open({ kind: "interview", id: i.id })}><span>{i.round}<small>{when(i.when)} · {i.interviewer}</small></span><Badge>{i.status}</Badge></button>) : <Empty>No interviews yet.</Empty>)}
      {tab === "activity" && <ol className="a5-timeline">{activity.map((h, i) => <li key={i}><span>{h.text} · {h.job}</span><small>{date(h.at)}</small></li>)}</ol>}
    </section>

    {edit && <Dialog title={edit === "note" ? "Add a note" : "Edit details"} onClose={() => setEdit("")}>
      <form className="a5-form" onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        if (edit === "note") { act.addNote(id, v.note.trim()); setEdit(""); }
        else act.editCandidate(id, v as unknown as CandidateFields).then((ok) => { if (ok) setEdit(""); });
      }}>
        {edit === "note" ? <label>Note<textarea name="note" rows={4} required autoFocus /></label> : <>
          <label>Name<input name="name" defaultValue={person.name} required /></label><label>Email<input name="email" type="email" defaultValue={person.email} required /></label>
          <div className="a5-two"><label>Phone<input name="phone" defaultValue={person.phone} /></label><label>Location<input name="location" defaultValue={person.location} /></label></div>
          <label>Experience<input name="experience" defaultValue={person.experience} /></label>
        </>}
        <div className="a5-row a5-row--end"><button type="button" className="a5-btn" onClick={() => setEdit("")}>Cancel</button><button className="a5-btn a5-btn--main">Save</button></div>
      </form>
    </Dialog>}
  </>;
}
