"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Briefcase, CalendarDays, FileText, Inbox, Plus, UserPlus } from "lucide-react";
import { STAGES } from "../data";
import { Head } from "../parts";
import { useAdmin } from "../Shell";

export function Dashboard() {
  const { db, me } = useAdmin();
  // set after load, so the date is today's and not the day the site was built
  const [date, setDate] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setDate(new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })); }, []);

  const active = db.applications.filter((a) => a.outcome === "active");
  const count = (stage: string) => active.filter((a) => a.stage === stage).length;
  const cards = [
    ["Open jobs", db.jobs.filter((j) => j.status === "open").length, "jobs/", Briefcase],
    ["New applications", count("Applied"), "applications/?stage=Applied", FileText],
    ["Upcoming interviews", db.interviews.filter((i) => i.status === "scheduled").length, "interviews/", CalendarDays],
    ["Pending inquiries", db.inquiries.filter((q) => !q.handled).length, "inquiries/", Inbox],
  ] as const;
  const stages = [
    ...STAGES.map((s) => [s as string, count(s), "applications/?stage=" + s] as const),
    ["Rejected", db.applications.filter((a) => a.outcome === "rejected").length, "applications/?outcome=rejected"] as const,
  ];
  const most = Math.max(1, ...stages.map((s) => s[1]));
  const attention = ([
    [count("Applied"), "applications to review", "applications/?stage=Applied"],
    [count("Screening"), "candidates in screening", "applications/?stage=Screening"],
    [db.interviews.filter((i) => i.status === "scheduled" && i.when < new Date().toISOString().slice(0, 16)).length, "interviews awaiting feedback", "interviews/"],
    [db.offers.filter((o) => o.status === "draft").length, "offers not yet sent", "offers/"],
    [count("Onboarding"), "people awaiting joining", "offers/"],
  ] as const).filter((x) => x[0] > 0);
  const recent = db.applications
    .flatMap((a) => a.history.map((h) => ({ ...h, id: a.id, who: db.candidates.find((c) => c.id === a.candidateId)?.name })))
    .sort((x, y) => y.at.localeCompare(x.at)).slice(0, 5);

  return <>
    <div className="a2-dash">
    <Head title={"Hello, " + me.split(" ")[0]} note={"Here’s what needs your attention today." + (date && " " + date)}>
    <div className="a2-quick">
      <Link className="a2-btn a2-btn--main" href="/admin-2/jobs/?new=1"><Plus size={16} aria-hidden />Add job</Link>
      <Link className="a2-btn" href="/admin-2/candidates/?new=1"><UserPlus size={16} aria-hidden />Add candidate</Link>
      <Link className="a2-btn" href="/admin-2/applications/">View applications</Link>
      <Link className="a2-btn" href="/admin-2/interviews/">View interviews</Link>
      <Link className="a2-btn" href="/admin-2/inquiries/">Manage inquiries</Link>
    </div>
    </Head>
    <div className="a2-stats">{cards.map(([label, n, to, Icon]) => <Link key={label} className="a2-card" href={"/admin-2/" + to}><i><Icon size={17} aria-hidden /></i><div><b>{n}</b><span>{label}</span></div></Link>)}</div>
    <div className="a2-two">
      <section className="a2-card"><h2>Recruitment pipeline</h2>
        {stages.map(([label, n, to]) => <Link className={"a2-bar" + (label === "Rejected" ? " a2-bar--rejected" : "")} key={label} href={"/admin-2/" + to}><span>{label}</span><div><i style={{ width: (n / most) * 100 + "%" }} /></div><b>{n}</b></Link>)}
      </section>
      <div>
        <section className="a2-card"><h2>Needs attention</h2>
          {attention.length ? <ul className="a2-list">{attention.map(([n, label, to]) => <li key={label}><b>{n}</b><Link className="a2-link" href={"/admin-2/" + to}>{label}</Link></li>)}</ul> : <p className="a2-muted">Nothing is waiting.</p>}
        </section>
        <section className="a2-card"><h2>Recent activity</h2>
          {recent.length ? <ul className="a2-list">{recent.map((r, i) => <li key={i}><Link className="a2-link" href={"/admin-2/applications/?open=" + r.id}>{r.who}</Link><span>{r.text}</span><small>{r.at}</small></li>)}</ul> : <p className="a2-muted">No activity yet.</p>}
        </section>
      </div>
    </div>
    </div>
  </>;
}
