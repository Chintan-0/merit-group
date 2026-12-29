"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CONNECTED } from "@/lib/backend";
import { actions, type Data, type Industry, type Job, JOB_INDUSTRIES, JOB_TYPES, LEVELS, useStore, WORK_MODES } from "@/lib/store";
import { toast } from "@/lib/toast";
import { Arrow } from "./Arrow";
import { Drawer } from "./Drawer";
import { Select } from "./Select";
import { useJobs } from "@/lib/useJobs";

const industryKeys = Object.keys(JOB_INDUSTRIES) as Industry[];
type Key = "industry" | "type" | "mode" | "level";
const GROUPS: { key: Key; title: string; values: readonly string[]; label: (v: string) => string }[] = [
  { key: "industry", title: "Industry", values: industryKeys, label: (v) => JOB_INDUSTRIES[v as Industry][0] },
  { key: "type", title: "Job type", values: JOB_TYPES, label: (v) => v },
  { key: "mode", title: "Work mode", values: WORK_MODES, label: (v) => v },
  { key: "level", title: "Experience level", values: LEVELS, label: (v) => v },
];

type Filters = { q: string; loc: string; saved: boolean } & Record<Key, string[]>;
const NONE: Filters = { q: "", loc: "", saved: false, industry: [], type: [], mode: [], level: [] };
type Open = { id: string; mode: "details" | "apply" | "done"; applicant?: string } | null;

const age = (d: number) => (d === 0 ? "Posted today" : d === 1 ? "Posted yesterday" : `Posted ${d} days ago`);

function matches(j: Job, f: Filters, saved: string[], skip?: Key) {
  const q = f.q.trim().toLowerCase();
  if (q && !`${j.title} ${j.skills.join(" ")} ${j.desc}`.toLowerCase().includes(q)) return false;
  if (f.loc && j.location !== f.loc) return false;
  if (f.saved && !saved.includes(j.id)) return false;
  return GROUPS.every((g) => g.key === skip || !f[g.key].length || f[g.key].includes(j[g.key]));
}

