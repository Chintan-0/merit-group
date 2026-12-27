import { Admin } from "@/components/Admin";
import { AdminOps } from "@/components/AdminOps";
import { PageShell } from "@/components/PageShell";
import { CONNECTED } from "@/lib/backend";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Recruiter workspace | Merit Group Inc.", "Manage candidates, jobs and interviews.", "/admin/");

export default function Page() {
  if (CONNECTED) return <div className="pg pg-admin is-app"><AdminOps /></div>;
  return (
    <PageShell page="admin" app>
      <Admin />
    </PageShell>
  );
}
