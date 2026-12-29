"use client";

import { useEffect, useRef } from "react";

/** Side panel shared by the careers and recruiter pages. */
export function Drawer({ label, onClose, className, children }: { label: string; onClose: () => void; className?: string; children: React.ReactNode }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close.current();
      if (e.key !== "Tab") return;
      // Tab goes round inside the panel, not into the page behind it
      const all = Array.from(panel.current!.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea")).filter((el) => !el.matches(":disabled") && el.offsetParent !== null && el.tabIndex >= 0);
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement === edge || !panel.current!.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = "";
      if (back?.isConnected) back.focus();
    };
  }, []);
  return (
    <div className="drawer">
      <div className="drawer__bg" onClick={onClose} />
      <div ref={panel} className={className ? "drawer__panel " + className : "drawer__panel"} role="dialog" aria-modal="true" aria-label={label}>
        <button ref={closeButton} className="x" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        {children}
      </div>
    </div>
  );
}
