"use client";

import { useEffect, useState } from "react";
import { DataTable, Head, Modal, Person, Pill, values } from "../parts";
import { Eye, Search, UserPlus, Users } from "lucide-react";
import { newId, today, useAdmin } from "../Shell";

export function Candidates() {
  const { db, change, toast, me } = useAdmin();
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState("");
  const [adding, setAdding] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (new URLSearchParams(window.location.search).has("new")) setAdding(true); }, []);
  const list = db.candidates.filter((c) => [c.name, c.location, ...c.skills, ...c.tags].join(" ").toLowerCase().includes(search.toLowerCase()));
  const person = db.candidates.find((c) => c.id === openId);

  function add(e: React.FormEvent<HTMLFormElement>, kind: "note" | "tag") {
    const form = e.currentTarget;
    const text = values(e).text;
    if (!text) return;
    change((d) => {
      const c = d.candidates.find((x) => x.id === openId)!;
      if (kind === "note") c.notes.unshift({ by: me, at: today(), text }); else if (!c.tags.includes(text)) c.tags.push(text);
    });
    form.reset();
    toast(kind === "note" ? "Note added" : "Tag added");
  }

  return <>
    <Head icon={<Users size={18} aria-hidden />} title="Candidates" note="Everyone who has applied or sent a resume."><button className="a2-btn a2-btn--main" onClick={() => setAdding(true)}><UserPlus size={15} aria-hidden />Add candidate</button></Head>
    <div className="a2-filters"><span className="a2-search"><Search size={15} aria-hidden /><input type="search" placeholder="Search name, skill, place or tag" aria-label="Search candidates" value={search} onChange={(e) => setSearch(e.target.value)} /></span></div>
    <DataTable rows={list} empty={<>No candidates match. <button className="a2-link" onClick={() => setAdding(true)}>Add a candidate</button></>} columns={[
      { label: "Candidate", sort: (c) => c.name, cell: (c) => <Person name={c.name} sub={c.location} /> },
      { label: "Experience", sort: (c) => parseInt(c.experience) || 0, cell: (c) => c.experience },
      { label: "Skills", cell: (c) => c.skills.join(", ") },
      { label: "Applications", sort: (c) => db.applications.filter((a) => a.candidateId === c.id).length, cell: (c) => db.applications.filter((a) => a.candidateId === c.id).length },
      { label: "Tags", cell: (c) => c.tags.map((t) => <Pill key={t}>{t}</Pill>) },
      { label: "Profile", actions: true, cell: (c) => <button className="a2-link" onClick={() => setOpenId(c.id)}><Eye size={13} aria-hidden />Open</button> },
    ]} />
    {adding && <Modal title="Add candidate" close={() => setAdding(false)}>
      <form className="a2-form" onSubmit={(e) => { const v = values(e); change((d) => { d.candidates.unshift({ id: newId("c"), name: v.name, email: v.email, phone: v.phone, location: v.location, experience: v.experience, skills: v.skills.split(",").map((s) => s.trim()).filter(Boolean), resume: "No resume", tags: [], notes: [] }); }); setAdding(false); toast("Candidate added"); }}>
        <label>Full name<input name="name" required /></label>
        <label>Email<input type="email" name="email" required /></label>
        <label>Phone<input name="phone" /></label>
        <label>Location<input name="location" /></label>
        <label>Experience<input name="experience" placeholder="5 years" /></label>
        <label>Skills<input name="skills" placeholder="Separate with commas" /></label>
        <button className="a2-btn a2-btn--main">Add candidate</button>
      </form>
    </Modal>}
    {person && <Modal title={person.name} close={() => setOpenId("")}>
      <dl className="a2-facts">
        <dt>Email</dt><dd>{person.email}</dd><dt>Phone</dt><dd>{person.phone}</dd><dt>Location</dt><dd>{person.location}</dd>
        <dt>Experience</dt><dd>{person.experience}</dd><dt>Skills</dt><dd>{person.skills.join(", ")}</dd>
        <dt>Resume</dt><dd><button className="a2-link" onClick={() => toast("Downloads work once the database is connected")}>{person.resume}</button></dd>
      </dl>
      <h3>Applications</h3>
      {db.applications.filter((a) => a.candidateId === person.id).map((a) => <div key={a.id}>
        <p><b>{db.jobs.find((j) => j.id === a.jobId)?.title}</b> <Pill>{a.outcome === "active" ? a.stage : a.outcome}</Pill></p>
        <ul className="a2-list">{a.history.map((h, i) => <li key={i}><span>{h.text}</span><small>{h.at}</small></li>)}</ul>
      </div>)}
      <h3>Tags</h3>
      <p>{person.tags.length ? person.tags.map((t) => <Pill key={t}>{t}</Pill>) : "None yet."}</p>
      <form className="a2-inline" onSubmit={(e) => add(e, "tag")}><input name="text" aria-label="New tag" placeholder="New tag" /><button className="a2-btn">Add tag</button></form>
      <h3>Internal notes</h3>
      <form className="a2-inline" onSubmit={(e) => add(e, "note")}><input name="text" aria-label="New note" placeholder="Write a note" /><button className="a2-btn">Add note</button></form>
      <ul className="a2-list">{person.notes.map((n, i) => <li key={i}><span>{n.text}</span><small>{n.by}, {n.at}</small></li>)}</ul>
    </Modal>}
  </>;
}
