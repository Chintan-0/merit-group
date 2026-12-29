import { SignInGate } from "@/admins/admin-5/api/session";
import { MeritFlow } from "@/admins/admin-5/MeritFlow";
import "@/admins/admin-5/admin-5.css";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Merit Flow | Merit Group Inc.", "Recruitment workspace for Merit Group staff.", "/admin/");

export default function Page() {
  return <SignInGate><MeritFlow /></SignInGate>;
}
