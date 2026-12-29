"use client";

// Upcoming and past interviews. No calendar; the date is in the row.
import { useState } from "react";
import { Plus } from "lucide-react";
import { useSession } from "../api/session";
import { Avatar, Badge, Head, lookup, Table, Tabs, useStore, when } from "../ui";

export function Interviews() {
  const { db, open, show, today } = useStore();
  const { me } = useSession();
  const [tab, setTab] = useState("up");
  const up = db.interviews.filter((i) => i.status === "scheduled" && i.when >= today).sort((a, b) => a.when.localeCompare(b.when));
  const past = db.interviews.filter((i) => !up.includes(i)).sort((a, b) => b.when.localeCompare(a.when));
  return <>
    <Head title="Interviews" note="Who is meeting whom, and what was said.">
      {me.role !== "interviewer" && <button className="a5-btn a5-btn--main" onClick={() => show({ kind: "interview" })}><Plus size={15} aria-hidden />Schedule interview</button>}
    </Head>
    <div className="a5-controls"><Tabs label="When" value={tab} onChange={setTab} tabs={[["up", "Upcoming", up.length], ["past", "Past", past.length]]} /></div>
    <Table rows={tab === "up" ? up : past} onRow={(i) => open({ kind: "interview", id: i.id })} empty={tab === "up" ? "No interviews booked." : "No past interviews."} columns={[
      { label: "Candidate", cell: (i) => { const n = lookup(db, i.applicationId).person.name; return <span className="a5-who"><Avatar name={n} /><button className="a5-name" onClick={(e) => { e.stopPropagation(); open({ kind: "interview", id: i.id }); }}>{n}</button></span>; } },
      { label: "Job", cell: (i) => lookup(db, i.applicationId).job.title },
      { label: "Round", cell: (i) => i.round },
      { label: "Date and time", cell: (i) => when(i.when) },
      { label: "Interviewer", cell: (i) => i.interviewer },
      { label: "Status", narrow: true, cell: (i) => <><Badge>{i.status}</Badge>{i.when < today && i.status !== "cancelled" && !i.feedback && <small>Feedback due</small>}</> },
    ]} />
  </>;
}
