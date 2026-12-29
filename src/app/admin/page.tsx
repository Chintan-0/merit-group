import { SignInGate } from "@/admins/admin-5/api/session";
import { Workspace } from "@/admins/admin-5/Workspace";
import "@/admins/admin-5/admin-5.css";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Merit Flow | Merit Group Inc.", "Recruitment workspace for Merit Group staff.", "/admin/");

// Runs before the first paint: someone already signed in (or arriving from an emailed link) sees
// "Checking your sign-in" instead of a flash of the form. It only looks for the key, never reads it.
const returning = `try{if(/type=(invite|recovery)/.test(location.hash)||Object.keys(localStorage).some(function(k){return /^sb-.+-auth-token$/.test(k)}))document.documentElement.dataset.a5Returning="1"}catch(e){}`;

export default function Page() {
  return <>
    <script dangerouslySetInnerHTML={{ __html: returning }} />
    <SignInGate><Workspace /></SignInGate>
  </>;
}
