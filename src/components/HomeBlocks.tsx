"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Arrow } from "./Arrow";

/* The two kinds of visitor, side by side under the title section. */
export function Audiences() {
  return (
    <section className="band aud" aria-label="Employers and candidates">
      <div className="wrap aud__grid">
        <article className="aud__card aud__card--emp rv">
          <h2>For Employers</h2>
          <p>Find talent, explore staffing services and submit your hiring requirements.</p>
          <div className="row">
            <Link className="btn" href="/profile?role=employer">Hire talent <Arrow /></Link>
            <Link className="aud__more" href="/employers">How we help employers</Link>
          </div>
        </article>
        <article className="aud__card rv">
          <h2>For Candidates</h2>
          <p>Discover jobs, apply and track your recruitment progress.</p>
          <div className="row">
            <Link className="btn" href="/careers">Find a job <Arrow /></Link>
            <Link className="aud__more" href="/candidates">How we help candidates</Link>
          </div>
        </article>
      </div>
    </section>
  );
}

/* Three newest sample vacancies: the newest large, two beside it. No scroll-in effect: they arrive after the page has loaded. */
export function FeaturedJobs() {
  const data = useStore();
  const [first, ...rest] = data?.jobs.filter((j) => j.open).sort((a, b) => a.days - b.days).slice(0, 3) ?? [];
  return (
    <section className="band feat" aria-labelledby="feat-h">
      <div className="wrap">
        <p className="eyebrow">Featured jobs</p>
        <h2 id="feat-h">Roles to explore.</h2>
        <p className="feat__lead">Sample vacancies for the demo. They are not confirmed openings.</p>
        {first && (
          <div className={`feat__spot${rest.length ? "" : " feat__spot--one"}`}>
            <article className="feat__main">
              <span className="feat__tag">Newest role</span>
              <h3>{first.title}</h3>
              <div className="meta">
                <span>{first.location}</span>
                <span>{first.type}</span>
                <span>{first.mode}</span>
              </div>
              <p>{first.desc}</p>
              <Link className="btn" href={`/careers?industry=${first.industry}`} aria-label={`View roles like ${first.title}`}>View role <Arrow /></Link>
            </article>
            {rest.length > 0 && (
              <div className="feat__stack">
                {rest.map((j) => (
                  <article key={j.id} className="job">
                    <h3>{j.title}</h3>
                    <div className="meta">
                      <span>{j.location}</span>
                      <span>{j.type}</span>
                      <span>{j.mode}</span>
                    </div>
                    <p>{j.desc}</p>
                    <Link className="feat__go" href={`/careers?industry=${j.industry}`} aria-label={`View roles like ${j.title}`}>View role <Arrow /></Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="row">
          <Link className="btn btn--ghost" href="/careers">View all jobs</Link>
        </div>
      </div>
    </section>
  );
}
