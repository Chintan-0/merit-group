"use client";

// Merit Flow's own dropdown, date picker, file picker and form messages, in place of the browser's.
// Each keeps the real field underneath (hidden), so forms, `required` and onChange work as before.
import { type InputHTMLAttributes, type KeyboardEvent as KeyEvent, type RefObject, type SelectHTMLAttributes, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Search, Upload, X } from "lucide-react";
import { place, useFollow } from "./position";

/** Sets a hidden field's value the way typing would, so React's onChange runs. */
function put(el: HTMLSelectElement | HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

/** The words of the label around a field, for screen readers. */
const labelOf = (el: Element) => Array.from(el.closest("label")?.childNodes ?? []).filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();

function useFormReset(ref: RefObject<HTMLInputElement | HTMLSelectElement | null>, run: () => void) {
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const later = () => window.setTimeout(run);
    form.addEventListener("reset", later);
    return () => form.removeEventListener("reset", later);
  }, []);
}

export function Select({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const native = useRef<HTMLSelectElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  // what the hidden field holds: [chosen index, label, options]
  const [snap, setSnap] = useState<string>('[-1,"",[]]');
  const read = () => {
    const s = native.current;
    if (s) setSnap(JSON.stringify([s.selectedIndex, props["aria-label"] || labelOf(s), Array.from(s.options, (o) => [o.value, o.text, o.disabled])]));
  };
  useLayoutEffect(read);
  useFormReset(native, read);
  useFollow(open, button, list, () => list.current?.hidePopover());
  const [index, name, options] = JSON.parse(snap) as [number, string, [string, string, boolean][]];
  const chosen = options[index]?.[1] ?? "";
  const searchable = options.length > 10;
  const wanted = query.trim().toLowerCase();

  const items = () => Array.from(list.current!.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
  const pick = (value: string) => {
    list.current!.hidePopover();
    button.current!.focus();
    put(native.current!, value);
    // after React has had the chance to keep the old value (a move that asks for a reason)
    window.setTimeout(read);
  };
  const keys = (e: KeyEvent) => {
    // typing in the search box is typing, apart from the keys that move or leave
    if (e.target === search.current && !["ArrowDown", "Escape", "Tab", "Enter"].includes(e.key)) return;
    if (e.target === search.current && e.key === "Enter") { e.preventDefault(); items()[0]?.click(); return; }
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(at + 1, all.length - 1);
    else if (e.key === "ArrowUp") next = Math.max(at - 1, 0);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = all.length - 1;
    else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); }
      list.current!.hidePopover(); button.current!.focus();
      return;
    } else if (e.key.length === 1 && e.key !== " ") {
      const starts = (b: HTMLButtonElement) => b.textContent!.toLowerCase().startsWith(e.key.toLowerCase());
      next = all.findIndex((b, i) => i > at && starts(b));
      if (next < 0) next = all.findIndex(starts);
    }
    if (next >= 0) { e.preventDefault(); all[next].focus(); }
  };

  return <span className={"a5-select" + (className ? " " + className : "")} onClick={(e) => e.stopPropagation()}>
    <button ref={button} type="button" className="a5-select-btn" popoverTarget={id} disabled={props.disabled} aria-haspopup="listbox" aria-expanded={open} aria-label={name ? `${name}: ${chosen}` : undefined}
      onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); list.current!.showPopover(); } }}>
      <span>{chosen}</span><ChevronDown size={15} aria-hidden />
    </button>
    <select {...props} ref={native} className="a5-native" tabIndex={-1} aria-hidden>{children}</select>
    <div ref={list} id={id} popover="auto" role="listbox" aria-label={name} className="a5-list" onKeyDown={keys} onClick={(e) => e.preventDefault()}
      onToggle={(e) => {
        const now = e.newState === "open";
        setOpen(now);
        if (!now) { setQuery(""); return; }
        place(button.current!, list.current!);
        // on a touch screen the search box waits, so the keyboard does not cover the list
        if (search.current && window.matchMedia("(pointer: fine)").matches) return search.current.focus();
        (list.current!.querySelector<HTMLButtonElement>('[aria-selected="true"]:not(:disabled)') ?? items()[0])?.focus();
      }}>
      {searchable && <span className="a5-list-search"><Search size={14} aria-hidden /><input ref={search} type="search" value={query} onChange={(e) => { e.stopPropagation(); setQuery(e.target.value); }} onClick={(e) => e.stopPropagation()} placeholder="Type to search" aria-label={"Search " + name} /></span>}
      {wanted && !options.some(([, text]) => text.toLowerCase().includes(wanted)) && <p>No matches.</p>}
      {options.map(([value, text, off], i) => wanted && !text.toLowerCase().includes(wanted) ? null : <button key={value + i} type="button" role="option" aria-selected={i === index} disabled={off} onClick={() => pick(value)}>
        <span>{text}</span>{i === index && <Check size={14} aria-hidden />}
      </button>)}
    </div>
  </span>;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (iso: string) => new Date(iso + "T00:00:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const shift = (from: string, days: number) => { const d = day(from); d.setUTCDate(d.getUTCDate() + days); return iso(d); };
const addMonths = (month: string, n: number) => { const d = day(month + "-01"); d.setUTCMonth(d.getUTCMonth() + n); return iso(d).slice(0, 7); };
const nice = (value: string) => value ? day(value.slice(0, 10)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) + (value.length > 10 ? ", " + value.slice(11, 16) : "") : "";
const TIMES = Array.from({ length: 48 }, (_, i) => String(i >> 1).padStart(2, "0") + (i % 2 ? ":30" : ":00"));

/** `type="date"` or `type="datetime-local"`. */
export function DateInput({ type, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const native = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();
  const withTime = type === "datetime-local";
  const [value, setValue] = useState("");
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState("");
  const read = () => { const el = native.current; if (el) { setValue(el.value); setName(props["aria-label"] || labelOf(el)); } };
  useLayoutEffect(read);
  useFormReset(native, read);
  useFollow(open, button, pop, () => pop.current?.hidePopover());
  useEffect(() => { if (open) pop.current!.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus(); }, [open, focus]);

  const today = new Date().toLocaleDateString("en-CA");
  const month = (focus || today).slice(0, 7);
  const first = day(month + "-01");
  const length = day(addMonths(month, 1) + "-01").getTime() - first.getTime();
  const cells = [...Array<null>(first.getUTCDay()).fill(null), ...Array.from({ length: Math.round(length / 864e5) }, (_, i) => shift(month + "-01", i))];
  const set = (next: string) => { put(native.current!, next); window.setTimeout(read); };
  const close = () => { pop.current!.hidePopover(); button.current!.focus(); };
  const choose = (date: string) => { set(withTime ? date + "T" + (value.slice(11, 16) || "10:00") : date); setFocus(date); if (!withTime) close(); };
  const keys = (e: KeyEvent) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step && (e.target as HTMLElement).dataset.day) { e.preventDefault(); setFocus(shift((e.target as HTMLElement).dataset.day!, step)); }
  };

  return <span className="a5-date" onClick={(e) => e.stopPropagation()}>
    <button ref={button} type="button" className="a5-select-btn" popoverTarget={id} disabled={props.disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={name ? `${name}: ${nice(value) || "no date"}` : undefined}>
      <span className={value ? "" : "a5-placeholder"}>{nice(value) || (withTime ? "Choose date and time" : "Choose a date")}</span><CalendarDays size={15} aria-hidden />
    </button>
    <input {...props} ref={native} type={type} className="a5-native" tabIndex={-1} aria-hidden />
    <div ref={pop} id={id} popover="auto" role="dialog" aria-label={name || "Choose a date"} className="a5-list a5-cal" onKeyDown={keys} onClick={(e) => e.preventDefault()}
      onToggle={(e) => {
        if (e.target !== pop.current) return;
        const now = e.newState === "open";
        setOpen(now);
        if (now) { setFocus(value.slice(0, 10) || today); window.requestAnimationFrame(() => place(button.current!, pop.current!)); }
      }}>
      <header>
        <button type="button" aria-label="Previous month" onClick={() => setFocus(addMonths(month, -1) + "-01")}><ChevronLeft size={16} aria-hidden /></button>
        <b aria-live="polite">{MONTHS[first.getUTCMonth()]} {first.getUTCFullYear()}</b>
        <button type="button" aria-label="Next month" onClick={() => setFocus(addMonths(month, 1) + "-01")}><ChevronRight size={16} aria-hidden /></button>
      </header>
      <div className="a5-days">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <i key={d}>{d}</i>)}
        {cells.map((d, i) => d ? <button key={d} type="button" data-day={d} tabIndex={d === focus ? 0 : -1} className={d === today ? "is-today" : ""} aria-pressed={d === value.slice(0, 10)} aria-label={nice(d)} onClick={() => choose(d)}>{Number(d.slice(8))}</button> : <span key={"blank" + i} />)}
      </div>
      {withTime && <div className="a5-time">Time
        <Select aria-label="Time" value={value.slice(11, 16) || "10:00"} onChange={(e) => set((value.slice(0, 10) || today) + "T" + e.target.value)}>
          {(value.length > 10 && !TIMES.includes(value.slice(11, 16)) ? [value.slice(11, 16), ...TIMES] : TIMES).map((t) => <option key={t}>{t}</option>)}
        </Select>
      </div>}
      <footer>
        <button type="button" onClick={() => { set(""); close(); }}>Clear</button>
        {withTime ? <button type="button" onClick={close}>Done</button> : <button type="button" onClick={() => choose(today)}>Today</button>}
      </footer>
    </div>
  </span>;
}

