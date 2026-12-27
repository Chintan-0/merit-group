import { Admin3 } from "@/admins/admin-3/Admin3";
import "@/admins/admin-3/admin-3.css";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Admin 3 | Merit Group Inc.", "Design preview of an admin concept.", "/admin-3/");

export default function Page() {
  return <Admin3 />;
}
