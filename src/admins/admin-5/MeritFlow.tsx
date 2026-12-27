"use client";

// Merit Flow (Admin 5): a quiet recruitment workspace. A design prototype on demo data; nothing is saved or sent.
import { useEffect, useRef, useState } from "react";
import { Bell, Briefcase, CalendarDays, FileCheck, FileText, Inbox, LayoutDashboard, LogOut, type LucideIcon, Menu as MenuIcon, Plus, Search, Settings as Cog, ShieldCheck, Users, Workflow } from "lucide-react";
import { asset } from "@/lib/site";
import { type Db, SAMPLE, TODAY } from "./data";
import { appRef, Avatar, Ctx, date, Dialog, lookup, Menu, type Modal, type Panel, type Store, when } from "./ui";
import { Modals, Panels } from "./panels";
import { Overview } from "./screens/Overview";
import { Applications } from "./screens/Applications";
import { Candidates, Profile } from "./screens/Candidates";
import { JobForm, Jobs } from "./screens/Jobs";
import { Pipeline } from "./screens/Pipeline";
import { Interviews } from "./screens/Interviews";
import { Inquiries } from "./screens/Inquiries";
import { Offers } from "./screens/Offers";
import { Settings, Team } from "./screens/Team";

type Nav = [id: string, label: string, icon: LucideIcon];
const NAV: [group: string, items: Nav[]][] = [
  ["Workspace", [["overview", "Overview", LayoutDashboard], ["applications", "Applications", FileText], ["candidates", "Candidates", Users], ["jobs", "Jobs", Briefcase]]],
  ["Recruitment", [["pipeline", "Pipeline", Workflow], ["interviews", "Interviews", CalendarDays], ["inquiries", "Inquiries", Inbox]]],
  ["Management", [["offers", "Offers & Onboarding", FileCheck], ["team", "Team", ShieldCheck]]],
];
const TITLES = Object.fromEntries([...NAV.flatMap((g) => g[1]).map(([id, label]) => [id, label]), ["settings", "Settings"]]);

function GlobalSearch({ db, go, open }: { db: Db; go: Store["go"]; open: Store["open"] }) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ref.current?.focus(); } };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  const has = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const hits = q.trim().length < 2 ? [] : [
    ...db.candidates.filter((c) => has(c.name + " " + c.email)).slice(0, 4).map((c) => ({ key: c.id, kind: "Candidate", text: c.name, run: () => open({ kind: "candidate", id: c.id }) })),
    ...db.applications.filter((a) => has(appRef(a.id) + " " + lookup(db, a.id).person.name)).slice(0, 4).map((a) => ({ key: a.id, kind: "Application", text: appRef(a.id) + " · " + lookup(db, a.id).person.name, run: () => open({ kind: "application", id: a.id }) })),
    ...db.jobs.filter((j) => has(j.title)).slice(0, 3).map((j) => ({ key: j.id, kind: "Job", text: j.title, run: () => go("jobs/" + j.id) })),
  ];
  return <div className="a5-global">
    <Search size={15} aria-hidden />
    <input ref={ref} type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); if (e.key === "Enter" && hits[0]) { hits[0].run(); setQ(""); } }} placeholder="Search people, jobs or IDs" aria-label="Search people, jobs or application IDs" />
    <kbd>Ctrl K</kbd>
    {q.trim().length >= 2 && <div className="a5-pop">
      {hits.map((h) => <button key={h.kind + h.key} onClick={() => { h.run(); setQ(""); }}>{h.text}<small>{h.kind}</small></button>)}
      {!hits.length && <p>Nothing matches “{q}”.</p>}
    </div>}
  </div>;
}

