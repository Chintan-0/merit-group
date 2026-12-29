"use client";

// Four short lists: pending offers, accepted, onboarding and joined.
import { useState } from "react";
import { DOCUMENTS, type Offer } from "../data";
import { Avatar, Badge, date, Head, lookup, Table, Tabs, useStore } from "../ui";

type Row = { id: string; applicationId: string; offer?: Offer };

export function Offers() {
  const { db, open, show } = useStore();
  const [tab, setTab] = useState("pending");
  const all: Row[] = [
    // people who were selected and still need an offer
    ...db.applications.filter((a) => a.outcome === "active" && a.stage === "Selected" && !db.offers.some((o) => o.applicationId === a.id)).map((a) => ({ id: a.id, applicationId: a.id })),
    ...db.offers.map((o) => ({ id: o.id, applicationId: o.applicationId, offer: o })),
  ];
  const group = (r: Row) => {
    const stage = lookup(db, r.applicationId).app.stage;
    if (stage === "Joined") return "joined";
    if (stage === "Onboarding") return "onboarding";
    return r.offer?.status === "accepted" ? "accepted" : "pending";
  };
  const rows = all.filter((r) => group(r) === tab);
  const count = (g: string) => all.filter((r) => group(r) === g).length;
  // offer, sent, accepted, onboarding, joined
  const step = (r: Row) => ({ joined: 5, onboarding: 4, accepted: 3, pending: r.offer?.status === "sent" ? 2 : r.offer && r.offer.status !== "declined" && r.offer.status !== "withdrawn" ? 1 : 0 })[group(r)]!;
  const act = (r: Row) => (r.offer ? open({ kind: "offer", id: r.offer.id }) : show({ kind: "offer", applicationId: r.applicationId }));
  const label = (r: Row) => (!r.offer ? "Prepare offer" : r.offer.status === "draft" ? "Review offer" : r.offer.status === "pending_approval" ? "Approve" : r.offer.status === "approved" ? "Send" : r.offer.status === "sent" ? "Record reply" : tab === "accepted" ? "Start onboarding" : tab === "onboarding" ? "Update" : "View");

  return <>
    <Head title="Offers & Onboarding" note="From selected to joined." />
    <div className="a5-controls"><Tabs label="Group" value={tab} onChange={setTab} tabs={[["pending", "Pending offers", count("pending")], ["accepted", "Accepted", count("accepted")], ["onboarding", "Onboarding", count("onboarding")], ["joined", "Joined", count("joined")]]} /></div>
    <Table rows={rows} onRow={act} empty="No one is in this list." columns={[
      { label: "Candidate", cell: (r) => { const n = lookup(db, r.applicationId).person.name; return <span className="a5-who"><Avatar name={n} /><button className="a5-name" onClick={(e) => { e.stopPropagation(); act(r); }}>{n}</button></span>; } },
      { label: "Job", cell: (r) => lookup(db, r.applicationId).job.title },
      { label: "Offer", narrow: true, cell: (r) => (r.offer ? <Badge>{r.offer.status}</Badge> : <span className="a5-muted">Not started</span>) },
      { label: "Joining", narrow: true, cell: (r) => (r.offer ? date(r.offer.joining) : "—") },
      { label: "Progress", cell: (r) => <span className="a5-progress"><progress max={5} value={step(r)} aria-label="Progress to joining" />{tab === "onboarding" && <small>{DOCUMENTS.filter((k) => r.offer?.documents[k]).length} of {DOCUMENTS.length} documents</small>}</span> },
      { label: "Next", narrow: true, cell: (r) => <button className="a5-btn" onClick={(e) => { e.stopPropagation(); act(r); }}>{label(r)}</button> },
    ]} />
  </>;
}
