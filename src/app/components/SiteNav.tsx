"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const NAV = [
  { href: "/turnee", label: "Turnee" },
  { href: "/bracket", label: "Bracket" },
  { href: "/live", label: "Live" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (pathname.startsWith("/admin")) return null;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <nav className="site-nav">
        <div className="nav-left">
          <button
            type="button"
            className="hamburger"
            aria-label="Meniu"
            data-open={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-pill"
              data-active={isActive(item.href)}
            >
              <span className="dot-active" />
              {item.label}
            </Link>
          ))}
        </div>
        <div className="nav-center">
          <Logo variant="compact" />
        </div>
        <div className="nav-right">
          <Link href="/autentificare" className="nav-ghost">Autentificare</Link>
          <Link href="/inregistrare" className="nav-cta">Înscrie-te</Link>
        </div>
      </nav>
      <div className="nav-drawer" data-open={open} aria-hidden={!open}>
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} data-active={isActive(item.href)}>
            {item.label}
          </Link>
        ))}
        <div className="drawer-cta-row">
          <Link href="/autentificare" className="nav-ghost">Autentificare</Link>
          <Link href="/inregistrare" className="nav-cta">Înscrie-te</Link>
        </div>
      </div>
    </>
  );
}
