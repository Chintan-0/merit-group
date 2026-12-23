import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Insights & Resources | Merit Group Inc.", "Practical guidance for job seekers and employers.", "/insights/");

export default function Page() {
  return (
    <PageShell page="about">
      <section className="pagehead">
        <div className="wrap">
          <p className="eyebrow eyebrow--teal">Insights &amp; Resources</p>
          <h1>Practical guidance for your next move.</h1>
          <p className="lead">Short notes for job seekers and employers.</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap doc">
          <h2>Writing your resume</h2>
          <p>Match your resume to the role: lead with the skills and experience the job description asks for.</p>
          <p>Show what you did and what changed because of it. Check dates, contact details and spelling before you send it.</p>
          <h2>Preparing for an interview</h2>
          <p>Read about the organization and the role, and prepare two or three examples from your own work.</p>
          <p>Have questions ready about the team, the work and the next steps.</p>
          <h2>Permanent, contract or contract-to-hire</h2>
          <p>Permanent staffing is long-term recruitment and direct employer hiring. Contract staffing is flexible, project-based support. Contract-to-hire lets both sides evaluate the fit before permanent employment.</p>
          <h2>Writing a hiring requirement</h2>
          <p>State the role, employment type, experience needed, location and the main duties. Separate what is essential from what is nice to have.</p>
        </div>
      </section>
      <section className="band cta">
        <div className="wrap">
          <h2 className="big rv">Ready to take the next step?</h2>
          <div className="row rv">
            <Link className="btn" href="/profile">Submit Your Resume</Link>
            <Link className="btn btn--light" href="/profile?role=employer">Submit Hiring Requirements</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
