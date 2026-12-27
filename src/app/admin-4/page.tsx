import { Admin4 } from "@/admins/admin-4/Admin4";
import "@/admins/admin-4/admin-4.css";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Admin 4 | Merit Group Inc.", "Design preview of an admin concept.", "/admin-4/");

export default function Page() {
  return <Admin4 />;
}
