"use client";

import { useState } from "react";
import { Head, Person, Pill } from "../parts";
import { Check, Inbox, RotateCcw } from "lucide-react";
import { useAdmin } from "../Shell";

export function Inquiries() {
  const { db, change, toast } = useAdmin();
  const [show, setShow] = useState("new");
  const list = db.inquiries.filter((q) => show === "all" || q.handled === (show === "handled"));
  const staff = db.users.filter((u) => u.active && u.role !== "Interviewer");

  return <>
    <Head icon={<Inbox size={18} aria-hidden />} title="Inquiries" note="Messages from employers." />
    <div className="a2-tabs" role="group" aria-label="Show">
      {[["new", "New"], ["handled", "Handled"], ["all", "All"]].map(([v, label]) => <button key={v} aria-pressed={show === v} onClick={() => setShow(v)}>{label}</button>)}
    </div>
    {list.map((q) => <article className={"a2-card" + (q.handled ? "" : " a2-card--new")} key={q.id}>
      <div className="a2-row"><Person name={q.company} sub={q.name + " · " + q.received}><h2>{q.company}</h2></Person><Pill>{q.handled ? "handled" : "new"}</Pill></div>
      <p className="a2-muted">{q.service} · {q.email}</p>
      <p>{q.message}</p>
      <div className="a2-row">
        <label className="a2-inline">Assigned to
          <select value={q.owner} onChange={(e) => { change((d) => { d.inquiries.find((x) => x.id === q.id)!.owner = e.target.value; }); toast("Assigned"); }}>
            <option value="">No one</option>{staff.map((u) => <option key={u.id}>{u.name}</option>)}
          </select>
        </label>
        <button className="a2-btn" onClick={() => change((d) => { const x = d.inquiries.find((y) => y.id === q.id)!; x.handled = !x.handled; })}>{q.handled ? <><RotateCcw size={14} aria-hidden />Mark as new</> : <><Check size={14} aria-hidden />Mark as handled</>}</button>
      </div>
    </article>)}
    {!list.length && <p className="a2-card a2-empty">Nothing here.</p>}
  </>;
}
