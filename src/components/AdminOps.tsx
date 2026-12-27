"use client";

import { useEffect, useState } from "react";
import { JOB_INDUSTRIES } from "@/lib/store";
import { useJobs } from "@/lib/useJobs";

type Check = { state: "idle" | "checking" | "ok" | "error"; detail: string };
const initial: Check = { state: "idle", detail: "Not checked yet" };
const checkpoints = {
  website: { label: "Website", detail: "Next.js site", url: "/" },
  api: { label: "Backend API", detail: "/api/health/", url: "/api/health/" },
  database: { label: "Supabase PostgreSQL", detail: "Database connection", url: "/api/health/database/" },
} as const;
type Checkpoint = keyof typeof checkpoints;

export function AdminOps() {
  const [key, setKey] = useState("");
  // the key is kept for this tab only, and is only known in the browser
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setKey(sessionStorage.getItem("merit-admin-key") ?? ""); }, []);
  const { jobs: found, error } = useJobs(key);
  const jobs = key ? found : null;

  function open(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("key") ?? "").trim();
    sessionStorage.setItem("merit-admin-key", value);
    setKey(value);
  }
  const [checks, setChecks] = useState<Record<Checkpoint, Check>>({ website: initial, api: initial, database: initial });

  async function check(name: Checkpoint) {
    setChecks(old => ({ ...old, [name]: { state: "checking", detail: "Checking…" } }));
    try {
      const response = await fetch(checkpoints[name].url, { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const detail = name === "database" ? "Connected" : "Responding";
      setChecks(old => ({ ...old, [name]: { state: "ok", detail: `${detail} · ${new Date().toLocaleTimeString()}` } }));
    } catch {
      setChecks(old => ({ ...old, [name]: { state: "error", detail: "No response · " + new Date().toLocaleTimeString() } }));
    }
  }

  return <section className="app"><div className="wrap"><main className="ops">
    <header className="ops-head"><div><p className="eyebrow">MERIT GROUP · ADMIN</p><h1>Project operations</h1><p>Health checkpoints and roles currently published from the database.</p></div></header>
    <section className="ops-section"><div className="ops-section-head"><div><h2>Health checkpoints</h2><p>Check the website, backend API, and Supabase database connection.</p></div><button className="btn btn--sm" onClick={() => { (Object.keys(checkpoints) as Checkpoint[]).forEach(key => void check(key)); }}>Run checks</button></div>
      <div className="ops-health-grid">{(Object.keys(checkpoints) as Checkpoint[]).map(key => <article className="ops-health" key={key}><span className={"ops-health-dot ops-health-dot--" + checks[key].state} /><div><b>{checkpoints[key].label}</b><small>{checkpoints[key].detail}</small><p>{checks[key].detail}</p></div><button className="link" onClick={() => void check(key)}>Check</button></article>)}</div>
    </section>
    <section className="ops-section"><div className="ops-section-head"><div><h2>Roles and vacancies</h2><p>{!key ? "Enter the admin access key to see the roles." : jobs ? `${jobs.filter(job => job.open).length} open · synced from database` : error ? "Roles not loaded." : "Loading database roles…"}</p></div></div>
      <form className="ops-form" onSubmit={open}><label>Admin access key<input name="key" type="password" autoComplete="current-password" required /></label><button className="btn btn--sm" type="submit">Show roles</button></form>
      {error && <p className="ops-notice" role="alert">{error}</p>}
      <div className="scroll"><table className="tbl"><thead><tr><th>Role</th><th>Industry</th><th>Location</th><th>Openings</th><th>Status</th></tr></thead><tbody>
        {jobs?.map(job => <tr key={job.id}><td><b>{job.title}</b></td><td>{JOB_INDUSTRIES[job.industry]?.[0] ?? job.industry}</td><td>{job.location}</td><td>{job.openings ?? 1}</td><td>{job.status ?? (job.open ? "Open" : "Closed")}</td></tr>)}
      </tbody></table></div>
      {jobs && !jobs.length && <p className="ops-note">No roles are currently stored in the database. Roles saved only in the browser preview do not appear on the public careers page.</p>}
      <p className="ops-note">The admin panel and Careers page read the same database jobs. Only roles with Open status appear on Careers.</p>
    </section>
  </main></div></section>;
}
