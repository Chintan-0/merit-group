"use client";

// Jumps between the admin design options. Shows only on the admin option pages.
// Removing an admin: delete its line below. Delete this file (and its use in layout.tsx) once one design is chosen.
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "@/styles/admin-switcher.css";

const OPTIONS: [href: string, name: string][] = [
  ["/admin-1/", "Operations"],
  ["/admin-2/", "Sidebar"],
  ["/admin-3/", "Hiring board"],
  ["/admin-4/", "Focus desk"],
  ["/admin/", "Merit Flow"],
];

export function AdminSwitcher() {
  const path = usePathname();
  const [hidden, setHidden] = useState(false);
  const current = OPTIONS.find(([href]) => (path + "/").startsWith(href));
  if (!current) return null;
  if (hidden) return <button className="adsw adsw--closed" onClick={() => setHidden(false)} aria-label="Show admin options">{OPTIONS.indexOf(current) + 1}</button>;
  return <nav className="adsw" aria-label="Admin options">
    <span>Option</span>
    {OPTIONS.map(([href, name], i) => <Link key={href} href={href} title={`Admin ${i + 1}: ${name}`} aria-current={href === current[0] ? "page" : undefined}>
      {i + 1}{href === current[0] && <em>{name}</em>}
    </Link>)}
    <button onClick={() => setHidden(true)} aria-label="Hide admin options">×</button>
  </nav>;
}
