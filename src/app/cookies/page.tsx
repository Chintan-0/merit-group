import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Cookie Policy | Merit Group Inc.", "Cookie policy draft.", "/cookies/");

export default function Page() {
  return (
    <PageShell page="privacy">
      <section className="pagehead">
        <div className="wrap">
          <p className="eyebrow eyebrow--teal">Legal</p>
          <h1>Cookie Policy</h1>
          <p className="lead">What this site stores in your browser.</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap doc">
          <p className="draft"><b>Draft for legal review.</b> Merit Group should have this reviewed before launch.</p>
          <h2>Cookies</h2>
          <p>This review build sets no advertising or analytics cookies.</p>
          <h2>Browser storage</h2>
          <p>The demo portal keeps sample applications and saved jobs in your own browser. Clearing your browser data removes them. The site also remembers, until you close the tab, that you have seen the opening animation.</p>
          <h2>Changes before launch</h2>
          <p>If analytics, sign-in or other cookies are added, this policy must list them and how to control them.</p>
          <p>See also the <Link href="/privacy">Privacy Policy</Link>.</p>
        </div>
      </section>
    </PageShell>
  );
}
