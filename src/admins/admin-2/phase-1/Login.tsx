"use client";

import { useRouter } from "next/navigation";
import { values } from "../parts";

export function Login() {
  const router = useRouter();
  return <main className="a2-login">
    <form className="a2-card a2-form" onSubmit={(e) => { values(e); router.push("/admin-2/"); }}>
      <div className="a2-brand"><b>Merit Group</b><small>Admin 2 · preview</small></div>
      <h1>Sign in</h1>
      <label>Work email<input type="email" name="email" defaultValue="alex@example.com" required /></label>
      <button className="a2-btn a2-btn--main">Continue to preview</button>
      <p className="a2-muted">Design preview: nothing is checked. Real sign-in with a password comes with the database work.</p>
    </form>
  </main>;
}
