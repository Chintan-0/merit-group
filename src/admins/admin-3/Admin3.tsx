"use client";

// Admin 3, "Hiring board": top navigation and a drag and drop board. Sample data only.
import { useEffect, useState } from "react";
import { Briefcase, CalendarDays, Check, FileCheck, GripVertical, Inbox, KanbanSquare, LayoutDashboard, Mail, MapPin, Phone, Plus, Search, ShieldCheck, Users, Video, X } from "lucide-react";
import { asset } from "@/lib/site";
import { type Application, type Db, INDUSTRIES, SAMPLE, type Stage, STAGES, tone } from "./data";
import { Overview } from "./Overview";

const VIEWS = [["overview", "Overview", LayoutDashboard], ["board", "Board", KanbanSquare], ["jobs", "Jobs", Briefcase], ["people", "People", Users], ["inbox", "Inbox", Inbox], ["calendar", "Calendar", CalendarDays], ["offers", "Offers", FileCheck], ["emails", "Emails", Mail], ["team", "Team", ShieldCheck]] as const;
type View = (typeof VIEWS)[number][0];

const initials = (name: string) => name.split(" ").map((p) => p[0]).join("");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

export function Admin3() {
  const [db, setDb] = useState<Db>(SAMPLE);
  const [view, setView] = useState<View>("overview");
  const [job, setJob] = useState("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState("");
  const [drag, setDrag] = useState("");
  const [over, setOver] = useState("");
  const [adding, setAdding] = useState(false);

  // the address keeps the view, so a refresh stays put
  useEffect(() => {
    const read = () => { const v = window.location.hash.slice(1); if (VIEWS.some((x) => x[0] === v)) setView(v as View); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenId(""); setAdding(false); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const change = (fn: (d: Db) => void) => setDb((old) => { const d = structuredClone(old); fn(d); return d; });
  const person = (a: Application) => db.candidates.find((c) => c.id === a.candidateId)!;
  const role = (a: Application) => db.jobs.find((j) => j.id === a.jobId)!.title;
  const byId = (id: string) => db.applications.find((a) => a.id === id)!;
  const move = (id: string, stage: Stage) => change((d) => {
    const a = d.applications.find((x) => x.id === id)!;
    if (a.stage === stage) return;
    a.history.push({ at: new Date().toISOString().slice(0, 10), text: "Moved from " + a.stage + " to " + stage });
    a.stage = stage;
  });
  const match = (text: string) => text.toLowerCase().includes(search.toLowerCase());
  const cards = db.applications.filter((a) => a.outcome === "active" && (job === "all" || a.jobId === job) && match(person(a).name + " " + role(a) + " " + person(a).skills.join(" ")));
  const opened = db.applications.find((a) => a.id === openId);

  return <div className="a3">
    <header className="a3-top">
      <img src={asset("/assets/logo/logo-header.png")} width={483} height={96} alt="Merit" />
      <nav aria-label="Admin">{VIEWS.map(([id, label, Icon]) => <a key={id} href={"#" + id} aria-current={view === id ? "page" : undefined}><Icon size={16} aria-hidden />{label}</a>)}</nav>
      <span className="a3-badge">Preview · sample data</span>
      <span className="a3-avatar" title="Alex Morgan, Super admin">AM</span>
    </header>

    <main>
      {view === "overview" && <Overview db={db} />}
      {view !== "overview" && <div className="a3-bar">
        <h1>{VIEWS.find((v) => v[0] === view)![1]}</h1>
        {view === "board" && <>
          <div className="a3-chips" role="group" aria-label="Job">
            <button aria-pressed={job === "all"} onClick={() => setJob("all")}>All jobs</button>
            {db.jobs.filter((j) => db.applications.some((a) => a.jobId === j.id)).map((j) => <button key={j.id} aria-pressed={job === j.id} onClick={() => setJob(j.id)}>{j.title}</button>)}
          </div>
        </>}
        {(view === "board" || view === "people" || view === "jobs") && <span className="a3-search"><Search size={15} aria-hidden /><input type="search" placeholder="Search" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></span>}
        {view === "jobs" && <button className="a3-btn a3-btn--main" onClick={() => setAdding(true)}><Plus size={15} aria-hidden />New job</button>}
      </div>}

      {view === "board" && <>
        <dl className="a3-strip">
          {[["Open jobs", db.jobs.filter((j) => j.status === "open").length], ["In pipeline", db.applications.filter((a) => a.outcome === "active").length], ["Interviews booked", db.interviews.filter((i) => i.status === "scheduled").length], ["New messages", db.inquiries.filter((q) => !q.handled).length]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <div className="a3-board">
          {STAGES.map((stage) => {
            const list = cards.filter((a) => a.stage === stage);
            return <section key={stage} className={"a3-col" + (over === stage ? " is-over" : "")}
              onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={() => setOver("")}
              onDrop={() => { if (drag) move(drag, stage); setDrag(""); setOver(""); }}>
              <h2>{stage}<b>{list.length}</b></h2>
              {list.map((a) => <article key={a.id} draggable onDragStart={() => setDrag(a.id)} onDragEnd={() => { setDrag(""); setOver(""); }}>
                <button onClick={() => setOpenId(a.id)}><span className="a3-avatar" data-tone={tone(person(a).name)}>{initials(person(a).name)}</span><span><b>{person(a).name}</b><small>{role(a)}</small></span></button>
                <p>{person(a).skills.slice(0, 2).map((s) => <i key={s}>{s}</i>)}<GripVertical size={14} aria-hidden /></p>
              </article>)}
              {!list.length && <p className="a3-none">Drop here</p>}
            </section>;
          })}
        </div>
      </>}

      {view === "jobs" && <div className="a3-grid">
        {db.jobs.filter((j) => match(j.title + " " + j.location + " " + j.industry)).map((j) => {
          const apps = db.applications.filter((a) => a.jobId === j.id);
          return <article key={j.id} className="a3-card">
            <p className="a3-row"><span className={"a3-tag a3-tag--" + j.status}>{j.status}</span><small>{j.industry}</small></p>
            <h2>{j.title}</h2>
            <p className="a3-mute"><MapPin size={13} aria-hidden /> {j.location} · {j.type}</p>
            <p className="a3-row a3-mute"><span>{apps.length} applicants</span><span>{j.openings} openings</span></p>
            <button className="a3-btn" onClick={() => change((d) => { const x = d.jobs.find((y) => y.id === j.id)!; x.status = x.status === "open" ? "closed" : "open"; })}>{j.status === "open" ? "Close job" : "Publish job"}</button>
          </article>;
        })}
      </div>}

      {view === "people" && <div className="a3-grid">
        {db.candidates.filter((c) => match(c.name + " " + c.location + " " + c.skills.join(" "))).map((c) => <article key={c.id} className="a3-card a3-center">
          <span className="a3-avatar a3-avatar--big" data-tone={tone(c.name)}>{initials(c.name)}</span>
          <h2>{c.name}</h2>
          <p className="a3-mute">{c.experience} · {c.location}</p>
          <p className="a3-skills">{c.skills.map((s) => <i key={s}>{s}</i>)}</p>
          <p className="a3-row a3-center"><a className="a3-btn" href={"mailto:" + c.email}><Mail size={14} aria-hidden />Email</a><a className="a3-btn" href={"tel:" + c.phone}><Phone size={14} aria-hidden />Call</a></p>
        </article>)}
      </div>}

      {view === "inbox" && <div className="a3-stack">
        {db.inquiries.map((q) => <article key={q.id} className="a3-card a3-msg">
          <span className="a3-avatar" data-tone={tone(q.company)}>{initials(q.company)}</span>
          <div><p className="a3-row"><b>{q.company}</b><small>{q.received}</small></p><p>{q.message}</p><p className="a3-mute">{q.name} · {q.email} · {q.service}</p></div>
          <button className={"a3-btn" + (q.handled ? "" : " a3-btn--main")} onClick={() => change((d) => { const x = d.inquiries.find((y) => y.id === q.id)!; x.handled = !x.handled; })}><Check size={14} aria-hidden />{q.handled ? "Handled" : "Mark handled"}</button>
        </article>)}
      </div>}

      {view === "calendar" && <div className="a3-stack">
        {[...db.interviews].sort((a, b) => a.when.localeCompare(b.when)).map((i) => <article key={i.id} className="a3-card a3-event">
          <div className="a3-date"><b>{day(i.when)}</b><span>{i.when.slice(11, 16)}</span></div>
          <div><h2>{person(byId(i.applicationId)).name}</h2><p className="a3-mute">{i.round} · {role(byId(i.applicationId))} · with {i.interviewer}</p>{i.feedback && <p>{i.feedback}</p>}</div>
          <span className={"a3-tag a3-tag--" + i.status}>{i.status}</span>
          <a className="a3-btn" href={i.link} target="_blank" rel="noreferrer"><Video size={14} aria-hidden />Join</a>
        </article>)}
      </div>}

      {view === "offers" && <div className="a3-stack">
        {db.offers.map((o) => {
          const at = { draft: 0, sent: 1, accepted: 2, declined: 1 }[o.status];
          return <article key={o.id} className="a3-card">
            <p className="a3-row"><b>{person(byId(o.applicationId)).name}</b><span className={"a3-tag a3-tag--" + o.status}>{o.status}</span></p>
            <p className="a3-mute">{role(byId(o.applicationId))} · {o.salary} · joining {o.joining}</p>
            <ol className="a3-steps">{["Drafted", "Sent", "Accepted"].map((s, n) => <li key={s} className={n <= at ? "is-done" : ""}>{s}</li>)}</ol>
          </article>;
        })}
      </div>}

      {view === "emails" && <div className="a3-grid">
        {db.templates.map((t) => <article key={t.id} className="a3-card"><h2>{t.name}</h2><p><b>{t.subject}</b></p><p className="a3-mute a3-pre">{t.body}</p></article>)}
      </div>}

      {view === "team" && <div className="a3-grid">
        {db.users.map((u) => <article key={u.id} className="a3-card a3-center"><span className="a3-avatar a3-avatar--big" data-tone={tone(u.name)}>{initials(u.name)}</span><h2>{u.name}</h2><p className="a3-mute">{u.email}</p><p><span className="a3-tag">{u.role}</span></p></article>)}
      </div>}
    </main>

    {opened && <><button className="a3-scrim" aria-label="Close" onClick={() => setOpenId("")} />
      <aside className="a3-drawer" aria-label={person(opened).name}>
        <p className="a3-row"><span className="a3-avatar a3-avatar--big" data-tone={tone(person(opened).name)}>{initials(person(opened).name)}</span><button className="a3-btn" onClick={() => setOpenId("")} aria-label="Close"><X size={15} /></button></p>
        <h2>{person(opened).name}</h2>
        <p className="a3-mute">{role(opened)} · {person(opened).experience} · {person(opened).location}</p>
        <p>{person(opened).email}<br />{person(opened).phone}</p>
        <p className="a3-skills">{person(opened).skills.map((s) => <i key={s}>{s}</i>)}</p>
        {opened.outcome === "active" && <label>Stage<select value={opened.stage} onChange={(e) => move(opened.id, e.target.value as Stage)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></label>}
        <h3>History</h3>
        <ul>{opened.history.map((h, i) => <li key={i}><span>{h.text}</span><small>{h.at}</small></li>)}</ul>
        {opened.outcome === "active" && <button className="a3-btn a3-btn--bad" onClick={() => { if (window.confirm("Reject " + person(opened).name + "?")) { change((d) => { d.applications.find((a) => a.id === opened.id)!.outcome = "rejected"; }); setOpenId(""); } }}>Reject application</button>}
      </aside></>}

    {adding && <><button className="a3-scrim" aria-label="Close" onClick={() => setAdding(false)} />
      <aside className="a3-drawer" aria-label="New job">
        <div className="a3-row"><h2>New job</h2><button className="a3-btn" onClick={() => setAdding(false)} aria-label="Close"><X size={15} /></button></div>
        <form onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          change((d) => { d.jobs.unshift({ id: "j" + Date.now(), title: v.title, industry: v.industry, location: v.location, type: "Permanent", openings: Number(v.openings), status: "draft", description: "" }); });
          setAdding(false);
        }}>
          <label>Title<input name="title" required autoFocus /></label>
          <label>Industry<select name="industry">{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></label>
          <label>Location<input name="location" required /></label>
          <label>Openings<input name="openings" type="number" min="1" defaultValue={1} required /></label>
          <button className="a3-btn a3-btn--main">Save draft</button>
        </form>
      </aside></>}
  </div>;
}
