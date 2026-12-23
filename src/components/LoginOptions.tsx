"use client";

/* Preview of alternative sign in designs. Every one uses the same LoginForm, so the chosen
   design can replace the current /login page. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { INDUSTRIES, asset } from "@/lib/site";
import { STAGES } from "@/lib/store";
import { LoginForm } from "./Auth";
import "@/styles/login-options.css";

const PHOTOS = ["photo-f102345379-960", "photo-f189854780-960", "photo-f197661-960", "photo-f147925165-960"];
const photo = (name: string) => asset(`/assets/img/${name}.webp`);
const NAMES = ["Four doors", "Your journey", "Full picture", "Editorial", "Two sides"];

function Logo({ dark }: { dark?: boolean }) {
  return (
    <Link href="/" className="lo__logo">
      <img src={asset(`/assets/logo/logo-${dark ? "header" : "footer"}.png`)} alt="Merit Group Inc., home" />
    </Link>
  );
}

const Back = () => <Link href="/" className="lo__back">← Back to website</Link>;

const Card = () => (
  <div className="auth__card">
    <LoginForm />
  </div>
);

/* 1: the four industries as photo panels that open on hover */
function Industries() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <aside className="lo1__panels">
        <Logo />
        {INDUSTRIES.map((industry, i) => (
          <Link key={industry.slug} href={`/${industry.slug}`} className={i === open ? "lo1__panel is-open" : "lo1__panel"} onMouseEnter={() => setOpen(i)} onFocus={() => setOpen(i)}>
            <img src={photo(PHOTOS[i])} alt="" />
            <span>{industry.name}</span>
          </Link>
        ))}
      </aside>
      <main className="lo__side">
        <Back />
        <Card />
      </main>
    </>
  );
}

/* 2: the panel moves ahead as the details are typed. Only the password's length is read. */
const HINTS = ["Type your email to begin.", "Keep going, finish your email address.", "Email looks good. Now your password.", "Almost there.", "All set. Press Sign in.", "Welcome. Opening your account…"];

function firstName(email: string) {
  const word = email.split("@")[0].split(/[^a-zA-Z]+/).find(Boolean) ?? "";
  return word.slice(0, 1).toUpperCase() + word.slice(1, 14).toLowerCase();
}

function Journey({ legal }: { legal?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [length, setLength] = useState(0);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const valid = /^\S+@\S+\.\S+$/.test(email.trim());
  /* how many of the five stages are lit */
  const reached = done ? 5 : valid ? (length >= 8 ? 4 : length ? 3 : 2) : email ? 1 : 0;
  const name = firstName(email);

  function typed(e: React.FormEvent) {
    const input = e.target as HTMLInputElement;
    if (input.name === "email") setEmail(input.value);
    if (input.name === "password") setLength(input.value.length);
  }
  function finish() {
    if (timer.current) return;
    setDone(true);
    timer.current = setTimeout(() => router.push("/account/"), 1800);
  }

  return (
    <>
      <main id="main" className="lo__side" onInput={typed}>
        <div className="auth__card">
          <LoginForm onDone={finish} />
        </div>
        <Back />
        {legal && (
          <p className="lo__legal">
            © 2026 Merit Group Inc. · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
          </p>
        )}
      </main>
      <aside className={done ? "lo2__show is-done" : "lo2__show"}>
        <Logo />
        <div className="lo2__you">
          <div className="lo2__ring" style={{ "--p": reached / 5 } as React.CSSProperties}>
            <span key={done ? "done" : name.slice(0, 1)}>{done ? "✓" : name.slice(0, 1) || "?"}</span>
          </div>
          <h2>{name ? (done ? `Welcome back, ${name}.` : `Hello, ${name}.`) : "Your next step is waiting."}</h2>
          <p aria-live="polite">{HINTS[reached]}</p>
        </div>
        <div className="lo2__app">
          <header>
            <div>
              <b>Cloud Support Engineer</b>
              <small>Sample application · Information Technology</small>
            </div>
            <em key={reached}>{reached ? STAGES[reached - 1] : "Locked"}</em>
          </header>
          <ol style={{ "--done": Math.max(reached - 1, 0) / (STAGES.length - 1) } as React.CSSProperties}>
            {STAGES.map((stage, i) => (
              <li key={stage} className={i < reached - 1 || done ? "is-done" : i === reached - 1 ? "is-now" : undefined}>
                <i aria-hidden="true">{i < reached - 1 || done ? "✓" : i + 1}</i>
                {stage}
              </li>
            ))}
          </ol>
          <div className="lo2__key" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => <i key={i} className={i < length ? "is-on" : undefined} />)}
          </div>
        </div>
      </aside>
    </>
  );
}

