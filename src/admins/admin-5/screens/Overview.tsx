"use client";

// What needs attention today: four small figures, a short to-do list, activity and the next interviews.
import { CalendarDays, ChevronRight, ClipboardList, FileCheck, FileText, Inbox, type LucideIcon, Plus, Video } from "lucide-react";
import { useSession } from "../api/session";
import { Avatar, date, Head, lookup, useStore, when } from "../ui";

export function Overview() {
  const { db, go, open, today, live } = useStore();
  const { me } = useSession();
  const hour = live ? new Date().getHours() : 9;
  const openJobs = db.jobs.filter((j) => j.status === "open").length;
  const fresh = db.applications.filter((a) => a.outcome === "active" && a.stage === "Applied").length;
  const booked = db.interviews.filter((i) => i.status === "scheduled" && i.when >= today).sort((a, b) => a.when.localeCompare(b.when));
  const owed = db.interviews.filter((i) => i.status !== "cancelled" && i.when < today && !i.feedback).length;
  const offers = db.offers.filter((o) => ["draft", "pending_approval", "approved", "sent"].includes(o.status)).length;
  const unread = db.inquiries.filter((q) => q.status === "New").length;
  const s = (n: number) => (n === 1 ? "" : "s");

  const todo: [number, string, string, string, LucideIcon, string][] = [
    [fresh, `Review ${fresh} new application${s(fresh)}`, "Waiting at Applied", "applications", FileText, "Review"],
    [booked.length, `Confirm ${booked.length} upcoming interview${s(booked.length)}`, booked[0] ? "Next " + when(booked[0].when) : "", "interviews", CalendarDays, "Confirm"],
    [owed, `Submit feedback for ${owed} candidate${s(owed)}`, "Interview already held", "interviews", ClipboardList, "Add feedback"],
    [offers, `Follow up ${offers} pending offer${s(offers)}`, "To approve, send or hear back", "offers", FileCheck, "Open"],
    [unread, `Reply to ${unread} employer inquir${unread === 1 ? "y" : "ies"}`, "Not answered yet", "inquiries", Inbox, "Reply"],
  ];
  // an interviewer only has interviews to act on
  const mine = me.role === "interviewer";
  const left = todo.filter((t) => t[0] && (!mine || t[3] === "interviews"));
  const feed = db.applications.flatMap((a) => a.history.map((h) => ({ ...h, id: a.id }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);

  return <>
    <Head title={`Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}, ${me.name.split(" ")[0]}.`} note={"Here’s your recruitment activity for " + new Date(today).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }) + "."}>
      {!mine && <button className="a5-btn a5-btn--main" onClick={() => go("jobs/new")}><Plus size={15} aria-hidden />Add a job</button>}
    </Head>

    <div className="a5-metrics">
      {([["Open jobs", openJobs, "jobs"], ["New applications", fresh, "applications"], ["Upcoming interviews", booked.length, "interviews"], ["Pending actions", left.reduce((n, t) => n + t[0], 0), "pipeline"]] as const).filter(([, , to]) => !mine || to === "interviews").map(([label, n, to]) => <a key={label} href={"#" + to}><b>{n}</b><span>{label}</span></a>)}
    </div>

    <div className="a5-cols">
      <section className="a5-box"><h2>Today’s priorities</h2>
        {left.map(([, text, note, to, Icon, action]) => <a className="a5-todo" key={text} href={"#" + to}><i><Icon size={16} aria-hidden /></i><span><b>{text}</b><small>{note}</small></span><em>{action}<ChevronRight size={14} aria-hidden /></em></a>)}
        {!left.length && <p className="a5-muted">Nothing is waiting on you.</p>}
      </section>

      <section className="a5-box"><h2>Upcoming interviews</h2>
        {booked.slice(0, 4).map((i) => {
          const { person, job } = lookup(db, i.applicationId);
          return <div className="a5-next" key={i.id}>
            <button onClick={() => open({ kind: "interview", id: i.id })}><Avatar name={person.name} /><span><b>{person.name}</b><small>{job.title} · {i.round}</small></span><time>{when(i.when)}</time></button>
            <a className="a5-icon" href={i.link} target="_blank" rel="noreferrer" aria-label={"Join the meeting with " + person.name}><Video size={16} aria-hidden /></a>
          </div>;
        })}
        {!booked.length && <p className="a5-muted">No interviews booked.</p>}
      </section>

      {!mine && <section className="a5-box a5-box--wide"><h2>Recent activity</h2>
        <ol className="a5-timeline a5-timeline--cols">{feed.map((h, i) => <li key={i}><button className="a5-link" onClick={() => open({ kind: "application", id: h.id })}>{lookup(db, h.id).person.name}</button><span>{h.text === "Application received" ? "applied for " + lookup(db, h.id).job.title : h.text.toLowerCase()}</span><small>{date(h.at)}</small></li>)}</ol>
      </section>}
    </div>
  </>;
}
