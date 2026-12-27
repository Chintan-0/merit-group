"use client";

import { useEffect, useState } from "react";
import { INDUSTRIES, type Job } from "../data";
import { DataTable, Head, Modal, Pill, values } from "../parts";
import { Briefcase, Pencil, Plus, Power, Search, Send } from "lucide-react";
import { newId, useAdmin } from "../Shell";

const BLANK: Job = { id: "", title: "", industry: INDUSTRIES[0], location: "", type: "Permanent", openings: 1, status: "draft", description: "" };

export function Jobs() {
  const { db, change, toast, confirm } = useAdmin();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Job | null>(null);
  // the dashboard's "Add job" opens the form straight away
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (new URLSearchParams(window.location.search).has("new")) setEditing(BLANK); }, []);
  const jobs = db.jobs.filter((j) => (status === "all" || j.status === status) && (j.title + " " + j.location + " " + j.industry).toLowerCase().includes(search.toLowerCase()));

  function save(e: React.FormEvent<HTMLFormElement>) {
    const v = values(e);
    const job = { ...editing!, ...v, openings: Number(v.openings) } as Job;
    change((d) => {
      const at = d.jobs.findIndex((j) => j.id === job.id);
      if (at < 0) d.jobs.unshift({ ...job, id: newId("j") }); else d.jobs[at] = job;
    });
    setEditing(null);
    toast("Job saved");
  }
  const setJobStatus = (id: string, next: Job["status"]) => { change((d) => { d.jobs.find((j) => j.id === id)!.status = next; }); toast(next === "open" ? "Job published" : "Job closed"); };

  return <>
    <Head icon={<Briefcase size={18} aria-hidden />} title="Jobs" note="Add, edit, publish and close openings."><button className="a2-btn a2-btn--main" onClick={() => setEditing(BLANK)}><Plus size={15} aria-hidden />New job</button></Head>
    <div className="a2-filters">
      <span className="a2-search"><Search size={15} aria-hidden /><input type="search" placeholder="Search title, place or industry" aria-label="Search jobs" value={search} onChange={(e) => setSearch(e.target.value)} /></span>
      <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option><option value="draft">Draft</option><option value="open">Open</option><option value="closed">Closed</option></select>
    </div>
    <DataTable rows={jobs} empty={<>No jobs match. <button className="a2-link" onClick={() => setEditing(BLANK)}>Add a job</button></>} columns={[
      { label: "Job", sort: (j) => j.title, cell: (j) => <><b>{j.title}</b><small>{j.type}</small></> },
      { label: "Industry", sort: (j) => j.industry, cell: (j) => j.industry },
      { label: "Location", sort: (j) => j.location, cell: (j) => j.location },
      { label: "Openings", sort: (j) => j.openings, cell: (j) => j.openings },
      { label: "Applications", sort: (j) => db.applications.filter((a) => a.jobId === j.id).length, cell: (j) => db.applications.filter((a) => a.jobId === j.id).length },
      { label: "Status", sort: (j) => j.status, cell: (j) => <Pill>{j.status}</Pill> },
      { label: "Actions", actions: true, cell: (j) => <><button className="a2-link" onClick={() => setEditing(j)}><Pencil size={13} aria-hidden />Edit</button>
        <button className="a2-link" onClick={() => j.status === "open"
          ? confirm({ title: "Close this job?", text: j.title + " will no longer be shown to applicants.", action: "Close job", run: () => setJobStatus(j.id, "closed") })
          : setJobStatus(j.id, "open")}>{j.status === "open" ? <><Power size={13} aria-hidden />Close</> : <><Send size={13} aria-hidden />Publish</>}</button></> },
    ]} />
    {editing && <Modal title={editing.id ? "Edit job" : "New job"} close={() => setEditing(null)}>
      <form className="a2-form" onSubmit={save}>
        <label>Title<input name="title" defaultValue={editing.title} required /></label>
        <label>Industry<select name="industry" defaultValue={editing.industry}>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></label>
        <label>Location<input name="location" defaultValue={editing.location} required /></label>
        <label>Type<select name="type" defaultValue={editing.type}><option>Permanent</option><option>Contract</option><option>Contract to hire</option></select></label>
        <label>Openings<input name="openings" type="number" min="1" defaultValue={editing.openings} required /></label>
        <label>Description<textarea name="description" rows={4} defaultValue={editing.description} /></label>
        <button className="a2-btn a2-btn--main">Save job</button>
      </form>
    </Modal>}
  </>;
}
