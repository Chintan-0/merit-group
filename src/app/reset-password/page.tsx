import { CandidateReset } from "@/components/CandidateAuth";
import { PageShell } from "@/components/PageShell";
import { CANDIDATE_ACCOUNTS } from "@/lib/backend";
import { ResetJourney } from "@/components/Journey";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Set a new password | Merit Group Inc.", "Choose a new password.", "/reset-password/");

export default function Page() {
  // the designed demo screen stays until candidate accounts are switched on
  return CANDIDATE_ACCOUNTS ? <PageShell page="reset-password"><CandidateReset /></PageShell> : <ResetJourney />;
}
