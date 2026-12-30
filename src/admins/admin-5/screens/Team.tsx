"use client";

// Team members, and a small settings page. Roles are shown here; nothing enforces them yet.
import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Avatar, Badge, Head, Menu, Table, useStore, Facts } from "../ui";
import { Field, ROLE_NAMES, useSession } from "../api/session";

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

function Password() {
  const { toast } = useStore();
  const { changePassword, emailReset } = useSession();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "mail">("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const [current, next, confirm] = ["current", "password", "confirm"].map((n) => String(data.get(n)));
    const found: Record<string, string> = {};
    if (!current) found.current = "Enter your current password.";
    if (next.length < 10) found.password = "Use at least 10 characters.";
    else if (next === current) found.password = "Choose a password you are not using now.";
    if (confirm !== next) found.confirm = "The two passwords do not match.";
    setErrors(found); setFailed("");
    const first = Object.keys(found)[0];
    if (first) return form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    setBusy("save");
    try { await changePassword(current, next); form.reset(); toast("Password changed"); }
    catch (e) { setFailed((e as Error).message); }
    setBusy("");
  }
  async function mail() {
    setFailed(""); setBusy("mail");
    try { await emailReset(); toast("Reset link sent to your email"); }
    catch (e) { setFailed((e as Error).message); }
    setBusy("");
  }
  const field = (name: string) => ({ name, type: "password", error: errors[name], onInput: () => { if (errors[name]) setErrors({ ...errors, [name]: "" }); } });

  return <form className="a5-box a5-profile a5-pass" noValidate method="post" onSubmit={save}>
    <h2>Password</h2>
    {failed && <p className="a5-error" role="alert">{failed}</p>}
    <Field {...field("current")} label="Current password" autoComplete="current-password" />
    <div className="a5-two">
      <Field {...field("password")} label="New password" autoComplete="new-password" />
      <Field {...field("confirm")} label="Repeat new password" autoComplete="new-password" />
    </div>
    <div className="a5-pass__foot">
      <button className="a5-btn a5-btn--main" disabled={busy !== ""}>{busy === "save" ? "Saving…" : "Change password"}</button>
      <button type="button" className="a5-textlink a5-textlink--center" disabled={busy !== ""} onClick={mail}>{busy === "mail" ? "Sending…" : "Forgot it? Email me a reset link"}</button>
    </div>
  </form>;
}

export function Settings() {
  const { toast } = useStore();
  const { live, me } = useSession();
  if (live) return <>
    <Head title="Settings" note="Your sign-in details." />
    <div className="a5-box a5-profile"><Facts rows={[["Name", me.name], ["Email", me.email], ["Role", ROLE_NAMES[me.role]]]} /><p className="a5-muted">Notification choices come in a later phase.</p></div>
    <Password />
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
