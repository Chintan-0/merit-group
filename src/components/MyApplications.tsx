"use client";

// A signed-in candidate's own applications.
import Link from "next/link";
import { useEffect, useState } from "react";
import { CandidateAuth } from "@/components/CandidateAuth";
import { signOut, token, useCandidate } from "@/lib/candidate";
import "@/styles/apply.css";
import "@/styles/candidate-pages.css";

type Row = { reference: string; job: string; location: string; applied: string; status: string; interview: { round: string; when: string } | null };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function MyApplications() {
  const candidate = useCandidate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!candidate?.email) return;
    let active = true;
    setFailed(""); setRows(null);
    (async () => {
      const res = await fetch("/api/me/applications", { headers: { Authorization: "Bearer " + (await token()) } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (active) setRows(data.applications);
    })().catch(() => { if (active) setFailed("Your applications could not be loaded."); });
    return () => { active = false; };
  }, [candidate?.email, tries]);

  return (
    <section className="band band--paper">
      <div className="wrap own">
        <h1>My applications</h1>
        {candidate === undefined ? <p className="muted" role="status">Loading…</p>
          : !candidate ? <><p className="muted">Sign in to see the roles you applied for.</p><CandidateAuth mode="signin" back="/account/" /></>
          : (
            <>
              <p className="muted">{candidate.email} · <button type="button" className="ap__back" onClick={() => void signOut()}>Sign out</button></p>
              {failed ? <p className="ap__failed" role="alert">{failed} <button type="button" className="ap__back" onClick={() => setTries(tries + 1)}>Try again</button></p>
                : !rows ? <p className="muted" role="status">Loading your applications…</p>
                : !rows.length ? <><p>You have not applied for a role yet.</p><Link className="btn" href="/careers">Browse open roles</Link></>
                : (
                  <ul className="own__list">
                    {rows.map((r) => (
                      <li key={r.reference}>
                        <div>
                          <h3>{r.job}</h3>
                          <p className="muted">{r.location} · Applied {day(r.applied)}</p>
                          {r.interview && <p>{r.interview.round}: {new Date(r.interview.when).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}. We will send you the joining details.</p>}
                          <p className="own__ref">ID {r.reference}</p>
                        </div>
                        <span className="own__status">{r.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
            </>
          )}
      </div>
    </section>
  );
}
