import { Overview } from "@/components/Account";
import { MyApplications } from "@/components/MyApplications";
import { PageShell } from "@/components/PageShell";
import { CANDIDATE_ACCOUNTS } from "@/lib/backend";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("My account | Merit Group Inc.", "Your Merit Group account.", "/account/");

export default function Page() {
  // with real candidate accounts on, this is the candidate's own page; otherwise the demo one
  if (CANDIDATE_ACCOUNTS) return <PageShell page="login"><MyApplications /></PageShell>;
  return (
    <PageShell page="account" app>
      <Overview />
    </PageShell>
  );
}
