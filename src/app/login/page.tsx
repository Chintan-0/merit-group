import { CandidatePage } from "@/components/CandidateAuth";
import { PageShell } from "@/components/PageShell";
import { CANDIDATE_ACCOUNTS } from "@/lib/backend";
import { LoginJourney } from "@/components/Journey";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Sign in | Merit Group Inc.", "Sign in to your Merit Group account.", "/login/");

export default function Page() {
  // the designed demo screen stays until candidate accounts are switched on
  return CANDIDATE_ACCOUNTS ? <PageShell page="login"><CandidatePage mode="signin" /></PageShell> : <LoginJourney />;
}
