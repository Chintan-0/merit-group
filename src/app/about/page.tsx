import Link from "next/link";
import { asset } from "@/lib/site";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";
import { Team } from "@/components/Team";

export const metadata = pageMeta("About | Merit Group Inc.", "A multi-industry staffing partner.", "/about/");

export default function Page() {
  return (
    <PageShell page="about">
<section className={"pagehead"}>
<div className={"wrap"}>
<p className={"eyebrow eyebrow--teal"}>
{"About Merit Group"}
</p>
<h1>
{"The right connection can change everything."}
</h1>
<p className={"lead"}>
{"Merit Group Inc. is a multi-industry staffing partner for technology, professional services, agriculture and life sciences."}
</p>
</div>
</section>
<section className={"o2"} id={"about"} aria-labelledby={"about-h"}>
<div className={"wrap ab"}>
{" "}
<div className={"ab__copy rv"}>
{" "}
<p className={"eyebrow"}>
{"About Merit Group Inc."}
</p>
{" "}
<h2 id={"about-h"}>
{"Where talent meets opportunity."}
</h2>
{" "}
<p className={"lead"}>
{"Merit Group Inc. is a multi-industry staffing and workforce solutions company committed to bridging the gap between exceptional talent and evolving business needs."}
</p>
{" "}
<ul className={"ab__list"}>
<li>
<span className={"ab__ic"} aria-hidden={"true"}>
<svg viewBox={"0 0 16 16"} width={14} height={14}>
<path d={"m3 8.5 3.2 3L13 4.5"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"} strokeLinejoin={"round"} />
</svg>
</span>
{"Industry-focused recruitment"}
</li>
<li>
<span className={"ab__ic"} aria-hidden={"true"}>
<svg viewBox={"0 0 16 16"} width={14} height={14}>
<path d={"m3 8.5 3.2 3L13 4.5"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"} strokeLinejoin={"round"} />
</svg>
</span>
{"Strategic talent acquisition"}
</li>
<li>
<span className={"ab__ic"} aria-hidden={"true"}>
<svg viewBox={"0 0 16 16"} width={14} height={14}>
<path d={"m3 8.5 3.2 3L13 4.5"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"} strokeLinejoin={"round"} />
</svg>
</span>
{"Personalized workforce solutions"}
</li>
<li>
<span className={"ab__ic"} aria-hidden={"true"}>
<svg viewBox={"0 0 16 16"} width={14} height={14}>
<path d={"m3 8.5 3.2 3L13 4.5"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"} strokeLinejoin={"round"} />
</svg>
</span>
{"Professional collaboration"}
</li>
<li>
<span className={"ab__ic"} aria-hidden={"true"}>
<svg viewBox={"0 0 16 16"} width={14} height={14}>
<path d={"m3 8.5 3.2 3L13 4.5"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"} strokeLinejoin={"round"} />
</svg>
</span>
{"Long-term relationships"}
</li>
</ul>
{" "}
<div className={"row"}>
<Link className={"btn"} href="/industries">
{"See our industries"}
</Link>
<Link className={"btn btn--ghost"} href="/contact">
{"Talk to our team"}
</Link>
</div>
{" "}
</div>
{" "}
<div className={"ab__media rv"}>
{" "}
<div className={"ab__photo"}>
<img src={asset("/assets/img/about-team.webp")} alt={"A smiling team gathered around a laptop in a bright office"} width={1600} height={900} loading={"lazy"} />
</div>
{" "}
<dl className={"ab__facts"}>
<div>
<dt>
{"4"}
</dt>
<dd>
{"Industries served"}
</dd>
</div>
<div>
<dt>
{"10"}
</dt>
<dd>
{"Services offered"}
</dd>
</div>
</dl>
{" "}
</div>
{" "}
</div>
</section>
<section className="band">
<div className="wrap doc rv">
<h2>About us</h2>
<p>Successful recruitment goes beyond matching qualifications with job descriptions. It requires an understanding of people, organizational culture, industry requirements and long-term business objectives. Our approach is built on professionalism, transparency, collaboration and a commitment to delivering value to employers and professionals.</p>
</div>
</section>
<section className="band band--navy">
<div className="wrap">
<div className="mv">
<article className="glass rv">
<h2>Our mission</h2>
<p>To connect talented professionals with meaningful opportunities and empower organizations through reliable, personalized and industry-focused workforce solutions.</p>
</article>
<article className="glass rv">
<h2>Our vision</h2>
<p>To become a globally recognized workforce solutions partner, distinguished by professionalism, integrity, innovation and excellence across diverse industries.</p>
</article>
</div>
<p className="eyebrow eyebrow--teal rv">Core values</p>
<ul className="vals rv">
<li>Integrity</li>
<li>Excellence</li>
<li>Innovation</li>
<li>Transparency</li>
<li>Collaboration</li>
<li>Accountability</li>
<li>Diversity</li>
<li>People first</li>
<li>Growth</li>
</ul>
</div>
</section>
<Team />
<section className={"band cta"}>
<div className={"wrap"}>
<h2 className={"big rv"}>
{"Build your team with us."}
</h2>
<div className={"row rv"}>
<Link className={"btn"} href="/contact">
{"Hire talent "}
<svg width={16} height={16} viewBox={"0 0 16 16"} aria-hidden={"true"}>
<path d={"M2 8h11M9 4l4 4-4 4"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"} strokeLinecap={"round"} strokeLinejoin={"round"} />
</svg>
</Link>
<Link className={"btn btn--light"} href="/careers">
{"Find a role"}
</Link>
</div>
</div>
</section>
    </PageShell>
  );
}
