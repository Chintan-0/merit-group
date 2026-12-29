"use client";

// Team members, and a small settings page. Roles are shown here; nothing enforces them yet.
import { Plus } from "lucide-react";
import { Avatar, Badge, Head, Menu, Table, useStore, Facts } from "../ui";
import { ROLE_NAMES, useSession } from "../api/session";

const ACCESS: Record<string, string> = { "Super admin": "Everything, including the team", Recruiter: "Jobs, candidates, interviews and offers", Interviewer: "Their own interviews and feedback" };

export function Team() {
  const { db, change, show, confirm } = useStore();
  const toggle = (id: string) => change((d) => { const u = d.users.find((x) => x.id === id)!; u.active = !u.active; }, "Updated");
  return <>
    <Head title="Team" note="Who can use this workspace. Permissions are a design only for now.">
      <button className="a5-btn a5-btn--main" onClick={() => show({ kind: "member" })}><Plus size={15} aria-hidden />Invite member</button>
    </Head>
    <Table rows={db.users} empty="No team members." columns={[
      { label: "Name", cell: (u) => <span className="a5-who"><Avatar name={u.name} /><span><b>{u.name}</b><small>{u.email}</small></span></span> },
      { label: "Role", cell: (u) => u.role },
      { label: "Access", cell: (u) => ACCESS[u.role] },
      { label: "Status", narrow: true, cell: (u) => <Badge>{u.active ? "Active" : "Disabled"}</Badge> },
      { label: "Actions", narrow: true, cell: (u) => u.name === "Alex Morgan" ? <span className="a5-muted">You</span> : <Menu label={"Actions for " + u.name} actions={[u.active
        ? { label: "Deactivate", danger: true, run: () => confirm("Deactivate " + u.name + "?", "Deactivate", () => toggle(u.id)) }
        : { label: "Activate", run: () => toggle(u.id) }]} /> },
    ]} />
  </>;
}

export function Settings() {
  const { toast } = useStore();
  const { live, me } = useSession();
  if (live) return <>
    <Head title="Settings" note="Your sign-in details." />
    <div className="a5-box a5-profile"><Facts rows={[["Name", me.name], ["Email", me.email], ["Role", ROLE_NAMES[me.role]]]} /><p className="a5-muted">To change your password, sign out and use Forgot password. Notification choices come in a later phase.</p></div>
  </>;
  return <>
    <Head title="Settings" note="Your details and what you are told about." />
    <form className="a5-box a5-form a5-profile" onSubmit={(e) => { e.preventDefault(); toast("Saved for this demo only"); }}>
      <div className="a5-two"><label>Name<input defaultValue="Alex Morgan" /></label><label>Email<input type="email" defaultValue="alex@example.com" /></label></div>
      <h4>Notify me about</h4>
      {["New applications", "Interview reminders", "Feedback that is due", "Employer inquiries"].map((n) => <label className="a5-check" key={n}><input type="checkbox" defaultChecked />{n}</label>)}
      <div><button className="a5-btn a5-btn--main">Save</button></div>
    </form>
  </>;
}
