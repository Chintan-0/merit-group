"use client";

// One stage at a time: pick a stage, then act on the people in it. No drag-and-drop needed.
import { useState } from "react";
import { type Application, STAGES } from "../data";
import { useMoves } from "../moves";
import { Avatar, date, Head, lookup, Menu, Table, Tabs, useStore } from "../ui";

const FLOW = STAGES.slice(0, 6);
const NEXT: Record<string, string> = { Applied: "Screen the application", Screening: "Book an interview", Interview: "Record the decision", Selected: "Prepare the offer", Offer: "Wait for the reply", Onboarding: "Collect documents", Joined: "Nothing to do", rejected: "Closed", withdrawn: "Closed" };

export function Pipeline() {
  const { db, live, open, show } = useStore();
  const moves = useMoves();
  const [stage, setStage] = useState("Applied");
  const inView = (s: string) => db.applications.filter((a) => (s === "rejected" || s === "withdrawn" ? a.outcome === s : a.outcome === "active" && a.stage === s));
  const rows = inView(stage).sort((a, b) => a.applied.localeCompare(b.applied));
  const name = (a: Application) => lookup(db, a.id).person.name;

  return <>
    <Head title="Pipeline" note="Choose a stage to see who is in it.">
      {!live && <button className="a5-btn a5-btn--main" onClick={() => show({ kind: "interview" })}>Schedule interview</button>}
    </Head>
    <div className="a5-flow" role="group" aria-label="Stage">
      {FLOW.map((s) => <button key={s} aria-pressed={stage === s} onClick={() => setStage(s)}><b>{inView(s).length}</b><span>{s}</span></button>)}
    </div>
    <div className="a5-controls">
      <Tabs label="Finished" value={stage} onChange={setStage} tabs={[["Joined", "Joined", inView("Joined").length], ["rejected", "Rejected", inView("rejected").length], ["withdrawn", "Withdrawn", inView("withdrawn").length]]} />
    </div>
    <Table rows={rows} onRow={(a) => open({ kind: "application", id: a.id })} empty={"No one is at this stage right now."} columns={[
      { label: "Candidate", cell: (a) => <span className="a5-who"><Avatar name={name(a)} /><button className="a5-name" onClick={(e) => { e.stopPropagation(); open({ kind: "application", id: a.id }); }}>{name(a)}</button></span> },
      { label: "Job", cell: (a) => lookup(db, a.id).job.title },
      { label: "Applied", cell: (a) => date(a.applied), narrow: true },
      { label: "Recruiter", cell: (a) => a.recruiter || <span className="a5-muted">Unassigned</span> },
      { label: "Next action", cell: (a) => NEXT[a.outcome === "active" ? a.stage : a.outcome] },
      { label: "Move", narrow: true, cell: (a) => <Menu label={"Move " + name(a)} trigger={<>Move</>} actions={[
        ...STAGES.filter((s) => a.outcome === "active" && s !== a.stage && a.stage !== "Joined" && !(live && (s === "Onboarding" || s === "Joined"))).map((s) => ({ label: "To " + s, run: () => moves.stage(a, s) })),
        ...(a.outcome === "active" ? [{ label: "Reject", danger: true, run: () => moves.outcome(a, "rejected") }] : [{ label: "Reopen", run: () => moves.outcome(a, "active") }]),
      ]} /> },
    ]} />
  </>;
}
