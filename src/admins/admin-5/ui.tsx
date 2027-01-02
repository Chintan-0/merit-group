"use client";

// Merit Flow's shared pieces: the store every screen reads, and the small components they are built from.
import { createContext, type KeyboardEvent as KeyEvent, useContext, useEffect, useRef, useState } from "react";
import { Ellipsis, Inbox, Search, X } from "lucide-react";
import { type Application, type Db, type Stage, tone } from "./data";
import type { Actions } from "./actions";
import { place, useFollow } from "./position";

export type Panel = { kind: "application" | "candidate" | "interview" | "inquiry" | "offer"; id: string };
export type Modal = { kind: "candidate" } | { kind: "interview"; applicationId?: string; id?: string } | { kind: "member" } | { kind: "offer"; applicationId: string; id?: string };
export type Store = {
  db: Db;
  today: string;
  /** true when signed in and showing real records */
  live: boolean;
  act: Actions;
  change: (fn: (d: Db) => void, message?: string) => void;
  go: (path: string) => void;
  open: (panel: Panel | null) => void;
  show: (modal: Modal | null) => void;
  confirm: (title: string, action: string, run: (reason?: string) => void, reason?: "required" | "optional") => void;
  toast: (message: string, bad?: boolean) => void;
};
export const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

export const date = (iso: string) => new Date(iso.slice(0, 10)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const when = (iso: string) => date(iso) + ", " + iso.slice(11, 16);
export const appRef = (id: string) => "APP-" + (id.length > 20 ? id.slice(0, 8).toUpperCase() : id.slice(1).padStart(4, "0"));

/** The people and job behind an application. */
export function lookup(db: Db, applicationId: string) {
  const app = db.applications.find((a) => a.id === applicationId)!;
  return { app, person: db.candidates.find((c) => c.id === app.candidateId)!, job: db.jobs.find((j) => j.id === app.jobId)! };
}

/** Moves an application and records it in its history. */
export function moveTo(d: Db, id: string, stage: Stage) {
  const a = d.applications.find((x) => x.id === id)!;
  if (a.stage === stage && a.outcome === "active") return;
  a.stage = stage;
  a.outcome = "active";
  a.history.push({ at: new Date().toISOString().slice(0, 10), text: "Moved to " + stage });
}

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  return <span className={"a5-avatar" + (large ? " a5-avatar--lg" : "")} data-tone={tone(name)} aria-hidden>{name.split(" ").slice(0, 2).map((w) => w[0]).join("")}</span>;
}

const TONES: Record<string, string> = { Applied: "blue", Screening: "blue", Interview: "amber", Selected: "amber", Offer: "amber", Onboarding: "green", Joined: "green", rejected: "red", withdrawn: "grey", Published: "green", Draft: "amber", Paused: "amber", Closed: "grey", Archived: "grey", scheduled: "blue", done: "green", cancelled: "grey", New: "blue", "In progress": "amber", Contacted: "amber", Converted: "green", draft: "grey", sent: "amber", accepted: "green", declined: "red", pending_approval: "amber", approved: "blue", sending: "amber", withdrawn_offer: "grey", Active: "green", Disabled: "grey", "Not sent": "amber" };
export function Badge({ children }: { children: string }) {
  return <span className={"a5-badge a5-badge--" + (TONES[children] ?? "grey")}>{(children[0].toUpperCase() + children.slice(1)).replace("_", " ")}</span>;
}
export const statusOf = (a: Application) => (a.outcome === "active" ? a.stage : a.outcome);

export function Head({ title, note, children }: { title: string; note: string; children?: React.ReactNode }) {
  return <div className="a5-head"><div><h1>{title}</h1><p>{note}</p></div>{children && <div className="a5-head-actions">{children}</div>}</div>;
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return <span className="a5-search"><Search size={15} aria-hidden /><input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} /></span>;
}