export function MeritFlow() {
  const [db, setDb] = useState<Db>(SAMPLE);
  const [path, setPath] = useState("overview");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [ask, setAsk] = useState<{ title: string; action: string; run: () => void } | null>(null);
  const [message, setMessage] = useState("");
  const [drawer, setDrawer] = useState(false);
  const toastRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const read = () => { setPath(window.location.hash.slice(1) || "overview"); setPanel(null); setDrawer(false); mainRef.current?.scrollTo(0, 0); };
    read();
    // dropdowns close when you click elsewhere or press Escape
    const shut = (e: Event) => {
      if (e instanceof KeyboardEvent) { if (e.key !== "Escape") return; setDrawer(false); }
      document.querySelectorAll<HTMLDetailsElement>(".a5-menu[open]").forEach((d) => { if (e instanceof KeyboardEvent || !d.contains(e.target as Node)) d.open = false; });
    };
    window.addEventListener("hashchange", read);
    window.addEventListener("click", shut, true);
    window.addEventListener("keydown", shut);
    return () => { window.removeEventListener("hashchange", read); window.removeEventListener("click", shut, true); window.removeEventListener("keydown", shut); };
  }, []);

  // a popover sits above open dialogs, so the message is always visible
  useEffect(() => {
    const el = toastRef.current;
    if (!message || !el) return;
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
    const t = window.setTimeout(() => setMessage(""), 2600);
    return () => window.clearTimeout(t);
  }, [message]);

  const store: Store = {
    db,
    change: (fn, note) => { setDb((old) => { const d = structuredClone(old); fn(d); return d; }); if (note) setMessage(note); },
    go: (to) => { setPanel(null); window.location.hash = to; },
    open: setPanel,
    show: setModal,
    confirm: (title, action, run) => setAsk({ title, action, run }),
    toast: setMessage,
  };

  const [view, id] = path.split("/");
  const screen = view === "candidates" && id ? <Profile key={id} id={id} />
    : view === "jobs" && id ? <JobForm key={id} id={id} />
    : { overview: <Overview />, applications: <Applications />, candidates: <Candidates />, jobs: <Jobs />, pipeline: <Pipeline />, interviews: <Interviews />, inquiries: <Inquiries />, offers: <Offers />, team: <Team />, settings: <Settings /> }[view] ?? <Overview />;
  const title = TITLES[view] ?? "Overview";
  const crumb = view === "candidates" && id ? db.candidates.find((c) => c.id === id)?.name : view === "jobs" && id ? (id === "new" ? "New job" : "Edit job") : "";

  const alerts = [
    ...db.applications.filter((a) => a.outcome === "active" && a.applied === TODAY).map((a) => ({ key: a.id, text: lookup(db, a.id).person.name + " applied today", run: () => setPanel({ kind: "application", id: a.id }) })),
    ...db.inquiries.filter((q) => q.status === "New").map((q) => ({ key: q.id, text: "New inquiry from " + q.company, run: () => setPanel({ kind: "inquiry", id: q.id }) })),
    ...db.interviews.filter((i) => i.status === "scheduled" && i.when.slice(0, 10) <= "2026-12-29").map((i) => ({ key: i.id, text: "Interview " + when(i.when) + " with " + lookup(db, i.applicationId).person.name, run: () => setPanel({ kind: "interview", id: i.id }) })),
  ];
  const signOut = () => setMessage("This prototype has no sign-in yet.");

  return <Ctx.Provider value={store}><div className={"a5" + (drawer ? " is-nav" : "")}>
    <aside className="a5-side">
      <a className="a5-logo" href="#overview" aria-label="Merit Flow, overview"><i style={{ backgroundImage: `url(${asset("/assets/logo/logo-header.png")})` }} /><small>Flow</small></a>
      <nav aria-label="Merit Flow">
        {NAV.map(([group, items]) => <div key={group}><p>{group}</p>{items.map(([key, label, Icon]) => <a key={key} href={"#" + key} aria-current={view === key ? "page" : undefined}><Icon size={17} aria-hidden />{label}</a>)}</div>)}
      </nav>
      <div className="a5-side-foot">
        <a href="#settings" aria-current={view === "settings" ? "page" : undefined}><Cog size={17} aria-hidden />Settings</a>
        <div className="a5-me"><Avatar name="Alex Morgan" /><span><b>Alex Morgan</b><small>Super admin</small></span><button className="a5-icon" onClick={signOut} aria-label="Sign out"><LogOut size={16} aria-hidden /></button></div>
      </div>
    </aside>
    <button className="a5-scrim" aria-label="Close menu" onClick={() => setDrawer(false)} />

    <div className="a5-work">
      <header className="a5-top">
        <button className="a5-icon a5-burger" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}><MenuIcon size={19} aria-hidden /></button>
        <div className="a5-crumb">{crumb ? <><a href={"#" + view}>{title}</a><span>/</span><b>{crumb}</b></> : <b>{title}</b>}</div>
        <span className="a5-demo">Demo data</span>
        <GlobalSearch db={db} go={store.go} open={setPanel} />
        <Menu label="Quick actions" trigger={<><Plus size={16} aria-hidden /><span>Quick</span></>} actions={[
          { label: "Add a job", run: () => store.go("jobs/new") },
          { label: "Add a candidate", run: () => setModal({ kind: "candidate" }) },
          { label: "Schedule an interview", run: () => setModal({ kind: "interview" }) },
          { label: "Review applications", run: () => store.go("applications") },
        ]} />
        <Menu label={"Notifications, " + alerts.length} trigger={<><Bell size={16} aria-hidden />{alerts.length > 0 && <em>{alerts.length}</em>}</>} actions={alerts.map((a) => ({ label: a.text, run: a.run }))}>{!alerts.length && <p>You’re all caught up.</p>}</Menu>
        <Menu label="Your account" trigger={<Avatar name="Alex Morgan" />} actions={[{ label: "Settings", run: () => store.go("settings") }, { label: "Sign out", run: signOut }]} />
      </header>
      <main ref={mainRef} key={view}>{screen}</main>
    </div>

    {panel && <Panels panel={panel} onClose={() => setPanel(null)} />}
    {modal && <Modals modal={modal} onClose={() => setModal(null)} />}
    {ask && <Dialog title={ask.title} onClose={() => setAsk(null)}>
      <p className="a5-muted">You can see the change straight away. It only affects this demo.</p>
      <div className="a5-row a5-row--end"><button className="a5-btn" onClick={() => setAsk(null)}>Keep as is</button><button className="a5-btn a5-btn--danger" onClick={() => { ask.run(); setAsk(null); }}>{ask.action}</button></div>
    </Dialog>}
    <div ref={toastRef} className="a5-toast" popover="manual" role="status">{message}</div>
  </div></Ctx.Provider>;
}
