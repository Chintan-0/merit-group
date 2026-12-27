"use client";

import { useState } from "react";
import type { Db, Interview } from "../data";
import { DataTable, Head, Modal, Person, Pill, values } from "../parts";
import { CalendarClock, CalendarDays, CalendarPlus, MessageSquare, Video, X } from "lucide-react";
import { newId, today, useAdmin } from "../Shell";

const who = (db: Db, applicationId: string) => {
  const a = db.applications.find((x) => x.id === applicationId)!;
  return { name: db.candidates.find((c) => c.id === a.candidateId)!.name, job: db.jobs.find((j) => j.id === a.jobId)!.title };
};

export function Interviews() {
  const { db, change, toast, role, me, confirm } = useAdmin();
  const [editing, setEditing] = useState<Interview | null>(null);
  const [feedbackFor, setFeedbackFor] = useState<Interview | null>(null);
  const staff = role !== "Interviewer";
  const list = db.interviews.filter((i) => staff || i.interviewer === me).sort((a, b) => b.when.localeCompare(a.when));

  const update = (id: string, patch: Partial<Interview>, text: string) => {
    change((d) => {
      const i = d.interviews.find((x) => x.id === id)!;
      Object.assign(i, patch);
      d.applications.find((a) => a.id === i.applicationId)!.history.push({ at: today(), text: text + " by " + me });
    });
    toast(text);
  };

  function save(e: React.FormEvent<HTMLFormElement>) {
    const v = values(e);
    const next = { ...editing!, ...v } as Interview;
    const moved = !!next.id;
    change((d) => {
      if (moved) Object.assign(d.interviews.find((i) => i.id === next.id)!, next);
      else d.interviews.push({ ...next, id: newId("i") });
      d.applications.find((a) => a.id === next.applicationId)!.history.push({ at: today(), text: (moved ? "Interview rescheduled" : "Interview scheduled") + " by " + me });
    });
    setEditing(null);
    toast(moved ? "Interview rescheduled" : "Interview scheduled");
  }

  const active = db.applications.filter((a) => a.outcome === "active");

  return <>
    <Head icon={<CalendarDays size={18} aria-hidden />} title="Interviews" note={staff ? "Schedule rounds, assign interviewers and collect feedback." : "Your assigned interviews."}>
      {staff && <button className="a2-btn a2-btn--main" onClick={() => setEditing({ id: "", applicationId: active[0]?.id ?? "", when: "", round: "First interview", interviewer: me, link: "", status: "scheduled", feedback: "" })}><CalendarPlus size={15} aria-hidden />Schedule interview</button>}
    </Head>
    <DataTable rows={list} empty="No interviews yet." columns={[
      { label: "Candidate", sort: (i) => who(db, i.applicationId).name, cell: (i) => <Person name={who(db, i.applicationId).name} sub={who(db, i.applicationId).job} /> },
      { label: "When", sort: (i) => i.when, cell: (i) => <>{i.when.replace("T", " ")}<small><a href={i.link} target="_blank" rel="noreferrer"><Video size={12} aria-hidden /> Meeting link</a></small></> },
      { label: "Round", sort: (i) => i.round, cell: (i) => i.round },
      { label: "Interviewer", sort: (i) => i.interviewer, cell: (i) => i.interviewer },
      { label: "Status", sort: (i) => i.status, cell: (i) => <><Pill>{i.status}</Pill><small>{i.feedback}</small></> },
      { label: "Actions", actions: true, cell: (i) => <>
        {i.status !== "cancelled" && <button className="a2-link" onClick={() => setFeedbackFor(i)}><MessageSquare size={13} aria-hidden />Feedback</button>}
        {staff && i.status === "scheduled" && <><button className="a2-link" onClick={() => setEditing(i)}><CalendarClock size={13} aria-hidden />Reschedule</button><button className="a2-link a2-link--bad" onClick={() => confirm({ title: "Cancel this interview?", text: who(db, i.applicationId).name + ", " + i.when.replace("T", " ") + ".", action: "Cancel interview", run: () => update(i.id, { status: "cancelled" }, "Interview cancelled") })}><X size={13} aria-hidden />Cancel</button></>}
      </> },
    ]} />
    {editing && <Modal title={editing.id ? "Reschedule interview" : "Schedule interview"} close={() => setEditing(null)}>
      <form className="a2-form" onSubmit={save}>
        {!editing.id && <label>Candidate<select name="applicationId" defaultValue={editing.applicationId}>{active.map((a) => <option key={a.id} value={a.id}>{who(db, a.id).name} · {who(db, a.id).job}</option>)}</select></label>}
        <label>Date and time<input type="datetime-local" name="when" defaultValue={editing.when} required /></label>
        <label>Round<select name="round" defaultValue={editing.round}><option>First interview</option><option>Final interview</option></select></label>
        <label>Interviewer<select name="interviewer" defaultValue={editing.interviewer}>{db.users.filter((u) => u.active).map((u) => <option key={u.id}>{u.name}</option>)}</select></label>
        <label>Meeting link<input type="url" name="link" defaultValue={editing.link} placeholder="https://" required /></label>
        <button className="a2-btn a2-btn--main">Save</button>
      </form>
    </Modal>}
    {feedbackFor && <Modal title={"Feedback: " + who(db, feedbackFor.applicationId).name} close={() => setFeedbackFor(null)}>
      <form className="a2-form" onSubmit={(e) => { update(feedbackFor.id, { feedback: values(e).feedback, status: "done" }, "Interview feedback added"); setFeedbackFor(null); }}>
        <label>Feedback<textarea name="feedback" rows={5} defaultValue={feedbackFor.feedback} required /></label>
        <button className="a2-btn a2-btn--main">Save feedback</button>
      </form>
    </Modal>}
  </>;
}