export type Action = { label: string; run: () => void; danger?: boolean };
/** A small dropdown. `trigger` replaces the three dots. */
export function Menu({ label, actions, trigger, children }: { label: string; actions?: Action[]; trigger?: React.ReactNode; children?: React.ReactNode }) {
  const root = useRef<HTMLDetailsElement>(null);
  const button = useRef<HTMLElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const shut = () => { root.current!.open = false; };
  useFollow(open, button, pop, shut);

  const keys = (e: KeyEvent) => {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); shut(); button.current!.focus(); return; }
    // arrows walk the choices; a panel with fields keeps its own keys
    if (!actions || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    const all = Array.from(pop.current!.querySelectorAll<HTMLButtonElement>(":scope > button"));
    if (!all.length) return;
    e.preventDefault();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[e.key === "ArrowDown" ? (at + 1) % all.length : at <= 0 ? all.length - 1 : at - 1].focus();
  };

  return <details ref={root} className="a5-menu" onClick={(e) => e.stopPropagation()} onKeyDown={keys}
    onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) shut(); }}
    onToggle={(e) => {
      if (e.target !== root.current) return;
      const now = root.current.open;
      setOpen(now);
      if (now) { if (!pop.current!.matches(":popover-open")) pop.current!.showPopover(); place(button.current!, pop.current!); }
      else if (pop.current!.matches(":popover-open")) pop.current!.hidePopover();
    }}>
    <summary ref={button} className={trigger ? "a5-btn" : "a5-icon"} aria-label={label}>{trigger ?? <Ellipsis size={17} aria-hidden />}</summary>
    <div ref={pop} className="a5-pop" popover="manual">
      {actions?.map((a) => <button key={a.label} className={a.danger ? "is-danger" : ""} onClick={() => { shut(); button.current!.focus(); a.run(); }}>{a.label}</button>)}
      {children}
    </div>
  </details>;
}

/** A native modal dialog, either centred or as a panel on the right. */
export function Dialog({ title, onClose, drawer, children }: { title: string; onClose: () => void; drawer?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    opener.current ??= document.activeElement as HTMLElement;
    if (!ref.current!.open) ref.current!.showModal();
    return () => opener.current?.focus();
  }, []);
  return <dialog ref={ref} className={drawer ? "a5-dialog a5-drawer" : "a5-dialog"} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
    <div className="a5-dialog-in">
      <header><h2>{title}</h2><button className="a5-icon" onClick={onClose} aria-label="Close"><X size={17} aria-hidden /></button></header>
      {children}
    </div>
  </dialog>;
}

export type Column<T> = { label: string; cell: (row: T) => React.ReactNode; narrow?: boolean };
/** Compact rows on a wide screen, stacked records on a phone. */
export function Table<T extends { id: string }>({ columns, rows: all, onRow, empty }: { columns: Column<T>[]; rows: T[]; onRow?: (row: T) => void; empty: string }) {
  const [page, setPage] = useState(0);
  if (!all.length) return <Empty>{empty}</Empty>;
  const pages = Math.ceil(all.length / 25);
  const at = Math.min(page, pages - 1);
  const rows = all.slice(at * 25, at * 25 + 25);
  return <><table className="a5-table">
    <thead><tr>{columns.map((c) => <th key={c.label} className={c.narrow ? "is-narrow" : ""}>{c.label}</th>)}</tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id} className={onRow ? "is-click" : ""} tabIndex={onRow ? 0 : undefined} onClick={() => onRow?.(row)} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) { e.preventDefault(); onRow?.(row); } }}>{columns.map((c) => <td key={c.label} data-label={c.label}>{c.cell(row)}</td>)}</tr>)}</tbody>
  </table>
  {pages > 1 && <nav className="a5-pager" aria-label="Pages">
    <button className="a5-btn" disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button>
    <span aria-live="polite">{at + 1} of {pages}</span>
    <button className="a5-btn" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</button>
  </nav>}</>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="a5-empty"><Inbox size={22} aria-hidden /><p>{children}</p></div>;
}

export function Tabs({ tabs, value, onChange, label }: { tabs: [id: string, label: string, count?: number][]; value: string; onChange: (id: string) => void; label: string }) {
  return <div className="a5-tabs" role="group" aria-label={label}>{tabs.map(([id, name, count]) => <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>{name}{count !== undefined && <b>{count}</b>}</button>)}</div>;
}

export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return <dl className="a5-facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
