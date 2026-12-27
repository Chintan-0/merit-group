"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { Briefcase, CalendarDays, ChevronDown, FileCheck, FileText, Inbox, LayoutDashboard, LogOut, type LucideIcon, Mail, Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck, Users } from "lucide-react";
import { asset } from "@/lib/site";
import { type Db, type Role, SAMPLE } from "./data";
import { Modal } from "./parts";

type Question = { title: string; text: string; action: string; run: () => void };
type Store = { db: Db; change: (fn: (draft: Db) => void) => void; role: Role; me: string; toast: (text: string) => void; confirm: (q: Question) => void };
const Context = createContext<Store | null>(null);

export function useAdmin() {
  const store = useContext(Context);
  if (!store) throw new Error("Admin 2 screens must be inside the Admin 2 shell");
  return store;
}

export const today = () => new Date().toISOString().slice(0, 10);
export const newId = (prefix: string) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

const EVERYONE: Role[] = ["Super admin", "Recruiter", "Interviewer"];
const STAFF: Role[] = ["Super admin", "Recruiter"];
type Item = [path: string, label: string, roles: Role[], icon: LucideIcon];
const NAV: { group: string; items: Item[] }[] = [
  { group: "Core operations", items: [["", "Dashboard", STAFF, LayoutDashboard], ["jobs", "Jobs", STAFF, Briefcase], ["applications", "Applications", STAFF, FileText], ["candidates", "Candidates", STAFF, Users], ["inquiries", "Inquiries", STAFF, Inbox]] },
  { group: "Recruitment management", items: [["interviews", "Interviews", EVERYONE, CalendarDays], ["team", "Team and roles", ["Super admin"], ShieldCheck]] },
  { group: "Finalisation and automation", items: [["emails", "Emails", STAFF, Mail], ["offers", "Offers and onboarding", STAFF, FileCheck]] },
];
// the signed-in person shown for each previewed role
const PEOPLE: Record<Role, string> = { "Super admin": "Alex Morgan", Recruiter: "Riya Patel", Interviewer: "Sam Lee" };

export function Shell({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<Db>(SAMPLE);
  const [role, setRole] = useState<Role>("Super admin");
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [rail, setRail] = useState(false);
  // remember whether the sidebar was left collapsed
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { setRail(localStorage.getItem("a2-rail") === "1"); } catch {} }, []);
  const toggleRail = () => { setRail(!rail); try { localStorage.setItem("a2-rail", rail ? "0" : "1"); } catch {} };
  const screen = usePathname().replace(/^\/admin-2\/?/, "").replace(/\/$/, "");

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const change = (fn: (draft: Db) => void) => setDb((old) => { const draft = structuredClone(old); fn(draft); return draft; });
  const toast = (text: string) => { setMessage(text); window.setTimeout(() => setMessage(""), 2500); };
  const me = PEOPLE[role];
  const store: Store = { db, change, role, me, toast, confirm: setQuestion };

  if (screen === "login") return <Context.Provider value={store}><div className="a2 a2--bare">{children}</div></Context.Provider>;

  const item = NAV.flatMap((g) => g.items).find((i) => i[0] === screen);
  const allowed = !item || item[2].includes(role);
  const initials = me.split(" ").map((p) => p[0]).join("");

  return <Context.Provider value={store}>
    <div className={"a2" + (rail ? " a2--rail" : "")}>
      <aside id="a2-nav" className={"a2-side" + (open ? " is-open" : "")}>
        <Link className="a2-brand" href="/admin-2/" aria-label="Merit Group, dashboard" onClick={() => setOpen(false)}>
          <img src={asset("/assets/logo/logo-footer.png")} width={420} height={314} alt="Merit, Excellence Across Industries" />
          {/* collapsed: only the M from the same logo */}
          <span className="a2-mark" style={{ backgroundImage: `url(${asset("/assets/logo/logo-footer.png")})` }} aria-hidden />
        </Link>
        <nav aria-label="Admin">
          {NAV.map((g) => {
            const items = g.items.filter((i) => i[2].includes(role));
            return items.length ? <div key={g.group}>
              <p>{g.group}</p>
              {items.map(([path, label, , Icon]) => <Link key={path} href={"/admin-2/" + (path ? path + "/" : "")} title={rail ? label : undefined} aria-current={screen === path ? "page" : undefined} onClick={() => setOpen(false)}><Icon size={18} aria-hidden /><span>{label}</span></Link>)}
            </div> : null;
          })}
        </nav>
        <Link className="a2-signout" href="/admin-2/login/" title={rail ? "Sign out" : undefined}><LogOut size={18} aria-hidden /><span>Sign out</span></Link>
      </aside>
      {open && <button className="a2-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="a2-main">
        <header className="a2-top">
          <button className="a2-icon" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="a2-nav" aria-label="Menu"><Menu size={20} /></button>
          <button className="a2-collapse" onClick={toggleRail} aria-pressed={rail} aria-controls="a2-nav" aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} title={rail ? "Expand sidebar" : "Collapse sidebar"}>{rail ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button>
          <div className="a2-crumb"><span>Admin / </span><b>{item?.[1] ?? "Page"}</b></div>
          <span className="a2-badge" title="Nothing is saved or sent. A refresh resets it.">Preview · sample data</span>
          <details className="a2-profile">
            <summary><span className="a2-avatar">{initials}</span><span><b>{me}</b><small>{role}</small></span><ChevronDown size={15} aria-hidden /></summary>
            <div className="a2-menu">
              <label>Preview another role<select value={role} onChange={(e) => setRole(e.target.value as Role)}>{EVERYONE.map((r) => <option key={r}>{r}</option>)}</select></label>
              <Link href="/admin-2/login/"><LogOut size={15} aria-hidden />Sign out</Link>
            </div>
          </details>
        </header>
        <main data-page={screen || "dashboard"}>{allowed ? children : <div className="a2-card"><h2>Not available to this role</h2><p>Open <Link href="/admin-2/interviews/">Interviews</Link>, or preview another role from your profile menu.</p></div>}</main>
      </div>
      {question && <Modal title={question.title} close={() => setQuestion(null)}>
        <p>{question.text}</p>
        <div className="a2-row a2-row--end">
          <button className="a2-btn" onClick={() => setQuestion(null)}>Cancel</button>
          <button className="a2-btn a2-btn--bad" onClick={() => { question.run(); setQuestion(null); }}>{question.action}</button>
        </div>
      </Modal>}
      <div className="a2-toast" role="status">{message}</div>
    </div>
  </Context.Provider>;
}
