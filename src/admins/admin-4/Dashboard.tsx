"use client";

// Admin 4's dashboard: a stage flow with faces, a work queue with actions, and a side column with calendar and activity.
import { ArrowRight, ChevronRight } from "lucide-react";
import { type Db, STAGES, tone } from "./data";

const initials = (name: string) => name.split(" ").slice(0, 2).map((p) => p[0]).join("");
const day = (iso: string) => new Date(iso.slice(0, 10)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function Dashboard({ db, open }: { db: Db; open: (section: string, id: string) => void }) {
  const active = db.applications.filter((a) => a.outcome === "active");
  const app = (id: string) => db.applications.find((a) => a.id === id)!;
  const who = (id: string) => db.candidates.find((c) => c.id === app(id).candidateId)!.name;
  const job = (id: string) => db.jobs.find((j) => j.id === app(id).jobId)!.title;
  const booked = db.interviews.filter((i) => i.status === "scheduled").sort((a, b) => a.when.localeCompare(b.when));
  const unread = db.inquiries.filter((q) => !q.handled);
  const fresh = active.filter((a) => a.stage === "Applied").sort((a, b) => b.applied.localeCompare(a.applied));
  const queue = [
    ...booked.slice(0, 2).map((i) => ({ id: i.id, section: "interviews", tag: "Interview", tone: "violet", who: who(i.applicationId), about: i.round, when: day(i.when) + ", " + i.when.slice(11, 16), action: "Prepare" })),
    ...unread.slice(0, 2).map((q) => ({ id: q.id, section: "inquiries", tag: "Employer", tone: "amber", who: q.company, about: q.service, when: day(q.received), action: "Reply" })),
    ...fresh.slice(0, 3).map((a) => ({ id: a.id, section: "applications", tag: "New", tone: "blue", who: who(a.id), about: job(a.id), when: day(a.applied), action: "Review" })),
    ...db.offers.filter((o) => o.status === "sent").map((o) => ({ id: o.id, section: "offers", tag: "Offer", tone: "green", who: who(o.applicationId), about: job(o.applicationId), when: "joins " + day(o.joining), action: "Follow up" })),
  ];
  const waiting = booked.length + unread.length + fresh.length;

  // the month of the next interview, with interview days marked
  const next = new Date((booked[0]?.when ?? db.applications[0].applied).slice(0, 10));
  const year = next.getUTCFullYear(), month = next.getUTCMonth();
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const busy = new Set(booked.map((i) => i.when.slice(0, 10)));
  const timeline = db.applications.flatMap((a) => a.history.map((h) => ({ ...h, id: a.id }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const openings = db.jobs.filter((j) => j.status === "open").reduce((n, j) => n + j.openings, 0);
  const openIds = new Set(db.jobs.filter((j) => j.status === "open").map((j) => j.id));
  const placed = Math.min(openings, active.filter((a) => openIds.has(a.jobId) && (a.stage === "Onboarding" || a.stage === "Joined")).length);
  const done = Math.min(1, placed / Math.max(1, openings));

  return <div className="a4-dash">
    <header className="a4-hello">
      <div><h1>Good morning, Alex</h1><p>{waiting} things are waiting. Start with the queue below.</p></div>
      <div className="a4-goal"><svg viewBox="0 0 36 36" aria-hidden><circle cx="18" cy="18" r="15.5" /><circle cx="18" cy="18" r="15.5" pathLength="100" strokeDasharray={done * 100 + " 100"} /></svg><div><b>{placed} of {openings}</b><small>positions filled</small></div></div>
    </header>

    <div className="a4-flow" aria-label="Candidates by stage">{STAGES.map((stage) => {
      const list = active.filter((a) => a.stage === stage);
      return <a key={stage} href="#applications"><span>{stage}</span><b>{list.length}</b><div>{list.slice(0, 3).map((a) => <i key={a.id} title={who(a.id)} data-tone={tone(who(a.id))}>{initials(who(a.id))}</i>)}{list.length > 3 && <small>+{list.length - 3}</small>}</div></a>;
    })}</div>

    <section className="a4-panel a4-queue"><header><h2>Your queue</h2><a href="#today">Open Today<ArrowRight size={13} aria-hidden /></a></header>
      <ul>{queue.map((q) => <li key={q.section + q.id}>
        <span className="a4-face" data-tone={tone(q.who)}>{initials(q.who)}</span>
        <span className="a4-who"><b>{q.who}</b><small>{q.about}</small></span>
        <span className={"a4-tag a4-tone--" + q.tone}>{q.tag}</span>
        <time>{q.when}</time>
        <button className="a4-btn" onClick={() => open(q.section, q.id)} aria-label={q.action + " " + q.who}>{q.action}<ChevronRight size={13} aria-hidden /></button>
      </li>)}</ul>
    </section>

    <aside className="a4-side">
      <section className="a4-panel"><h2>{next.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
        <div className="a4-month">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <small key={i}>{d}</small>)}
          {Array.from({ length: lead }, (_, i) => <span key={"x" + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const iso = new Date(Date.UTC(year, month, i + 1)).toISOString().slice(0, 10);
            const hit = booked.find((b) => b.when.startsWith(iso));
            return busy.has(iso) && hit ? <button key={iso} onClick={() => open("interviews", hit.id)} title={"Interview with " + who(hit.applicationId)}>{i + 1}</button> : <span key={iso}>{i + 1}</span>;
          })}
        </div>
      </section>
      <section className="a4-panel a4-feed"><h2>Activity</h2>
        <ol>{timeline.map((t, i) => <li key={i}><button className="a4-link" onClick={() => open("applications", t.id)}>{who(t.id)}</button><span>{t.text}</span><time>{day(t.at)}</time></li>)}</ol>
      </section>
    </aside>
  </div>;
}
