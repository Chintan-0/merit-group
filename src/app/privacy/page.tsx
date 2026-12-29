import { CONNECTED } from "@/lib/backend";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Privacy Policy | Merit Group Inc.", "Privacy policy draft.", "/privacy/");

export default function Page() {
  return (
    <PageShell page="privacy">
<section className={"pagehead"}>
<div className={"wrap"}>
<p className={"eyebrow eyebrow--teal"}>
{"Legal"}
</p>
<h1>
{"Privacy Policy"}
</h1>
<p className={"lead"}>
{"What happens to information you enter on this site."}
</p>
</div>
</section>
<section className={"band"}>
<div className={"wrap doc"}>
<p className={"draft"}>
<b>
{"Draft for legal review."}
</b>
{" This wording is a starting point and is not a final policy. Merit Group should have it reviewed before launch."}
</p>
{CONNECTED ? (
<>
<h2>What this site collects</h2>
<p>When you apply for a role: your name, email address, resume file and your consent, with the date you gave it.</p>
<p>When you send an inquiry: your name, company, email address, phone number if given, what you are looking for and your message.</p>
<h2>Why, and who sees it</h2>
<p>Merit Group uses these details to consider applications and to answer inquiries. They are stored on Merit Group&apos;s database and file storage, not only in your browser.</p>
<h2>How long it is kept</h2>
<p>A retention period is still being decided. You can ask for your details to be deleted.</p>
<h2>Demo areas</h2>
<p>The candidate portal and saved jobs stay in your own browser. The design previews of the recruiter workspace use made-up data.</p>
</>
) : (
<>
<h2>This review build</h2>
<p>Applications, job changes and saved jobs are kept in your own browser. They are not sent to Merit Group or stored on a server. Resume files are not read or uploaded.</p>
</>
)}
<h2>
{"Third parties"}
</h2>
<p>
{CONNECTED ? "The website is hosted by Vercel, and the database and resume files are held by Supabase. The hosting provider keeps standard server logs." : "The hosting provider keeps standard server logs."}
</p>
<h2>
{"The live site"}
</h2>
<p>
{"Before launch this policy must say what is collected, why, how long it is kept, who it is shared with, and how to ask for access or deletion, including rights under applicable US state privacy laws."}
</p>
<h2>
{"Contact"}
</h2>
<p>
{"Questions about privacy: [business email]."}
</p>
</div>
</section>
    </PageShell>
  );
}