const size = (bytes: number) => bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB";

/** A file picker that also takes a dropped file. The server does the real checking. */
export function FileInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const native = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const changed = () => {
    const el = native.current!;
    const next = el.files?.[0] ?? null;
    const kinds = props.accept?.split(",") ?? [];
    el.setCustomValidity(!next ? "" : kinds.length && !kinds.some((k) => next.name.toLowerCase().endsWith(k.trim())) ? "Use a PDF, DOC or DOCX file." : next.size > 4 * 1024 * 1024 ? "That file is over 4 MB." : "");
    setFile(next);
    // a wrong file is said at once, not only when the form is sent
    if (next) el.checkValidity();
  };
  useFormReset(native, changed);

  return <span className={"a5-file" + (over ? " is-over" : "")}
    onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
    onDrop={(e) => {
      e.preventDefault(); setOver(false);
      if (!e.dataTransfer.files.length) return;
      const one = new DataTransfer();
      one.items.add(e.dataTransfer.files[0]);
      native.current!.files = one.files;
      native.current!.dispatchEvent(new Event("change", { bubbles: true }));
    }}>
    <input {...props} ref={native} type="file" className="a5-native" tabIndex={-1} aria-hidden onChange={changed} />
    <button type="button" className="a5-btn" onClick={() => native.current!.click()}><Upload size={15} aria-hidden /> {file ? "Change file" : "Choose file"}</button>
    <span className="a5-file-name">{file ? <><b>{file.name}</b> {size(file.size)}</> : "or drop it here"}</span>
    {file && <button type="button" className="a5-icon" aria-label="Remove file" onClick={(e) => { e.preventDefault(); native.current!.value = ""; changed(); native.current!.dispatchEvent(new Event("change", { bubbles: true })); }}><X size={15} aria-hidden /></button>}
  </span>;
}