export function Careers() {
  const data = useStore();
  const remote = useJobs();
  const [f, setF] = useState<Filters>(NONE);
  const [sort, setSort] = useState("new");
  const [shown, setShown] = useState(6);
  const [panel, setPanel] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const count = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const industry = params.get("industry") ?? "";
    // the address is only known in the browser, after the static page has loaded
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setF((s) => ({ ...s, q: params.get("q")?.trim() ?? "", industry: industry in JOB_INDUSTRIES ? [industry] : [] }));
  }, []);

  const change = (patch: Partial<Filters>) => {
    setShown(6);
    setF((s) => ({ ...s, ...patch }));
  };
  const jobs = remote.jobs?.filter((j) => j.open) ?? [];
  const saved = data?.saved ?? [];
  const minExp = (j: Job) => parseInt(j.exp, 10) || 0;
  const list = jobs
    .filter((j) => matches(j, f, saved))
    .sort(sort === "az" ? (a, b) => a.title.localeCompare(b.title) : sort === "exp" ? (a, b) => minExp(a) - minExp(b) : (a, b) => a.days - b.days);
  const locations = [...new Set(jobs.map((j) => j.location))].sort();
  const chips: { key: Key | "q" | "loc"; value: string; text: string }[] = [
    ...(f.q ? [{ key: "q" as const, value: "", text: `“${f.q}”` }] : []),
    ...(f.loc ? [{ key: "loc" as const, value: "", text: f.loc }] : []),
    ...GROUPS.flatMap((g) => f[g.key].map((v) => ({ key: g.key, value: v, text: g.label(v) }))),
  ];

  return (
    <>
      <section className="pagehead pagehead--search">
        <div className="wrap">
          <p className="eyebrow eyebrow--teal">Careers</p>
          <h1>Find your next role</h1>
          <p className="lead">{CONNECTED ? "Explore current opportunities across our industries." : "Sample vacancies that show how searching and applying work. They are not confirmed openings."}</p>
          <form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              count.current?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          >
            <label><span>Keyword</span><input type="search" placeholder="Job title or skill" value={f.q} onChange={(e) => change({ q: e.target.value })} /></label>
            <label><span>Location</span>
              <Select label="Location" value={f.loc} onChange={(loc) => change({ loc })} options={[{ value: "", label: "All locations" }, ...locations]} />
            </label>
            <button className="btn" type="submit">Search jobs</button>
          </form>
          <div className="quick" role="group" aria-label="Browse by industry">
            {[["", "All industries"], ...industryKeys.map((k) => [k, JOB_INDUSTRIES[k][0]])].map(([key, text]) => (
              <button
                key={key}
                type="button"
                aria-pressed={key ? f.industry.length === 1 && f.industry[0] === key : !f.industry.length}
                onClick={() => change({ industry: key ? [key] : [] })}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="band band--tight band--paper">
        <div className="wrap finder">
          <aside className={panel ? "filt open" : "filt"} id="filt" aria-label="Filters">
            <div className="filt__head">
              <h2>Filters</h2>
              <button type="button" className="link" onClick={() => change(NONE)}>Clear all</button>
            </div>
            <div id="groups">
              {GROUPS.map((g) => (
                <fieldset key={g.key}>
                  <legend>{g.title}</legend>
                  {g.values.map((v) => {
                    const n = jobs.filter((j) => matches(j, f, saved, g.key) && j[g.key] === v).length;
                    const on = f[g.key].includes(v);
                    return (
                      <label key={v} className={n || on ? "" : "zero"}>
                        <input type="checkbox" checked={on} onChange={() => change({ [g.key]: on ? f[g.key].filter((x) => x !== v) : [...f[g.key], v] })} />
                        {g.label(v)}
                        <small>{n}</small>
                      </label>
                    );
                  })}
                </fieldset>
              ))}
            </div>
          </aside>
          <div className="results">
            <div className="toolbar">
              <p id="count" ref={count} role="status" aria-live="polite">
                {remote.error || (remote.jobs ? `${list.length} ${list.length === 1 ? "role" : "roles"} ${f.saved ? "saved" : "found"}` : "Loading roles…")}
              </p>
              <button type="button" className="tbtn tbtn--filters" aria-expanded={panel} aria-controls="filt" onClick={() => setPanel(!panel)}>
                Filters{chips.length ? ` (${chips.length})` : ""}
              </button>
              <button type="button" className="tbtn" id="saved" aria-pressed={f.saved} onClick={() => change({ saved: !f.saved })}>
                Saved jobs ({saved.length})
              </button>
              <label className="sort">Sort
                <Select
                  label="Sort"
                  value={sort}
                  onChange={setSort}
                  options={[{ value: "new", label: "Newest first" }, { value: "az", label: "Title A to Z" }, { value: "exp", label: "Least experience first" }]}
                />
              </label>
            </div>
            <div className="chips">
              {chips.map((c) => (
                <button
                  key={c.key + c.value}
                  type="button"
                  aria-label={`Remove filter ${c.text}`}
                  onClick={() => change(c.key === "q" ? { q: "" } : c.key === "loc" ? { loc: "" } : { [c.key]: f[c.key].filter((v) => v !== c.value) })}
                >
                  {c.text} ×
                </button>
              ))}
            </div>
            <div className="jobs">
              {list.slice(0, shown).map((j) => {
                const isSaved = saved.includes(j.id);
                return (
                  <article key={j.id} className="job" style={{ "--c": JOB_INDUSTRIES[j.industry][1] } as React.CSSProperties}>
                    <div className="job__top">
                      <div>
                        <h3>
                          <button type="button" onClick={() => setOpen({ id: j.id, mode: "details" })}>{j.title}</button>
                          {j.days <= 2 && <span className="new">New</span>}
                        </h3>
                        <div className="meta"><span>📍 {j.location}</span><span>{j.type}</span><span>{j.mode}</span><span>{j.exp}</span><span>{j.openings ?? 1} opening{(j.openings ?? 1) === 1 ? "" : "s"}</span></div>
                      </div>
                      <button
                        type="button"
                        className="save"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? "Remove from saved" : "Save job"}
                        onClick={() => toast(actions.toggleSaved(j.id) ? "Job saved." : "Removed from saved jobs.")}
                      >
                        {isSaved ? "★" : "☆"}
                      </button>
                    </div>
                    <p>{j.desc}</p>
                    <div className="job__foot">
                      {j.skills.map((k) => <span key={k} className="tag">{k}</span>)}
                      <small>{age(j.days)}</small>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen({ id: j.id, mode: "details" })}>Details</button>
                      <button type="button" className="btn btn--sm" onClick={() => setOpen({ id: j.id, mode: "apply" })}>Apply now</button>
                    </div>
                  </article>
                );
              })}
              {remote.jobs && !list.length && (
                <div className="empty">
                  <h3>No roles match</h3>
                  <p className="muted">{f.saved ? "Tap the star on a role to save it here." : "Try removing a filter or searching for something else."}</p>
                  <button type="button" className="btn btn--sm" onClick={() => change(NONE)}>Clear all filters</button>
                </div>
              )}
            </div>
            <div className="more">
              <button type="button" className="btn btn--ghost" hidden={list.length <= shown} onClick={() => setShown(shown + 6)}>Show more roles</button>
            </div>
          </div>
        </div>
      </section>
      {data && remote.jobs && open && <JobPanel data={{ ...data, jobs }} open={open} setOpen={setOpen} />}
    </>
  );
}

