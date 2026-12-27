"use client";

// Employer messages as an inbox, with the status changeable in the row.
import { useState } from "react";
import { INQUIRY_STATUSES, type InquiryStatus } from "../data";
import { Avatar, date, Empty, Head, SearchBox, Tabs, useStore } from "../ui";

export function Inquiries() {
  const { db, change, open } = useStore();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const rows = db.inquiries.filter((q) => (status === "all" || q.status === status) && (q.company + " " + q.name + " " + q.service).toLowerCase().includes(search.toLowerCase())).sort((a, b) => b.received.localeCompare(a.received));
  return <>
    <Head title="Inquiries" note="Employers asking for help with hiring." />
    <div className="a5-controls">
      <Tabs label="Status" value={status} onChange={setStatus} tabs={[["all", "All", db.inquiries.length], ...INQUIRY_STATUSES.map((s) => [s, s, db.inquiries.filter((q) => q.status === s).length] as [string, string, number])]} />
      <SearchBox value={search} onChange={setSearch} label="Search company or person" />
    </div>
    {rows.length ? <ul className="a5-inbox">{rows.map((q) => <li key={q.id} className={q.status === "New" ? "is-new" : ""}>
      <button onClick={() => open({ kind: "inquiry", id: q.id })}>
        <Avatar name={q.company} />
        <span><b>{q.company}</b><small>{q.name} · {q.email}</small></span>
        <span className="a5-inbox-msg"><b>{q.service}</b><small>{q.message}</small></span>
        <time>{date(q.received)}</time>
      </button>
      <select value={q.status} aria-label={"Status of " + q.company} onChange={(e) => change((d) => { d.inquiries.find((x) => x.id === q.id)!.status = e.target.value as InquiryStatus; }, "Status updated")}>{INQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
    </li>)}</ul> : <Empty>No inquiries with this status.</Empty>}
  </>;
}
