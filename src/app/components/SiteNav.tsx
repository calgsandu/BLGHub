"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { authClient } from "../lib/auth/client";

const NAV = [
  { href: "/turnee", label: "Turnee" },
  { href: "/clasament", label: "Clasament" },
  { href: "/bracket", label: "Bracket" },
  { href: "/live", label: "Live" },
  { href: "/echipa", label: "Echipă" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: sessionData } = authClient.useSession();
  const isLoggedIn = !!sessionData?.user;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // The drawer is position:fixed with no width guard, so an open mobile menu stays
  // visible (and keeps body scroll locked) when the viewport grows to desktop. Close
  // it once we cross the 900px breakpoint where the hamburger disappears.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 901px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    if (mq.matches) setOpen(false);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (pathname.startsWith("/admin")) return null;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <nav className="site-nav">
        <div className="nav-brand">
          <Logo variant="compact" />
        </div>
        <div className="nav-links">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-pill"
              data-active={isActive(item.href)}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="nav-actions">
          {isLoggedIn ? (
            <Link href="/cont" className="nav-ghost">Contul meu</Link>
          ) : (
            <Link href="/autentificare" className="nav-ghost">Autentificare</Link>
          )}
          <Link href="/turnee" className="nav-cta">Înscrie-te</Link>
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
        </div>
      </nav>
      <div className="nav-drawer" data-open={open} aria-hidden={!open}>
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} data-active={isActive(item.href)}>
            {item.label}
          </Link>
        ))}
        <div className="drawer-cta-row">
          {isLoggedIn ? (
            <Link href="/cont" className="nav-ghost">Contul meu</Link>
          ) : (
            <Link href="/autentificare" className="nav-ghost">Autentificare</Link>
          )}
          <Link href="/turnee" className="nav-cta">Înscrie-te</Link>
        </div>
      </div>
    </>
  );
}
