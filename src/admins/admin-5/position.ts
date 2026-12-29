"use client";

// Where every Merit Flow dropdown, menu and calendar goes. They all sit in the browser's top layer,
// so no table or dialog can clip them, and this keeps them on the screen and beside their trigger.
import { type RefObject, useEffect } from "react";

const EDGE = 8;

export function place(trigger: HTMLElement, pop: HTMLElement) {
  const r = trigger.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  // a calendar or a panel with fields needs its room; a plain list can simply scroll
  const panel = pop.matches(".a5-cal") || !!pop.querySelector(":scope > .a5-form");
  const gap = 4;
  Object.assign(pop.style, { right: "auto", bottom: "auto", maxHeight: "", maxWidth: `${vw - EDGE * 2}px`, minWidth: `${Math.min(r.width, vw - EDGE * 2)}px` });

  const wanted = Math.min(pop.scrollHeight + 2, panel ? 460 : 380);
  const below = vh - r.bottom - gap - EDGE;
  const above = r.top - gap - EDGE;
  const up = below < wanted && above > below;
  // a panel that fits on neither side covers its trigger and uses the whole height
  const cover = panel && wanted > Math.max(below, above);
  const height = Math.min(wanted, cover ? vh - EDGE * 2 : up ? above : below);
  pop.style.maxHeight = `${height}px`;
  const top = cover ? Math.max(EDGE, Math.min(r.bottom + gap, vh - height - EDGE)) : up ? r.top - gap - height : r.bottom + gap;
  pop.style.top = `${top}px`;

  // menus at the right of the screen line up with their trigger's right edge
  const width = pop.offsetWidth;
  const end = r.left + width > vw - EDGE;
  pop.style.left = `${Math.max(EDGE, Math.min(end ? r.right - width : r.left, vw - width - EDGE))}px`;
}

/** While open: stays with its trigger as things move, and closes once the trigger is out of sight. */
export function useFollow(open: boolean, trigger: RefObject<HTMLElement | null>, pop: RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const move = (e: Event) => {
      // its own scrolling is not a reason to move it
      if (e.target instanceof Node && pop.current?.contains(e.target)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const t = trigger.current;
        if (!t || !pop.current) return;
        const r = t.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > window.innerHeight) close();
        else place(t, pop.current);
      });
    };
    window.addEventListener("scroll", move, { capture: true, passive: true });
    window.addEventListener("resize", move);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", move, true);
      window.removeEventListener("resize", move);
    };
  }, [open]);
}
