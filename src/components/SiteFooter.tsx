import Link from "next/link";
import { CONNECTED } from "@/lib/backend";
import { asset } from "@/lib/site";

export function SiteFooter() {
  return (
<footer className={"ftr"}>
{" "}
<div className={"wrap ftr__in"}>
{" "}
<div className={"ftr__brand"}>
<Link className={"logo"} href="/">
<img src={asset("/assets/logo/logo-footer.png")} alt={"Merit Group Inc., Excellence Across Industries"} width={680} height={509} />
</Link>
<p className={"ftr__line"}>
{"Connecting skilled people with the organizations that need them."}
</p>
<div className={"ftr__cta"}>
<Link className={"btn"} href="/contact">
{"Hire talent"}
</Link>
<Link className={"btn btn--light"} href="/careers">
{"Find a role"}
</Link>
</div>
</div>
{" "}
<nav aria-label={"Company"}>
<h2>
{"Company"}
</h2>
<Link href="/about">
{"About"}
</Link>
<Link href="/services">
{"Services"}
</Link>
<Link href="/how-it-works">
{"How it works"}
</Link>
<Link href="/insights">
{"Insights"}
</Link>
<Link href="/faq">
{"FAQ"}
</Link>
<Link href="/contact">
{"Contact"}
</Link>
</nav>
<nav aria-label={"Industries"}>
<h2>
{"Industries"}
</h2>
<Link href="/technology">
{"Information Technology"}
</Link>
<Link href="/professional">
{"Professional Services"}
</Link>
<Link href="/agriculture">
{"Agriculture & Agritech"}
</Link>
<Link href="/life-sciences">
{"Biomedical & Life Sciences"}
</Link>
</nav>
<nav aria-label={"Employers & candidates"}>
<h2>
{"Employers & candidates"}
</h2>
<Link href="/employers">
{"For Employers"}
</Link>
<Link href="/candidates">
{"For Candidates"}
</Link>
<Link href="/careers">
{"Careers"}
</Link>
<Link href="/portal">
{"Candidate portal"}
</Link>
</nav>
<nav aria-label={"Legal"}>
<h2>
{"Legal"}
</h2>
<Link href="/privacy">
{"Privacy Policy"}
</Link>
<Link href="/cookies">
{"Cookie Policy"}
</Link>
<Link href="/terms">
{"Terms of Use"}
</Link>
<Link href="/equal-opportunity">
{"Equal Opportunity"}
</Link>
<Link href="/security">
{"Security"}
</Link>
<Link href="/accessibility">
{"Accessibility"}
</Link>
<Link href="/credits">
{"Photo credits"}
</Link>
</nav>
{" "}
</div>
{" "}
<div className={"wrap ftr__bottom"}>
<p>
{"© 2026 Merit Group Inc. All rights reserved."}
</p>
<p className={"ftr__note"}>
{CONNECTED
? "Review build. Job applications and inquiries are sent to Merit Group and stored. The candidate portal is a demo with sample data."
: "Review build. Portal, recruiter workspace and emails are a browser-only demo with sample data: nothing is sent or stored on a server."}
</p>
</div>
{" "}
</footer>
  );
}
