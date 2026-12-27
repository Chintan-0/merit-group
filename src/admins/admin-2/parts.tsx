"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { tone } from "./data";

export function Head({ icon, title, note, children }: { icon?: React.ReactNode; title: string; note: string; children?: React.ReactNode }) {
  return <header className="a2-head">{icon && <span className="a2-head-icon">{icon}</span>}<div><h1>{title}</h1><p>{note}</p></div>{children}</header>;
}

/** A name with a coloured avatar and a second line under it. */
export function Person({ name, children, sub }: { name: string; children?: React.ReactNode; sub?: React.ReactNode }) {
  return <span className="a2-person"><span className="a2-face" data-tone={tone(name)} aria-hidden>{name.split(" ").slice(0, 2).map((w) => w[0]).join("")}</span><span>{children ?? <b>{name}</b>}{sub && <small>{sub}</small>}</span></span>;
}

export function Pill({ children }: { children: string }) {
  return <span className={"a2-pill a2-pill--" + children.toLowerCase().replace(/\s+/g, "-")}>{children}</span>;
}

export type Column<T> = { label: string; sort?: (row: T) => string | number; cell: (row: T) => React.ReactNode; actions?: boolean };

/** A table with sorting and pages. On a phone each row becomes a card. */
export function DataTable<T extends { id: string }>({ columns, rows, empty, pageSize = 8 }: { columns: Column<T>[]; rows: T[]; empty: React.ReactNode; pageSize?: number }) {
  const [order, setOrder] = useState<{ column: number; up: boolean } | null>(null);
  const [page, setPage] = useState(0);
  const key = order ? columns[order.column].sort : undefined;
  const sorted = key ? [...rows].sort((a, b) => {
    const x = key(a), y = key(b);
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * (order!.up ? 1 : -1);
  }) : rows;
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const at = Math.min(page, pages - 1);

  return <div className="a2-card a2-table">
    <table>
      <thead><tr>{columns.map((c, i) => <th key={c.label} aria-sort={order?.column === i ? (order.up ? "ascending" : "descending") : undefined}>
        {c.sort ? <button onClick={() => { setOrder({ column: i, up: order?.column === i ? !order.up : true }); setPage(0); }}>{c.label}{order?.column === i && (order.up ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}</button> : c.label}
      </th>)}</tr></thead>
      <tbody>{sorted.slice(at * pageSize, (at + 1) * pageSize).map((row) => <tr key={row.id}>{columns.map((c) => <td key={c.label} data-label={c.label} className={c.actions ? "a2-actions" : undefined}><div>{c.cell(row)}</div></td>)}</tr>)}</tbody>
    </table>
    {!rows.length && <div className="a2-empty">{empty}</div>}
    {pages > 1 && <div className="a2-pager">Page {at + 1} of {pages}
      <button className="a2-btn" disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
      <button className="a2-btn" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
    </div>}
  </div>;
}

/** A dialog that closes with Escape, the close button or a click outside. */
export function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="a2-modal" aria-labelledby={id} onClose={close} onClick={(e) => { if (e.target === ref.current) close(); }}>
    <div>
      <div className="a2-modal-head"><h2 id={id}>{title}</h2><button type="button" className="a2-link" onClick={close}>Close</button></div>
      {children}
    </div>
  </dialog>;
}

/** Reads a submitted form as plain strings. */
export function values(e: React.FormEvent<HTMLFormElement>): Record<string, string> {
  e.preventDefault();
  return Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
}
