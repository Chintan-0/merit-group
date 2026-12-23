import { AuthShell } from "@/components/AuthShell";
import { ProfileForm } from "@/components/Profile";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Complete your profile | Merit Group Inc.", "Add your details to your Merit Group account.", "/profile/");

export default function Page() {
  return (
    <AuthShell wide>
      <ProfileForm />
    </AuthShell>
  );
}
