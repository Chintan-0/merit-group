import { Admin } from "@/components/Admin";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Recruiter workspace | Merit Group Inc.", "Manage candidates, jobs and interviews.", "/admin/");

export default function Page() {
  return (
    <div className="pg pg-admin is-app"><Admin /></div>
  );
}