function JobPanel({ data, open, setOpen }: { data: Data; open: NonNullable<Open>; setOpen: (o: Open) => void }) {
  const j = data.jobs.find((x) => x.id === open.id);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!j) return null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const file = values.get("resume") as File | null;
    const message = !name ? "Enter your full name."
      : !/^\S+@\S+\.\S+$/.test(email) ? "Enter a valid email address."
      : !file?.name ? "Choose your resume file."
      : !/\.(pdf|docx?)$/i.test(file.name) ? "The resume must be a PDF, DOC or DOCX file."
      : file.size > 4 * 1024 * 1024 ? "The resume must be 4 MB or smaller."
      : "";
    setError(message);
    if (message || !file || !j) return;
    if (!CONNECTED) {
      setOpen({ id: j.id, mode: "done", applicant: actions.apply(name, email, j.id, file.name).id });
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/jobs/" + j.id + "/applications", { method: "POST", body: values });
      const result = await response.json() as { reference?: string; error?: string };
      if (!response.ok || !result.reference) throw new Error(result.error || "Unable to submit application.");
      setOpen({ id: j.id, mode: "done", applicant: result.reference });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit application.");
    } finally { setBusy(false); }
  }

  return (
    <Drawer label="Job" onClose={() => setOpen(null)}>
      {open.mode === "details" && (
        <div>
          <span className="pill" style={{ "--s": JOB_INDUSTRIES[j.industry][1] } as React.CSSProperties}>{JOB_INDUSTRIES[j.industry][0]}</span>
          <h2 style={{ marginTop: 14 }}>{j.title}</h2>
          <dl className="facts">
            {[["Location", j.location], ["Job type", j.type], ["Work mode", j.mode], ["Openings", String(j.openings ?? 1)], ["Experience", `${j.exp} · ${j.level} level`]].map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <h3>About the role</h3>
          <p>{j.desc}</p>
          {j.skills.length > 0 && (
            <>
              <h3>Skills</h3>
              <p>{j.skills.map((k) => <span key={k}><span className="tag">{k}</span> </span>)}</p>
            </>
          )}
          <button type="button" className="btn btn--block" onClick={() => setOpen({ id: j.id, mode: "apply" })}>Apply for this role</button>
          {!CONNECTED && <p className="note">Sample vacancy, shown to demonstrate the application flow.</p>}
        </div>
      )}
      {open.mode === "apply" && (
        <>
          <h2>Apply: {j.title}</h2>
          <p className="muted" style={{ marginBottom: 18 }}>{j.location} · {j.type}</p>
          <form id="apply" noValidate onSubmit={submit}>
            <button type="button" className="link" onClick={() => setOpen({ id: j.id, mode: "details" })}>← Back to job details</button>
            <label>Full name<input name="name" autoComplete="name" required /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
            <label>Resume<span className="drop"><input name="resume" type="file" accept=".pdf,.doc,.docx" required /><small>PDF, DOC or DOCX, up to 4 MB</small></span></label>
            {CONNECTED && <label><input name="consent" type="checkbox" value="true" required /> I consent to the processing of my application and resume for recruitment purposes.</label>}
            {CONNECTED && <p className="note">See how your details are used in the <Link href="/privacy">Privacy Policy</Link>.</p>}
            <p className="err" role="alert">{error}</p>
            <button className="btn btn--block" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit application"}</button>
            {!CONNECTED && <p className="note">Demo: your details stay in this browser. The file itself is not read or uploaded.</p>}
          </form>
        </>
      )}
      {open.mode === "done" && (
        <div className="done">
          <span>✓</span>
          <h3>Application submitted</h3>
          <p>Your application ID is <b>{open.applicant}</b>.</p>
          {CONNECTED
            ? <button className="btn" type="button" onClick={() => setOpen(null)}>Close <Arrow /></button>
            : <Link className="btn" href="/portal">Track it in the portal <Arrow /></Link>}
        </div>
      )}
    </Drawer>
  );
}
