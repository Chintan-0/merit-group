"use client";

// What Merit Flow shows while it waits: a placeholder of the screen, and a frosted card while saving.
import { useEffect, useRef } from "react";

const bar = (width: string, height = 11) => <i className="a5-bone" style={{ width, height }} />;

/** The shape of the screen that is on its way, so nothing jumps when it arrives. */
export function Skeleton({ view, label = "Loading…" }: { view: string; label?: string }) {
  return <div className="a5-skeleton" role="status" aria-label={label}>
    <div className="a5-skel-head">{bar("170px", 22)}{bar("260px")}</div>
    {view === "overview" && <div className="a5-skel-cards">{[0, 1, 2, 3].map((n) => <div key={n} className="a5-skel-card">{bar("60%")}{bar("34%", 24)}</div>)}</div>}
    <div className="a5-skel-card">
      {[0, 1, 2, 3, 4, 5].map((n) => <div key={n} className="a5-skel-row"><i className="a5-bone a5-bone--round" />{bar(`${34 - (n % 3) * 5}%`)}{bar(`${20 + (n % 2) * 6}%`)}{bar("12%")}</div>)}
    </div>
  </div>;
}

/** Covers the screen while a change is being saved. It only becomes visible if the wait is noticeable. */
export function Busy({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    // a popover sits above open dialogs
    if (label && !el.matches(":popover-open")) el.showPopover();
    if (!label && el.matches(":popover-open")) el.hidePopover();
  }, [label]);
  return <div ref={ref} className="a5-busy" popover="manual" role="status">
    {label && <div><span className="a5-ring" aria-hidden /><b>{label}</b></div>}
  </div>;
}
