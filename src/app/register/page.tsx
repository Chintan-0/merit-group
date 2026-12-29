import { CandidatePage } from "@/components/CandidateAuth";
import { PageShell } from "@/components/PageShell";
import { CANDIDATE_ACCOUNTS } from "@/lib/backend";
import { RegisterJourney } from "@/components/Journey";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Create account | Merit Group Inc.", "Create your Merit Group account.", "/register/");

export default function Page() {
  // the designed demo screen stays until candidate accounts are switched on
  return CANDIDATE_ACCOUNTS ? <PageShell page="register"><CandidatePage mode="register" /></PageShell> : <RegisterJourney />;
}
