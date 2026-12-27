"use client";

import { type Industry } from "@/lib/store";
import { useJobs } from "@/lib/useJobs";
import { CONNECTED } from "@/lib/backend";

export function IndustryJobs({ industry }: { industry: Industry }) {
  const { jobs, error } = useJobs();
  const list = jobs?.filter((j) => j.open && j.industry === industry).slice(0, 4) ?? [];
  return (
    <div className="jobs">
      {list.map((j) => (
        <article key={j.id} className="job">
          <h3>{j.title}</h3>
          <div className="meta">
            <span>📍 {j.location}</span>
            <span>{j.type}</span>
            <span>{j.exp}</span>
          </div>
          <p>{j.desc}</p>
        </article>
      ))}
      {error && <p role="alert">{error}</p>}
      {jobs && !list.length && <p className="muted">No {CONNECTED ? "" : "sample "}roles are open in this industry right now.</p>}
    </div>
  );
}