/* 3: one large photograph, form on a floating card */
function Picture() {
  return (
    <>
      <img className="lo3__bg" src={photo("photo-f146465733")} alt="" />
      <main className="lo3__body">
        <div className="lo3__words">
          <Logo />
          <h2>Excellence across industries.</h2>
          <ul>
            {INDUSTRIES.map((industry) => (
              <li key={industry.slug}><Link href={`/${industry.slug}`}>{industry.name}</Link></li>
            ))}
          </ul>
          <Back />
        </div>
        <Card />
      </main>
    </>
  );
}

/* 4: big type and ruled lines, no boxes */
function Editorial() {
  return (
    <>
      <header className="lo4__top">
        <Logo dark />
        <Back />
      </header>
      <main className="lo4__body">
        <div className="lo4__words">
          <h2>People who<br />move <em>industries</em><br />forward.</h2>
          <ol>
            {INDUSTRIES.map((industry, i) => (
              <li key={industry.slug}>
                <Link href={`/${industry.slug}`}>
                  <span>{industry.name}</span>
                  <img src={photo(PHOTOS[i])} alt="" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <Card />
      </main>
    </>
  );
}

/* 5: job seeker and employer each get their own picture and message */
const SIDES = [
  { key: "seeker", tab: "Job seeker", img: "photo-f197661-960", title: "Find work that fits you.", text: "Apply once, then follow every stage from screening to onboarding." },
  { key: "employer", tab: "Employer", img: "photo-f189854780-960", title: "Build the team you need.", text: "Send a hiring request and keep up with your shortlist in one place." },
];

function Sides() {
  const [side, setSide] = useState(0);
  return (
    <>
      <aside className="lo5__art">
        {SIDES.map((s, i) => (
          <img key={s.key} src={photo(s.img)} alt="" className={i === side ? "is-on" : undefined} />
        ))}
        <Logo />
        <div className="lo5__words" aria-live="polite">
          <h2>{SIDES[side].title}</h2>
          <p>{SIDES[side].text}</p>
        </div>
      </aside>
      <main className="lo__side">
        <Back />
        <div className="lo5__tabs" role="group" aria-label="Sign in as">
          {SIDES.map((s, i) => (
            <button key={s.key} type="button" aria-pressed={i === side} onClick={() => setSide(i)}>{s.tab}</button>
          ))}
        </div>
        <Card />
      </main>
    </>
  );
}

const DESIGNS = [Industries, Journey, Picture, Editorial, Sides];

export function LoginOptions() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const wanted = Number(new URLSearchParams(location.search).get("v")) - 1;
    if (DESIGNS[wanted]) setV(wanted);
  }, []);
  const Design = DESIGNS[v];
  function pick(i: number) {
    setV(i);
    history.replaceState(null, "", `?v=${i + 1}`);
    scrollTo(0, 0);
  }
  return (
    <>
      <div className={`pg pg-auth auth lo lo${v + 1}`} key={v}>
        <Design />
      </div>
      <nav className="lo__pick" aria-label="Sign in designs">
        {NAMES.map((name, i) => (
          <button key={name} type="button" aria-pressed={i === v} onClick={() => pick(i)}>
            <b>{i + 1}</b>
            <span>{name}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

/** The live /login page: the "Your journey" design on its own. */
export function LoginJourney() {
  return (
    <div className="pg pg-auth auth lo lo2 lo--page">
      <a className="skip" href="#main">Skip to content</a>
      <Journey legal />
    </div>
  );
}
