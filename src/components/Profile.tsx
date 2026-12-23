"use client";

/* The step after sign up. Screens only: nothing here is saved or uploaded. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { INDUSTRIES } from "@/lib/site";
import { Arrow } from "./Arrow";
import { Select } from "./Select";

const industries = [{ value: "", label: "Choose an industry" }, ...INDUSTRIES.map((i) => ({ value: i.slug, label: i.name }))];
const experience = [{ value: "", label: "Choose experience" }, "Less than 1 year", "1 to 3 years", "3 to 5 years", "5 to 10 years", "More than 10 years"];
const sizes = [{ value: "", label: "Choose a size" }, "1 to 10 people", "11 to 50 people", "51 to 200 people", "201 to 1,000 people", "More than 1,000 people"];
type Errors = Partial<Record<"name" | "company" | "resume", string>>;

function Field({ label, error, ...input }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <div className="fld">
      <label className="fld__label">
        {label}
        <input aria-invalid={!!error} {...input} />
      </label>
      {error && <p className="fld__err" role="alert">{error}</p>}
    </div>
  );
}

function Choice({ label, name, options }: { label: string; name: string; options: Parameters<typeof Select>[0]["options"] }) {
  return (
    <div className="fld">
      <p className="fld__label">{label}</p>
      <Select label={label} name={name} options={options} />
    </div>
  );
}

export function ProfileForm() {
  const [employer, setEmployer] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [name, setName] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // the address is only known in the browser, after the page has loaded
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEmployer(new URLSearchParams(window.location.search).get("role") === "employer");
  }, []);
  useEffect(() => {
    if (name) heading.current?.focus();
  }, [name]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const file = data.get("resume") as File | null;
    const next: Errors = {};
    if (!text("name")) next.name = "Enter your full name.";
    if (employer && !text("company")) next.company = "Enter your company name.";
    if (file?.name && !/\.(pdf|docx?)$/i.test(file.name)) next.resume = "The resume must be a PDF, DOC or DOCX file.";
    else if (file && file.size > 5 * 1024 * 1024) next.resume = "The resume must be 5 MB or smaller.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
    else setName(text("name"));
  }

  const onward = employer ? { href: "/contact/", text: "Tell us about your roles" } : { href: "/portal/", text: "See the candidate portal" };

  if (name)
    return (
      <div className="auth__done">
        <span aria-hidden="true">✓</span>
        <h1 ref={heading} tabIndex={-1}>Thanks, {name.split(" ")[0]}</h1>
        <p className="auth__sub">Your profile would be saved to your new account here. Nothing was saved in this demo.</p>
        <Link className="btn auth__go" href={onward.href}>{onward.text} <Arrow /></Link>
      </div>
    );

  return (
    <>
      <h1>Complete your profile</h1>
      <p className="auth__sub">{employer ? "Tell us who is hiring." : "Help recruiters match you to the right roles."}</p>
      <form method="post" noValidate onSubmit={submit}>
        <div className="auth__row">
          <Field label="Full name" name="name" autoComplete="name" error={errors.name} />
          <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" />
        </div>
        {employer ? (
          <div className="auth__row">
            <Field label="Company name" name="company" autoComplete="organization" error={errors.company} />
            <Field label="Your job title" name="title" autoComplete="organization-title" />
          </div>
        ) : (
          <div className="auth__row">
            <Field label="City and state" name="location" autoComplete="address-level2" placeholder="Chicago, IL" />
            <Field label="Current job title" name="title" autoComplete="organization-title" />
          </div>
        )}
        <div className="auth__row">
          <Choice label="Industry" name="industry" options={industries} />
          {employer ? <Choice key="size" label="Company size" name="size" options={sizes} /> : <Choice key="exp" label="Experience" name="experience" options={experience} />}
        </div>
        {!employer && <Field label="Resume (optional): PDF, DOC or DOCX, up to 5 MB" name="resume" type="file" accept=".pdf,.doc,.docx" error={errors.resume} />}
        <button className="btn auth__go" type="submit">Save profile <Arrow /></button>
      </form>
      <p className="auth__swap"><Link href={onward.href}>Skip for now</Link></p>
      <p className="auth__demo">Demo screen: nothing you enter here is saved, uploaded or sent.</p>
    </>
  );
}
