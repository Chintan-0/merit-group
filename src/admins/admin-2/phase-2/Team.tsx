"use client";

import { useState } from "react";
import type { Role } from "../data";
import { DataTable, Head, Modal, Person, Pill, values } from "../parts";
import { ShieldCheck, UserCheck, UserPlus, UserX } from "lucide-react";
import { newId, useAdmin } from "../Shell";

const ROLES: Role[] = ["Super admin", "Recruiter", "Interviewer"];
const ACCESS = [["Jobs, candidates, applications", "Yes", "Yes", "No"], ["Inquiries, emails, offers", "Yes", "Yes", "No"], ["Interviews and feedback", "All", "All", "Own only"], ["Users and roles", "Yes", "No", "No"]];

export function Team() {
  const { db, change, toast, me } = useAdmin();
  const [adding, setAdding] = useState(false);

  return <>
    <Head icon={<ShieldCheck size={18} aria-hidden />} title="Team and roles" note="Who can sign in, and what each role can do."><button className="a2-btn a2-btn--main" onClick={() => setAdding(true)}><UserPlus size={15} aria-hidden />Add user</button></Head>
    <DataTable rows={db.users} empty="No users." columns={[
      { label: "Name", sort: (u) => u.name, cell: (u) => <Person name={u.name} /> },
      { label: "Email", sort: (u) => u.email, cell: (u) => u.email },
      { label: "Role", sort: (u) => u.role, cell: (u) => <select aria-label={"Role for " + u.name} value={u.role} disabled={u.name === me} onChange={(e) => { change((d) => { d.users.find((x) => x.id === u.id)!.role = e.target.value as Role; }); toast("Role changed"); }}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select> },
      { label: "Status", cell: (u) => <Pill>{u.active ? "active" : "disabled"}</Pill> },
      { label: "Actions", actions: true, cell: (u) => u.name !== me && <button className="a2-link" onClick={() => change((d) => { const x = d.users.find((y) => y.id === u.id)!; x.active = !x.active; })}>{u.active ? <><UserX size={13} aria-hidden />Disable</> : <><UserCheck size={13} aria-hidden />Enable</>}</button> },
    ]} />
    <h2 className="a2-sub">What each role can do</h2>
    <DataTable rows={ACCESS.map((r) => ({ id: r[0], cells: r }))} empty="" columns={["Area", ...ROLES].map((label, i) => ({ label, cell: (row: { cells: string[] }) => row.cells[i] }))} />
    {adding && <Modal title="Add user" close={() => setAdding(false)}>
      <form className="a2-form" onSubmit={(e) => { const v = values(e); change((d) => { d.users.push({ id: newId("u"), name: v.name, email: v.email, role: v.role as Role, active: true }); }); setAdding(false); toast("User added"); }}>
        <label>Name<input name="name" required /></label>
        <label>Email<input type="email" name="email" required /></label>
        <label>Role<select name="role" defaultValue="Recruiter">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
        <button className="a2-btn a2-btn--main">Add user</button>
      </form>
    </Modal>}
  </>;
}
