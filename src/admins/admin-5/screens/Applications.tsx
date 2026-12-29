"use client";

// The main working list. Search, job and stage stay visible; the rest sits in the Filters popover.
import { useState } from "react";
import { Plus, SlidersHorizontal } from "lucide-react";
import { type Application, STAGES } from "../data";
import { useSession } from "../api/session";
import { useMoves } from "../moves";
import { appRef, Avatar, Badge, date, Head, lookup, Menu, SearchBox, statusOf, Table, useStore } from "../ui";
import { DateInput, Select } from "../controls";

const EMPTY = { from: "", recruiter: "all", status: "active", sort: "new" };
const SIZE = 8;

export function Applications() {
  const { db, live, act, open, show } = useStore();
  const { me } = useSession();
  const mine = db.users.find((u) => (live ? u.id === me.id : u.name === me.name));
  const moves = useMoves();
  const [search, setSearch] = useState("");
  const [job, setJob] = useState("all");
  const [stage, setStage] = useState("all");
  const [more, setMore] = useState(EMPTY);
  const [page, setPage] = useState(0);
  const name = (a: Application) => lookup(db, a.id).person.name;
  const set = (patch: Partial<typeof EMPTY>) => { setMore({ ...more, ...patch }); setPage(0); };

  const rows = db.applications
    .filter((a) => (name(a) + " " + lookup(db, a.id).person.email + " " + appRef(a.id)).toLowerCase().includes(search.toLowerCase()))
    .filter((a) => (job === "all" || a.jobId === job) && (stage === "all" || a.stage === stage))
    .filter((a) => (more.status === "all" || a.outcome === more.status) && (more.recruiter === "all" || a.recruiter === more.recruiter) && a.applied >= more.from)
    .sort((a, b) => more.sort === "name" ? name(a).localeCompare(name(b)) : more.sort === "old" ? a.applied.localeCompare(b.applied) : b.applied.localeCompare(a.applied));
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const at = Math.min(page, pages - 1);
  const active = (Object.keys(EMPTY) as (keyof typeof EMPTY)[]).filter((k) => more[k] !== EMPTY[k]).length;

  return <>
    <Head title="Applications" note="Review people and move them forward.">
      <button className="a5-btn a5-btn--main" onClick={() => show({ kind: "candidate" })}><Plus size={15} aria-hidden />Add candidate</button>
    </Head>
    <div className="a5-controls">
      <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(0); }} label="Search name, email or ID" />
      <Select value={job} onChange={(e) => { setJob(e.target.value); setPage(0); }} aria-label="Job"><option value="all">All jobs</option>{db.jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</Select>
      <Select value={stage} onChange={(e) => { setStage(e.target.value); setPage(0); }} aria-label="Stage"><option value="all">All stages</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</Select>
      <Menu label="More filters" trigger={<><SlidersHorizontal size={15} aria-hidden />Filters{active > 0 && <em>{active}</em>}</>}>
        <div className="a5-form">
          <label>Applied since<DateInput type="date" value={more.from} onChange={(e) => set({ from: e.target.value })} /></label>
          <label>Recruiter<Select value={more.recruiter} onChange={(e) => set({ recruiter: e.target.value })}><option value="all">Anyone</option><option value="">Unassigned</option>{db.users.map((u) => <option key={u.id}>{u.name}</option>)}</Select></label>
          <label>Status<Select value={more.status} onChange={(e) => set({ status: e.target.value })}><option value="active">Active</option><option value="rejected">Rejected</option><option value="withdrawn">Withdrawn</option><option value="all">All</option></Select></label>
          <label>Sort<Select value={more.sort} onChange={(e) => set({ sort: e.target.value })}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="name">Name</option></Select></label>
          <button type="button" className="a5-btn" onClick={() => set(EMPTY)}>Reset</button>
        </div>
      </Menu>
    </div>
    <Table rows={rows.slice(at * SIZE, (at + 1) * SIZE)} onRow={(a) => open({ kind: "application", id: a.id })} empty="No applications match these filters." columns={[
      { label: "Candidate", cell: (a) => <span className="a5-who"><Avatar name={name(a)} /><span><button className="a5-name" onClick={(e) => { e.stopPropagation(); open({ kind: "application", id: a.id }); }}>{name(a)}</button><small>{appRef(a.id)}</small></span></span> },
      { label: "Position", cell: (a) => lookup(db, a.id).job.title },
      { label: "Applied", cell: (a) => date(a.applied), narrow: true },
      { label: "Experience", cell: (a) => lookup(db, a.id).person.experience, narrow: true },
      { label: "Stage", cell: (a) => <Badge>{statusOf(a)}</Badge> },
      { label: "Recruiter", cell: (a) => a.recruiter || <span className="a5-muted">Unassigned</span> },
      { label: "Actions", narrow: true, cell: (a) => <Menu label={"Actions for " + name(a)} actions={[
        { label: "Open", run: () => open({ kind: "application", id: a.id }) },
        ...(a.outcome === "active" && a.stage !== "Joined" ? [{ label: "Move to " + STAGES[STAGES.indexOf(a.stage) + 1], run: () => moves.stage(a, STAGES[STAGES.indexOf(a.stage) + 1]) }] : []),
        ...(live ? [] : [{ label: "Schedule interview", run: () => show({ kind: "interview", applicationId: a.id }) }]),
        ...(mine && a.recruiter !== mine.name ? [{ label: "Assign to me", run: () => act.assign(a.id, mine.id) }] : []),
      ]} /> },
    ]} />
    <div className="a5-pager"><span>{rows.length} application{rows.length === 1 ? "" : "s"}</span>{pages > 1 && <><button className="a5-btn" disabled={!at} onClick={() => setPage(at - 1)}>Previous</button><span>{at + 1} of {pages}</span><button className="a5-btn" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</button></>}</div>
  </>;
}
