import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("For Candidates | Merit Group Inc.", "Your ambition. Your career. Your future.", "/candidates/");

export default function Page() {
  return (
    <PageShell page="careers">
      <section className="pagehead">
        <div className="wrap">
          <p className="eyebrow eyebrow--teal">For candidates</p>
          <h1>Your Ambition. Your Career. Your Future.</h1>
          <p className="lead">Every professional deserves the opportunity to build a meaningful career. We support individuals in exploring relevant professional opportunities across diverse industries, with an approach focused on skills, aspirations and professional goals.</p>
          <div className="row">
            <Link className="btn" href="/profile">Submit Your Resume</Link>
            <Link className="btn btn--light" href="/careers">Explore Opportunities</Link>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          <h2 className="rv">Career support</h2>
          <ul className="checks">
            <li className="rv">Resume development</li>
            <li className="rv">Career guidance</li>
            <li className="rv">Profile optimization</li>
            <li className="rv">Interview preparation</li>
            <li className="rv">Opportunity identification</li>
            <li className="rv">Recruitment network connections</li>
          </ul>
        </div>
      </section>
      <section className="band band--paper">
        <div className="wrap doc">
          <p>Sending your resume does not guarantee employment.</p>
        </div>
      </section>
      <section className="band cta">
        <div className="wrap">
          <h2 className="big rv">Take the next step.</h2>
          <div className="row rv">
            <Link className="btn" href="/profile">Submit Your Resume</Link>
            <Link className="btn btn--light" href="/careers">Explore Opportunities</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
