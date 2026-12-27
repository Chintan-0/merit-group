"use client";

import { useEffect, useState } from "react";
import { type Outcome, type Stage, STAGES } from "../data";
import { DataTable, Head, Modal, Person, Pill } from "../parts";
import { Ban, FileText, Search, RotateCcw, UserMinus } from "lucide-react";
import { today, useAdmin } from "../Shell";

export function Applications() {
  const { db, change, toast, me, confirm } = useAdmin();
  const [job, setJob] = useState("all");
  const [outcome, setOutcome] = useState<Outcome>("active");
  const [stage, setStage] = useState<Stage | "all">("all");
  const [openId, setOpenId] = useState("");
  // links from the dashboard choose the stage, outcome or application to show
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    if (q.get("stage")) setStage(q.get("stage") as Stage);
    if (q.get("outcome")) setOutcome(q.get("outcome") as Outcome);
    if (q.get("open")) setOpenId(q.get("open")!);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const who = (id: string) => db.candidates.find((c) => c.id === id)!;
  const title = (id: string) => db.jobs.find((j) => j.id === id)!.title;
  const opened = db.applications.find((a) => a.id === openId);
  const inJob = db.applications.filter((a) => (job === "all" || a.jobId === job) && a.outcome === outcome);
  const [search, setSearch] = useState("");
  const rows = inJob.filter((a) => (stage === "all" || a.stage === stage) && who(a.candidateId).name.toLowerCase().includes(search.toLowerCase()));

  const record = (id: string, patch: { stage?: Stage; outcome?: Outcome }, text: string) => {
    change((d) => { const a = d.applications.find((x) => x.id === id)!; Object.assign(a, patch); a.history.push({ at: today(), text: text + " by " + me }); });
    toast(text);
  };

  return <>
    <Head icon={<FileText size={18} aria-hidden />} title="Applications" note="Move each application through the hiring stages." />
    <div className="a2-filters">
      <span className="a2-search"><Search size={15} aria-hidden /><input type="search" placeholder="Search candidate" aria-label="Search candidate" value={search} onChange={(e) => setSearch(e.target.value)} /></span>
      <select aria-label="Job" value={job} onChange={(e) => setJob(e.target.value)}><option value="all">All jobs</option>{db.jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select>
      <select aria-label="Outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome)}><option value="active">Active</option><option value="rejected">Rejected</option><option value="withdrawn">Withdrawn</option></select>
    </div>
    <div className="a2-tabs" role="group" aria-label="Stage">
      {(["all", ...STAGES] as const).map((s) => <button key={s} data-stage={s} aria-pressed={stage === s} onClick={() => setStage(s)}>{s === "all" ? "All" : s} <b>{s === "all" ? inJob.length : inJob.filter((a) => a.stage === s).length}</b></button>)}
    </div>
    <DataTable rows={rows} empty="No applications here." columns={[
      { label: "Candidate", sort: (a) => who(a.candidateId).name, cell: (a) => <Person name={who(a.candidateId).name} sub={who(a.candidateId).experience + " · " + who(a.candidateId).location}><button className="a2-link" onClick={() => setOpenId(a.id)}>{who(a.candidateId).name}</button></Person> },
      { label: "Job", sort: (a) => title(a.jobId), cell: (a) => title(a.jobId) },
      { label: "Applied", sort: (a) => a.applied, cell: (a) => a.applied },
      { label: "Stage", sort: (a) => STAGES.indexOf(a.stage), cell: (a) => a.outcome === "active"
        ? <select aria-label={"Stage for " + who(a.candidateId).name} value={a.stage} data-stage={a.stage} onChange={(e) => record(a.id, { stage: e.target.value as Stage }, "Moved from " + a.stage + " to " + e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        : <Pill>{a.outcome}</Pill> },
      { label: "Actions", actions: true, cell: (a) => a.outcome === "active"
        ? <><button className="a2-link a2-link--bad" onClick={() => confirm({ title: "Reject this application?", text: who(a.candidateId).name + " will move to Rejected. You can reopen it later.", action: "Reject", run: () => record(a.id, { outcome: "rejected" }, "Rejected") })}><Ban size={13} aria-hidden />Reject</button>
          <button className="a2-link" onClick={() => confirm({ title: "Mark as withdrawn?", text: "Use this when " + who(a.candidateId).name + " has pulled out.", action: "Mark withdrawn", run: () => record(a.id, { outcome: "withdrawn" }, "Marked withdrawn") })}><UserMinus size={13} aria-hidden />Withdrawn</button></>
        : <button className="a2-link" onClick={() => record(a.id, { outcome: "active" }, "Reopened")}><RotateCcw size={13} aria-hidden />Reopen</button> },
    ]} />
    {opened && <Modal title={who(opened.candidateId).name} close={() => setOpenId("")}>
      <dl className="a2-facts">
        <dt>Job</dt><dd>{title(opened.jobId)}</dd><dt>Stage</dt><dd><Pill>{opened.outcome === "active" ? opened.stage : opened.outcome}</Pill></dd>
        <dt>Applied</dt><dd>{opened.applied}</dd><dt>Email</dt><dd>{who(opened.candidateId).email}</dd><dt>Phone</dt><dd>{who(opened.candidateId).phone}</dd>
        <dt>Resume</dt><dd>{who(opened.candidateId).resume}</dd>
      </dl>
      <h3>History</h3>
      <ul className="a2-list">{opened.history.map((h, i) => <li key={i}><span>{h.text}</span><small>{h.at}</small></li>)}</ul>
    </Modal>}
  </>;
}
