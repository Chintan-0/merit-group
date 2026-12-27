"use client";

// Admin 3's dashboard: figures, an applications trend, the funnel and what is coming up. It fills the screen.
import { ArrowDownRight, ArrowUpRight, Briefcase, CalendarDays, Inbox, type LucideIcon, Users, Video } from "lucide-react";
import { type Db, STAGES, tone } from "./data";

const initials = (name: string) => name.split(" ").map((p) => p[0]).join("");
const WEEK = 7 * 864e5;
const short = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function Overview({ db }: { db: Db }) {
  const active = db.applications.filter((a) => a.outcome === "active");
  const end = Math.max(...db.applications.map((a) => Date.parse(a.applied)));
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const to = end - (7 - i) * WEEK;
    return { label: short(to - 6 * 864e5), n: db.applications.filter((a) => Date.parse(a.applied) > to - WEEK && Date.parse(a.applied) <= to).length };
  });
  const top = Math.max(1, ...weeks.map((w) => w.n));
  const points = weeks.map((w, i) => [(i + 0.5) * 100, 100 - (w.n / top) * 82] as const);
  const line = points.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ");
  const change = weeks[7].n - weeks[6].n;
  const booked = db.interviews.filter((i) => i.status === "scheduled").sort((a, b) => a.when.localeCompare(b.when));
  const unread = db.inquiries.filter((q) => !q.handled);
  const open = db.jobs.filter((j) => j.status === "open");
  const funnel = STAGES.map((s) => [s, active.filter((a) => a.stage === s).length] as const);
  const most = Math.max(1, ...funnel.map((f) => f[1]));
  const app = (id: string) => db.applications.find((a) => a.id === id)!;
  const who = (id: string) => db.candidates.find((c) => c.id === app(id).candidateId)!.name;

  const figures: [string, number, string, LucideIcon, string, string][] = [
    ["Active candidates", active.length, funnel[0][1] + " waiting for review", Users, "blue", "#board"],
    ["Applications this week", weeks[7].n, Math.abs(change) + (change >= 0 ? " more" : " fewer") + " than last week", change >= 0 ? ArrowUpRight : ArrowDownRight, "green", "#board"],
    ["Open jobs", open.length, open.reduce((n, j) => n + j.openings, 0) + " positions to fill", Briefcase, "amber", "#jobs"],
    ["Interviews booked", booked.length, booked[0] ? "Next on " + short(Date.parse(booked[0].when.slice(0, 10))) : "None booked", CalendarDays, "violet", "#calendar"],
  ];

  return <div className="a3-dash">
    <div className="a3-figures">{figures.map(([label, n, note, Icon, tone, to]) => <a key={label} href={to}><i className={"a3-tone a3-tone--" + tone}><Icon size={19} aria-hidden /></i><div><span>{label}</span><b>{n}</b><small>{note}</small></div></a>)}</div>

    <section className="a3-card a3-trend">
      <header><h2>Applications, last 8 weeks</h2><small>{weeks.reduce((n, w) => n + w.n, 0)} in total</small></header>
      <div className="a3-chart">
        <svg viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden>
          <path d={line + " L750 100 L50 100 Z"} className="a3-area" /><path d={line} className="a3-line" />
        </svg>
        {weeks.map((w, i) => <div key={w.label} title={w.n + " applications, week of " + w.label}><b style={{ top: points[i][1] + "%" }}>{w.n}</b><i style={{ top: points[i][1] + "%" }} /></div>)}
      </div>
      <div className="a3-axis">{weeks.map((w) => <span key={w.label}>{w.label}</span>)}</div>
    </section>

    <section className="a3-card a3-funnel"><h2>Hiring funnel</h2>
      {funnel.map(([stage, n]) => <a key={stage} href="#board" title={n + " in " + stage}><span>{stage}</span><div><i style={{ width: (n / most) * 100 + "%" }} /></div><b>{n}</b></a>)}
    </section>

    <section className="a3-card"><header><h2>Coming up</h2><a href="#calendar">Calendar</a></header>
      {booked.slice(0, 3).map((i) => <div className="a3-next" key={i.id}>
        <div className="a3-cal"><span>{new Date(i.when).toLocaleDateString("en-US", { month: "short" })}</span><b>{new Date(i.when).getDate()}</b></div>
        <div><b>{who(i.applicationId)}</b><small>{i.when.slice(11, 16)} · {i.round}</small></div>
        <a className="a3-btn" href={i.link} target="_blank" rel="noreferrer" aria-label={"Join interview with " + who(i.applicationId)}><Video size={14} aria-hidden />Join</a>
      </div>)}
    </section>

    <section className="a3-card"><header><h2>Jobs in progress</h2><a href="#jobs">All jobs</a></header>
      {open.concat(db.jobs.filter((j) => j.status !== "open")).slice(0, 3).map((j) => {
        const apps = db.applications.filter((a) => a.jobId === j.id && a.outcome === "active");
        const along = apps.filter((a) => a.stage !== "Applied").length;
        return <a className="a3-jobline" key={j.id} href="#jobs"><p><b>{j.title}</b><span className={"a3-tag a3-tag--" + j.status}>{j.status}</span></p>
          <div className="a3-meter" title={along + " of " + apps.length + " past review"}><i style={{ width: (along / Math.max(1, apps.length)) * 100 + "%" }} /></div>
          <small>{apps.length} candidates · {along} past review</small></a>;
      })}
    </section>

    <section className="a3-card"><header><h2><Inbox size={15} aria-hidden />New messages</h2><a href="#inbox">Inbox</a></header>
      {unread.slice(0, 3).map((q) => <a className="a3-next" key={q.id} href="#inbox"><span className="a3-avatar" data-tone={tone(q.company)}>{initials(q.company)}</span><div><b>{q.company}</b><small>{q.service}</small></div><small>{short(Date.parse(q.received))}</small></a>)}
      {!unread.length && <p className="a3-mute">All caught up.</p>}
    </section>
  </div>;
}