function messageFor(el: HTMLInputElement) {
  const v = el.validity;
  if (v.customError) return el.validationMessage;
  if (v.valueMissing) return el.type === "checkbox" ? "Tick this to continue." : el.type === "file" ? "Choose a file." : el.tagName === "SELECT" || el.type.startsWith("date") ? "Choose one to continue." : "Fill in this field.";
  if (v.typeMismatch) return el.type === "email" ? "Enter a valid email address." : "Enter a full link, starting with https://";
  if (v.rangeUnderflow) return `Enter ${el.min} or more.`;
  return el.validationMessage;
}

/** Shows form problems under the field instead of the browser's pop-up bubbles. */
export function useFormMessages(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const box = root.current!;
    let focused = false;
    const hostOf = (el: Element) => el.closest("label") ?? el.closest(".a5-select, .a5-date, .a5-file")?.parentElement ?? el.parentElement!;
    const bad = (e: Event) => {
      e.preventDefault();
      const el = e.target as HTMLInputElement;
      const host = hostOf(el);
      let note = host.querySelector(":scope > .a5-invalid");
      if (!note) { note = document.createElement("small"); note.className = "a5-invalid"; note.setAttribute("role", "alert"); host.append(note); }
      note.textContent = messageFor(el);
      el.setAttribute("aria-invalid", "true");
      // the first problem in the form gets the cursor
      if (focused || e.type !== "invalid") return;
      focused = true;
      window.setTimeout(() => { focused = false; });
      (el.closest(".a5-select, .a5-date, .a5-file")?.querySelector("button") ?? el).focus();
    };
    // after React handlers have run, as they may change what counts as valid
    const fixed = (e: Event) => window.setTimeout(() => {
      const el = e.target as HTMLInputElement;
      if (!el.getAttribute?.("aria-invalid")) return;
      if (!el.validity.valid) return bad(e);
      el.removeAttribute("aria-invalid");
      hostOf(el).querySelector(":scope > .a5-invalid")?.remove();
    });
    box.addEventListener("invalid", bad, true);
    box.addEventListener("input", fixed);
    box.addEventListener("change", fixed);
    return () => { box.removeEventListener("invalid", bad, true); box.removeEventListener("input", fixed); box.removeEventListener("change", fixed); };
  }, []);
}
