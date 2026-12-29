"use client";

// The job list, and one form for both a new job and an edit.
import { useState } from "react";
import { Eye, Plus } from "lucide-react";
import { INDUSTRIES, type Job } from "../data";
import { Badge, date, Dialog, Empty, Head, Menu, SearchBox, Table, Tabs, useStore } from "../ui";
import { Select } from "../controls";

const STATUS: Record<Job["status"], string> = { draft: "Draft", open: "Published", paused: "Paused", closed: "Closed", archived: "Archived" };
export const jobStatus = (j: Job) => STATUS[j.status];

export function Jobs() {
  const { db, act, go, confirm } = useStore();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const rows = db.jobs.filter((j) => (status === "all" || j.status === status) && (j.title + " " + j.location).toLowerCase().includes(search.toLowerCase()));
  const actions = (j: Job) => {
    const to = (label: string, status: Job["status"]) => ({ label, run: () => act.jobStatus(j.id, status) });
    const close = { label: "Close job", danger: true, run: () => confirm("Close " + j.title + "?", "Close job", () => act.jobStatus(j.id, "closed")) };
    return [{ label: "Edit", run: () => go("jobs/" + j.id) }, ...({
      draft: [to("Publish", "open"), to("Archive", "archived")], open: [to("Pause", "paused"), close], paused: [to("Reopen", "open"), close],
      closed: [to("Reopen", "open"), to("Archive", "archived")], archived: [],
    }[j.status])];
  };
  const count = (s: Job["status"]) => db.jobs.filter((j) => j.status === s).length;

  return <>
    <Head title="Jobs" note="Vacancies you are hiring for.">
      <button className="a5-btn a5-btn--main" onClick={() => go("jobs/new")}><Plus size={15} aria-hidden />Add a job</button>
    </Head>
    <div className="a5-controls">
      <Tabs label="Status" value={status} onChange={setStatus} tabs={[["all", "All", db.jobs.length], ["open", "Published", count("open")], ["draft", "Draft", count("draft")], ["paused", "Paused", count("paused")], ["closed", "Closed", count("closed")], ["archived", "Archived", count("archived")]]} />
      <SearchBox value={search} onChange={setSearch} label="Search title or location" />
    </div>
    <Table rows={rows} onRow={(j) => go("jobs/" + j.id)} empty="No jobs here yet. Add one to get started." columns={[
      { label: "Job title", cell: (j) => <span><a className="a5-name" href={"#jobs/" + j.id} onClick={(e) => e.stopPropagation()}>{j.title}</a><small>{j.industry}</small></span> },
      { label: "Location", cell: (j) => j.location },
      { label: "Type", cell: (j) => j.type },
      { label: "Openings", cell: (j) => j.openings, narrow: true },
      { label: "Applications", cell: (j) => db.applications.filter((a) => a.jobId === j.id).length, narrow: true },
      { label: "Status", cell: (j) => <Badge>{jobStatus(j)}</Badge>, narrow: true },
      { label: "Created", cell: (j) => date(j.created), narrow: true },
      { label: "Actions", narrow: true, cell: (j) => <Menu label={"Actions for " + j.title} actions={actions(j)} /> },
    ]} />
  </>;
}

export function JobForm({ id }: { id: string }) {
  const { db, act, go } = useStore();
  const old = db.jobs.find((j) => j.id === id);
  const [more, setMore] = useState(!!(old?.department || old?.responsibilities || old?.qualifications));
  const [preview, setPreview] = useState<Record<string, string> | null>(null);
  if (id !== "new" && !old) return <Empty>That job is no longer here. <a href="#jobs">Back to jobs</a></Empty>;
  const read = (f: HTMLFormElement) => Object.fromEntries(new FormData(f)) as Record<string, string>;

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const publish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish";
    act.saveJob(id, read(e.currentTarget), publish).then((ok) => { if (ok) go("jobs"); });
  };
  const field = (label: string, name: keyof Job, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label>{label}{props.required ? " *" : ""}<input name={name} defaultValue={String(old?.[name] ?? "")} {...props} /></label>;
  const area = (label: string, name: keyof Job, required = false) => <label>{label}{required ? " *" : ""}<textarea name={name} rows={3} required={required} defaultValue={String(old?.[name] ?? "")} /></label>;
  const pick = (label: string, name: keyof Job, options: string[]) => <label>{label}<Select name={name} defaultValue={String(old?.[name] ?? options[0])}>{options.map((o) => <option key={o}>{o}</option>)}</Select></label>;

  return <>
    <Head title={old ? "Edit job" : "Create a job"} note="Fields marked * are needed to save." />
    <form className="a5-jobform" onSubmit={save}>
      <section className="a5-box"><h2>Basic information</h2><div className="a5-form">
        {field("Job title", "title", { required: true })}
        {pick("Industry", "industry", INDUSTRIES)}
        {field("Location", "location", { required: true })}
        {more && field("Department", "department")}
      </div></section>
      <section className="a5-box"><h2>Employment details</h2><div className="a5-form">
        <div className="a5-two">{pick("Employment type", "type", ["Permanent", "Contract", "Contract-to-hire"])}{pick("Work mode", "mode", ["On-site", "Hybrid", "Remote"])}</div>
        {pick("Level", "level", ["Entry", "Mid", "Senior"])}
        <div className="a5-two">{field("Experience", "experience", { placeholder: "e.g. 3+ years", required: true })}{field("Openings", "openings", { type: "number", min: 1, required: true, defaultValue: old?.openings ?? 1 })}</div>
      </div></section>
      <section className="a5-box"><h2>Job description</h2><div className="a5-form">
        {area("Description", "description", true)}
        {field("Required skills", "skills", { placeholder: "Separate with commas" })}
        {more && <>{area("Responsibilities", "responsibilities")}{area("Qualifications", "qualifications")}</>}
        <button type="button" className="a5-link" onClick={() => setMore(!more)} aria-expanded={more}>{more ? "Hide extra fields" : "Add department, responsibilities and qualifications"}</button>
      </div></section>
      <div className="a5-publish">
        <button type="button" className="a5-btn" onClick={(e) => setPreview(read(e.currentTarget.form!))}><Eye size={15} aria-hidden />Preview</button>
        <span />
        <button type="button" className="a5-btn" onClick={() => go("jobs")}>Cancel</button>
        <button className="a5-btn" value="draft">{old && old.status !== "draft" ? "Save" : "Save draft"}</button>
        {old?.status !== "open" && old?.status !== "archived" && <button className="a5-btn a5-btn--main" value="publish">Publish</button>}
      </div>
    </form>
    {preview && <Dialog title="Preview" onClose={() => setPreview(null)}>
      <h3>{preview.title || "Untitled job"}</h3>
      <p className="a5-muted">{[preview.location, preview.type, preview.mode, preview.experience].filter(Boolean).join(" · ")}</p>
      <p className="a5-pre">{preview.description || "No description yet."}</p>
      {preview.skills && <p><b>Skills:</b> {preview.skills}</p>}
      {preview.responsibilities && <><h4>Responsibilities</h4><p className="a5-pre">{preview.responsibilities}</p></>}
      {preview.qualifications && <><h4>Qualifications</h4><p className="a5-pre">{preview.qualifications}</p></>}
    </Dialog>}
  </>;
}
