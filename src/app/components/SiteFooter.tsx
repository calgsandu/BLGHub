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
            <p>BLG Hub (blghub) e casa esportului din Republica Moldova. Turnee reale, premii reale, jucători din Chișinău și de oriunde.</p>
          </div>
          <div className="ls-footer-col">
            <p className="ls-footer-h">Competiții</p>
            <Link href="/turnee">Turnee</Link>
            <Link href="/clasament">Clasament</Link>
            <Link href="/bracket">Bracket-uri active</Link>
            <Link href="/live">Streamuri live</Link>
            <Link href="/blog">Recap-uri</Link>
          </div>
          <div className="ls-footer-col">
            <p className="ls-footer-h">BLG Hub</p>
            <Link href="/despre">Despre noi</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/termeni">Termeni & condiții</Link>
            <Link href="/confidentialitate">Confidențialitate</Link>
            <Link href="/cookies">Cookie-uri</Link>
          </div>
          <div className="ls-footer-col">
            <p className="ls-footer-h">Social</p>
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.url} target="_blank" rel="me noreferrer">{s.label}</a>
            ))}
          </div>
        </div>
        <div className="ls-footer-legal">
          <span>© 2026 BLG Hub (blghub.md), Chișinău, Republica Moldova</span>
          <a className="ls-credit" href="https://tasta.dev">
            <span>Platformă construită de</span>
            <svg width="15" height="15" viewBox="0 0 100 100" aria-hidden="true">
              <mask id="tasta-keycap" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                <rect x="2" y="2" width="96" height="96" rx="18" fill="#fff" />
                <rect x="20" y="20" width="60" height="60" rx="10" stroke="#000" strokeWidth="5" fill="none" />
                <path d="M36 34 H64 V42 H54 V66 H46 V42 H36 Z" fill="#000" />
              </mask>
              <rect x="2" y="2" width="96" height="96" rx="18" fill="currentColor" mask="url(#tasta-keycap)" />
            </svg>
            <b>Tasta</b>
          </a>
        </div>
      </div>
    </footer>
  );
}
