"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { asset, INDUSTRIES } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";

export function SiteHeader() {
  const path = usePathname().replace(/\/$/, "") || "/";
  const current = (href: string) => (path === href ? ("page" as const) : undefined);
  const link = (href: string, text: string, className?: string) => (
    <Link href={href} aria-current={current(href)} className={className}>
      {text}
    </Link>
  );
  const inIndustry = path === "/industries" || INDUSTRIES.some((i) => path === `/${i.slug}`);
  return (
    <header className="hdr">
      <div className="wrap hdr__in">
        <nav className="nav" id="nav" aria-label="Main">
          <div className={["/about", "/insights", "/contact"].includes(path) ? "dd dd--on" : "dd"}>
            <Link href="/about" aria-current={current("/about")}>
              About <span aria-hidden="true">▾</span>
            </Link>
            <div className="dd__menu">
              {link("/about", "About Merit Group")}
              {link("/insights", "Insights & Resources")}
              {link("/contact", "Contact")}
            </div>
          </div>
          {link("/services", "Services")}
          <div className={inIndustry ? "dd dd--on" : "dd"}>
            <Link href="/industries" aria-current={current("/industries")}>
              Industries <span aria-hidden="true">▾</span>
            </Link>
            <div className="dd__menu">
              {INDUSTRIES.map((i) => (
                <Link key={i.slug} href={`/${i.slug}`} aria-current={current(`/${i.slug}`)}>
                  {i.name}
                </Link>
              ))}
            </div>
          </div>
          {link("/employers", "Employers")}
          {link("/candidates", "Candidates")}
        </nav>
        <Link className="logo" href="/">
          <img src={asset("/assets/logo/logo-mark.png")} alt="Merit Group Inc." width={103} height={96
} />
        </Link>
        <div className="nav__actions">
          {link("/careers", "Find jobs", "side")}
          <Link className="side" href="/login">
            Sign in
          </Link>
          <Link className="btn btn--sm" href="/contact">
            Hire talent &rsaquo;
          </Link>
        </div>
        <MobileMenu path={path} />
      </div>
    </header>
  );
}
