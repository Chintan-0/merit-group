"use client";

// The real team list, used when signed in. The server checks every change again.
import { Plus } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { ROLE_NAMES, useSession } from "../api/session";
import { Avatar, Badge, Dialog, Head, Menu, Table, useStore } from "../ui";
import { Select } from "../controls";
import { Busy, Skeleton } from "../loaders";

type Person = { id: string; name: string; email: string; role: string; active: boolean };

export function LiveTeam() {
  const { api, me } = useSession();
  const { toast, confirm } = useStore();
  const [team, setTeam] = useState<Person[] | null>(null);
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [inviteError, setInviteError] = useState("");

  const load = useCallback(() => {
    setError("");
    api<{ team: Person[] }>("team").then((r) => setTeam(r.team)).catch((e: Error) => setError(e.message));
  }, [api]);
  useEffect(load, [load]);

  const [saving, setSaving] = useState(false);
  const update = (id: string, change: object) => {
    setSaving(true);
    return api<{ warning?: string }>("team/" + id, "PATCH", change)
      .then((r) => { toast(r.warning ?? "Updated"); load(); })
      .catch((e: Error) => toast(e.message, true))
      .finally(() => setSaving(false));
  };

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setInviteError("");
    try { await api("team", "POST", form); setInviting(false); toast("Invite sent"); load(); }
    catch (e) { setInviteError((e as Error).message); }
    setBusy(false);
  };

  return <>
    <Head title="Team" note="Who can use this workspace.">
      <button className="a5-btn a5-btn--main" onClick={() => { setInviteError(""); setInviting(true); }}><Plus size={15} aria-hidden />Invite member</button>
    </Head>
    {error && <p className="a5-error" role="alert">{error} <button className="a5-btn" onClick={load}>Try again</button></p>}
    {!team && !error && <Skeleton view="team" label="Loading the team…" />}
    <Busy label={saving ? "Saving…" : ""} />
    {team && <Table rows={team} empty="No team members." columns={[
      { label: "Name", cell: (u) => <span className="a5-who"><Avatar name={u.name} /><span><b>{u.name}</b><small>{u.email}</small></span></span> },
      { label: "Role", cell: (u) => ROLE_NAMES[u.role] },
      { label: "Status", narrow: true, cell: (u) => <Badge>{u.active ? "Active" : "Disabled"}</Badge> },
      { label: "Actions", narrow: true, cell: (u) => u.id === me.id ? <span className="a5-muted">You</span> : <Menu label={"Actions for " + u.name} actions={[
        ...Object.entries(ROLE_NAMES).filter(([role]) => role !== u.role).map(([role, label]) => ({ label: "Make " + label.toLowerCase(), run: () => { update(u.id, { role }); } })),
        u.active
          ? { label: "Deactivate", danger: true, run: () => confirm("Deactivate " + u.name + "?", "Deactivate", () => { update(u.id, { active: false }); }) }
          : { label: "Activate", run: () => { update(u.id, { active: true }); } },
      ]} /> },
    ]} />}
    {inviting && <Dialog title="Invite member" onClose={() => setInviting(false)}>
      <form className="a5-form" onSubmit={invite}>
        <label>Name<input name="name" maxLength={120} required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Role<Select name="role" defaultValue="recruiter">{Object.entries(ROLE_NAMES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></label>
        {inviteError && <p className="a5-error" role="alert">{inviteError}</p>}
        <div className="a5-row a5-row--end"><button type="button" className="a5-btn" onClick={() => setInviting(false)}>Cancel</button><button className="a5-btn a5-btn--main" disabled={busy}>{busy ? "Sending…" : "Send invite"}</button></div>
      </form>
    </Dialog>}
  </>;
}
