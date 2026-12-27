import { AdminOps } from "@/admins/admin-1/AdminOps";
import { pageMeta } from "@/lib/meta";
import "@/admins/admin-1/admin-1.css";

export const metadata = pageMeta("Admin 1 | Merit Group Inc.", "Project health checks and the database job list.", "/admin-1/");

export default function Page() {
  return <div className="pg pg-admin is-app"><AdminOps /></div>;
}
