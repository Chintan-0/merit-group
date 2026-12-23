import { LoginJourney } from "@/components/LoginOptions";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Sign in | Merit Group Inc.", "Sign in to your Merit Group account.", "/login/");

export default function Page() {
  return <LoginJourney />;
}
