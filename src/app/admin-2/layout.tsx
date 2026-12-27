import { Shell } from "@/admins/admin-2/Shell";
import { pageMeta } from "@/lib/meta";
import "@/admins/admin-2/admin-2.css";

export const metadata = pageMeta("Admin 2 | Merit Group Inc.", "Design preview of the second admin.", "/admin-2/");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
