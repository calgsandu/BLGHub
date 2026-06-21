"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  panel: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  games: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="11" rx="4.5" /><path d="M7 11v3M5.5 12.5h3" /><circle cx="16" cy="11.5" r="1" /><circle cx="18.5" cy="14" r="1" />
    </svg>
  ),
  formats: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h5M4 18h5M9 6v12M9 12h5M14 12h0M14 12v-6h6M14 12v6h6" />
    </svg>
  ),
  players: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
    </svg>
  ),
  teams: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="8" r="3" /><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M17 14c2.4.5 4 2.3 4 5" />
    </svg>
  ),
  tournaments: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M9.5 13.5 9 18h6l-.5-4.5M7 21h10" />
    </svg>
  ),
};

const GROUPS: { label: string; items: { href: string; label: string; icon: keyof typeof I }[] }[] = [
  { label: "General", items: [{ href: "/admin", label: "Panou", icon: "panel" }] },
  {
    label: "Conținut",
    items: [
      { href: "/admin/games", label: "Jocuri", icon: "games" },
      { href: "/admin/formats", label: "Formate", icon: "formats" },
      { href: "/admin/players", label: "Jucători", icon: "players" },
      { href: "/admin/teams", label: "Echipe", icon: "teams" },
    ],
  },
  { label: "Competiții", items: [{ href: "/admin/tournaments", label: "Turnee", icon: "tournaments" }] },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      {GROUPS.map((g) => (
        <div key={g.label} className="adm-nav-group">
          <div className="adm-nav-label">{g.label}</div>
          {g.items.map((it) => (
            <Link key={it.href} href={it.href} className={`adm-nav-link${isActive(it.href) ? " is-active" : ""}`}>
              {I[it.icon]}
              <span>{it.label}</span>
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}
