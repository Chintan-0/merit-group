"use client";

// Admin 4, "Focus desk": keyboard friendly, a list on one side and the detail on the other. Sample data only.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Briefcase, CalendarDays, Check, ChevronRight, FileCheck, FileText, Inbox, LayoutDashboard, type LucideIcon, Mail, Plus, Search, ShieldCheck, Sun, Users, Video, X } from "lucide-react";
import { asset } from "@/lib/site";
import { type Db, INDUSTRIES, SAMPLE, type Stage, STAGES, tone } from "./data";
import { Dashboard } from "./Dashboard";

const SECTIONS: [id: string, label: string, icon: LucideIcon][] = [["home", "Home", LayoutDashboard], ["today", "Today", Sun], ["applications", "Applications", FileText], ["jobs", "Jobs", Briefcase], ["people", "People", Users], ["inquiries", "Inquiries", Inbox], ["interviews", "Interviews", CalendarDays], ["offers", "Offers", FileCheck], ["emails", "Emails", Mail], ["team", "Team", ShieldCheck]];

type Item = { id: string; title: string; sub: string; badge?: string; detail: () => React.ReactNode };

export function Admin4() {
  const [db, setDb] = useState<Db>(SAMPLE);
  const [section, setSection] = useState("home");
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const read = () => { const v = window.location.hash.slice(1); if (SECTIONS.some((s) => s[0] === v)) { setSection(v); setSelected(""); setSearch(""); } };
    read();
    window.addEventListener("hashchange", read);
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") setSelected("");
    };
    window.addEventListener("keydown", keys);
    return () => { window.removeEventListener("hashchange", read); window.removeEventListener("keydown", keys); };
  }, []);

  const change = (fn: (d: Db) => void) => setDb((old) => { const d = structuredClone(old); fn(d); return d; });
  const app = (id: string) => db.applications.find((a) => a.id === id)!;
  const person = (id: string) => db.candidates.find((c) => c.id === app(id).candidateId)!;
  const job = (id: string) => db.jobs.find((j) => j.id === app(id).jobId)!;
  const go = (to: string, id: string) => { window.location.hash = to; window.setTimeout(() => setSelected(id), 0); };

  const facts = (rows: [string, React.ReactNode][]) => <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

  const items: Record<string, () => Item[]> = {
    today: () => [
      ...db.applications.filter((a) => a.outcome === "active" && a.stage === "Applied").map((a): Item => ({ id: a.id, title: "Review " + person(a.id).name, sub: job(a.id).title, badge: "New", detail: () => <>{facts([["Applied", a.applied], ["Experience", person(a.id).experience], ["Skills", person(a.id).skills.join(", ")]])}<button className="a4-btn a4-btn--main" onClick={() => go("applications", a.id)}>Open application<ChevronRight size={15} aria-hidden /></button></> })),
      ...db.interviews.filter((i) => i.status === "scheduled").map((i): Item => ({ id: i.id, title: "Interview with " + person(i.applicationId).name, sub: i.when.replace("T", " at "), badge: "Booked", detail: () => <>{facts([["Round", i.round], ["Interviewer", i.interviewer], ["Role", job(i.applicationId).title]])}<a className="a4-btn a4-btn--main" href={i.link} target="_blank" rel="noreferrer"><Video size={15} aria-hidden />Join meeting</a></> })),
      ...db.inquiries.filter((q) => !q.handled).map((q): Item => ({ id: q.id, title: "Reply to " + q.company, sub: q.service, badge: "Waiting", detail: () => <><p>{q.message}</p>{facts([["From", q.name], ["Email", q.email], ["Received", q.received]])}<button className="a4-btn a4-btn--main" onClick={() => change((d) => { d.inquiries.find((x) => x.id === q.id)!.handled = true; })}><Check size={15} aria-hidden />Mark handled</button></> })),
    ],
    applications: () => db.applications.map((a) => ({ id: a.id, title: person(a.id).name, sub: job(a.id).title, badge: a.outcome === "active" ? a.stage : a.outcome, detail: () => <>
      {a.outcome === "active" && <ol className="a4-path">{STAGES.map((s, n) => <li key={s} className={n <= STAGES.indexOf(a.stage) ? "is-done" : ""}><button aria-current={s === a.stage ? "step" : undefined} onClick={() => change((d) => { const x = d.applications.find((y) => y.id === a.id)!; if (x.stage !== s) { x.history.push({ at: new Date().toISOString().slice(0, 10), text: "Moved to " + s }); x.stage = s as Stage; } })}>{s}</button></li>)}</ol>}
      {facts([["Email", person(a.id).email], ["Phone", person(a.id).phone], ["Location", person(a.id).location], ["Experience", person(a.id).experience], ["Skills", person(a.id).skills.join(", ")], ["Resume", person(a.id).resume]])}
      <h3>History</h3><ul>{a.history.map((h, i) => <li key={i}><span>{h.text}</span><small>{h.at}</small></li>)}</ul>
      <button className="a4-btn" onClick={() => { if (a.outcome !== "active" || window.confirm("Reject " + person(a.id).name + "?")) change((d) => { const x = d.applications.find((y) => y.id === a.id)!; x.outcome = x.outcome === "active" ? "rejected" : "active"; }); }}>{a.outcome === "active" ? "Reject" : "Reopen"}</button>
    </> })),
    jobs: () => db.jobs.map((j) => ({ id: j.id, title: j.title, sub: j.location, badge: j.status, detail: () => <><p>{j.description}</p>{facts([["Industry", j.industry], ["Type", j.type], ["Openings", j.openings], ["Applicants", db.applications.filter((a) => a.jobId === j.id).length]])}<button className="a4-btn a4-btn--main" onClick={() => change((d) => { const x = d.jobs.find((y) => y.id === j.id)!; x.status = x.status === "open" ? "closed" : "open"; })}>{j.status === "open" ? "Close job" : "Publish job"}</button></> })),
    people: () => db.candidates.map((c) => ({ id: c.id, title: c.name, sub: c.location + " · " + c.experience, detail: () => <>{facts([["Email", c.email], ["Phone", c.phone], ["Skills", c.skills.join(", ")], ["Resume", c.resume]])}<h3>Applications</h3><ul>{db.applications.filter((a) => a.candidateId === c.id).map((a) => <li key={a.id}><button className="a4-link" onClick={() => go("applications", a.id)}>{job(a.id).title}</button><small>{a.outcome === "active" ? a.stage : a.outcome}</small></li>)}</ul></> })),
    inquiries: () => db.inquiries.map((q) => ({ id: q.id, title: q.company, sub: q.service, badge: q.handled ? "Handled" : "New", detail: () => <><p>{q.message}</p>{facts([["From", q.name], ["Email", q.email], ["Received", q.received], ["Owner", q.owner || "No one"]])}<button className="a4-btn a4-btn--main" onClick={() => change((d) => { const x = d.inquiries.find((y) => y.id === q.id)!; x.handled = !x.handled; })}><Check size={15} aria-hidden />{q.handled ? "Mark as new" : "Mark handled"}</button></> })),
    interviews: () => db.interviews.map((i) => ({ id: i.id, title: person(i.applicationId).name, sub: i.when.replace("T", " at "), badge: i.status, detail: () => <>{facts([["Round", i.round], ["Interviewer", i.interviewer], ["Role", job(i.applicationId).title], ["Feedback", i.feedback || "Not given yet"]])}<a className="a4-btn a4-btn--main" href={i.link} target="_blank" rel="noreferrer"><Video size={15} aria-hidden />Join meeting</a></> })),
    offers: () => db.offers.map((o) => ({ id: o.id, title: person(o.applicationId).name, sub: job(o.applicationId).title, badge: o.status, detail: () => <>{facts([["Salary", o.salary], ["Joining", o.joining], ["Project", o.project || "Not allocated"]])}{o.status !== "accepted" && o.status !== "declined" && <button className="a4-btn a4-btn--main" onClick={() => change((d) => { const x = d.offers.find((y) => y.id === o.id)!; x.status = x.status === "draft" ? "sent" : "accepted"; })}>{o.status === "draft" ? "Mark as sent" : "Mark as accepted"}</button>}</> })),
    emails: () => db.templates.map((t) => ({ id: t.id, title: t.name, sub: t.subject, detail: () => <><h3>{t.subject}</h3><p className="a4-pre">{t.body}</p></> })),
    team: () => db.users.map((u) => ({ id: u.id, title: u.name, sub: u.email, badge: u.role, detail: () => facts([["Email", u.email], ["Role", u.role], ["Status", u.active ? "Active" : "Disabled"]]) })),
  };

  const all = section === "home" ? [] : items[section]();
  const list = all.filter((x) => (x.title + " " + x.sub + " " + (x.badge ?? "")).toLowerCase().includes(search.toLowerCase()));
  const adding = selected === "new";
  // on a wide screen the first row is shown until another is chosen
  const current = all.find((x) => x.id === selected) ?? list[0];
  const label = SECTIONS.find((s) => s[0] === section)![1];

  return <div className={"a4" + (selected ? " is-detail" : "")}>
    <nav className="a4-rail" aria-label="Admin">
      <a className="a4-logo" href="#home" aria-label="Merit, home" style={{ backgroundImage: `url(${asset("/assets/logo/logo-mark.png")})` }} />
      {SECTIONS.map(([id, name, Icon]) => <a key={id} href={"#" + id} aria-current={section === id ? "page" : undefined}><Icon size={19} aria-hidden /><span>{name}</span></a>)}
    </nav>

    {section === "home" ? <Dashboard db={db} open={go} /> : <>
    <section className="a4-list" aria-label={label}>
      <header>
        <h1>{label}<b>{list.length}</b></h1>
        {section === "jobs" && <button className="a4-btn" onClick={() => setSelected("new")}><Plus size={14} aria-hidden />New</button>}
      </header>
      <label className="a4-search"><Search size={15} aria-hidden /><input ref={searchRef} type="search" placeholder="Search" aria-label={"Search " + label} value={search} onChange={(e) => setSearch(e.target.value)} /><kbd>Ctrl K</kbd></label>
      <ul>{list.map((x) => <li key={x.id}><button aria-current={!adding && current?.id === x.id ? "true" : undefined} onClick={() => setSelected(x.id)}>
        <span className="a4-avatar" data-tone={tone(x.title.replace(/^(Review|Interview with|Reply to) /, ""))}>{x.title.replace(/^(Review|Interview with|Reply to) /, "").split(" ").slice(0, 2).map((w) => w[0]).join("")}</span>
        <span><b>{x.title}</b><small>{x.sub}</small></span>
        {x.badge && <em data-tone={x.badge}>{x.badge}</em>}
      </button></li>)}</ul>
      {!list.length && <p className="a4-none">{section === "today" && !search ? "All done for today." : "Nothing found."}</p>}
    </section>

    <main className="a4-detail">
      <p className="a4-badge">Preview · sample data</p>
      <button className="a4-btn a4-back" onClick={() => setSelected("")}><ArrowLeft size={15} aria-hidden />Back</button>
      {adding ? <article>
        <header><h2>New job</h2><button className="a4-btn" onClick={() => setSelected("")} aria-label="Close"><X size={15} /></button></header>
        <form onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          const id = "j" + Date.now();
          change((d) => { d.jobs.unshift({ id, title: v.title, industry: v.industry, location: v.location, type: "Permanent", openings: Number(v.openings), status: "draft", description: v.description }); });
          setSelected(id);
        }}>
          <label>Title<input name="title" required autoFocus /></label>
          <label>Industry<select name="industry">{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></label>
          <label>Location<input name="location" required /></label>
          <label>Openings<input name="openings" type="number" min="1" defaultValue={1} required /></label>
          <label>Description<textarea name="description" rows={3} /></label>
          <button className="a4-btn a4-btn--main">Save draft</button>
        </form>
      </article> : current ? <article>
        <header><div><h2>{current.title}</h2><p>{current.sub}</p></div>{current.badge && <em data-tone={current.badge}>{current.badge}</em>}</header>
        {current.detail()}
      </article> : <p className="a4-none">Nothing to show.</p>}
    </main>
    </>}
  </div>;
}
