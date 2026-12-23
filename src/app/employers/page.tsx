import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";
import { Process, WhyMerit } from "@/components/Blocks";

export const metadata = pageMeta("For Employers | Merit Group Inc.", "Build your workforce with confidence.", "/employers/");

export default function Page() {
  return (
    <PageShell page="services">
      <section className="pagehead">
        <div className="wrap">
          <p className="eyebrow eyebrow--teal">For employers</p>
          <h1>Build Your Workforce with Confidence</h1>
          <p className="lead">Finding the right talent is essential to achieving business success. At Merit Group Inc., we help organizations connect with professionals across Information Technology, Non-IT, Agriculture and Biomedical industries. Whether you are expanding your team or hiring specialized professionals, our recruitment approach is designed around your business objectives.</p>
          <div className="row">
            <Link className="btn" href="/profile?role=employer">Submit Hiring Requirements</Link>
            <Link className="btn btn--light" href="/contact">Contact us</Link>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          <h2 className="rv">What we do for employers</h2>
          <ul className="checks">
            <li className="rv">Sourcing</li>
            <li className="rv">Screening</li>
            <li className="rv">Shortlisting</li>
            <li className="rv">Permanent recruitment</li>
            <li className="rv">Contract recruitment</li>
            <li className="rv">Interview coordination</li>
            <li className="rv">Recruitment partnerships</li>
          </ul>
        </div>
      </section>
      <Process />
      <WhyMerit />
      <section className="band cta">
        <div className="wrap">
          <h2 className="big rv">Tell us who you need.</h2>
          <div className="row rv">
            <Link className="btn" href="/profile?role=employer">Submit Hiring Requirements</Link>
            <Link className="btn btn--light" href="/contact">Contact us</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
