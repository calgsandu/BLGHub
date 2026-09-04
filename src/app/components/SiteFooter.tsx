"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { SOCIALS } from "../lib/social";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="ls-footer">
      <div className="ls-wrap">
        <div className="ls-footer-grid">
          <div className="ls-footer-brand">
            <Logo variant="stacked" />
            <p>Casa esportului din Republica Moldova. Turnee reale, premii reale, jucători din Chișinău și de oriunde.</p>
          </div>
          <div className="ls-footer-col">
            <h4>Competiții</h4>
            <Link href="/turnee">Turnee</Link>
            <Link href="/clasament">Clasament</Link>
            <Link href="/bracket">Bracket-uri active</Link>
            <Link href="/live">Streamuri live</Link>
            <Link href="/blog">Recap-uri</Link>
          </div>
          <div className="ls-footer-col">
            <h4>BLG Hub</h4>
            <Link href="/contact">Contact</Link>
            <Link href="/termeni">Termeni & condiții</Link>
            <Link href="/confidentialitate">Confidențialitate</Link>
            <Link href="/cookies">Cookie-uri</Link>
          </div>
          <div className="ls-footer-col">
            <h4>Social</h4>
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.url} target="_blank" rel="me noreferrer">{s.label}</a>
            ))}
          </div>
        </div>
        <div className="ls-footer-legal">© 2026 BLG Hub, Chișinău, Republica Moldova</div>
      </div>
    </footer>
  );
}
