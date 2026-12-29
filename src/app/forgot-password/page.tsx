import { CandidatePage } from "@/components/CandidateAuth";
import { PageShell } from "@/components/PageShell";
import { CANDIDATE_ACCOUNTS } from "@/lib/backend";
import { ForgotJourney } from "@/components/Journey";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Forgot password | Merit Group Inc.", "Reset your Merit Group password.", "/forgot-password/");

export default function Page() {
  // the designed demo screen stays until candidate accounts are switched on
  return CANDIDATE_ACCOUNTS ? <PageShell page="forgot-password"><CandidatePage mode="forgot" /></PageShell> : <ForgotJourney />;
}
