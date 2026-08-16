"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Gamepad2,
  Handshake,
  LayoutDashboard,
  Newspaper,
  Rows3,
  Shield,
  Star,
  Trophy,
  UserCog,
  Users,
} from "lucide-react";

const I = {
  panel: LayoutDashboard,
  games: Gamepad2,
  formats: Rows3,
  players: Users,
  teams: Shield,
  tournaments: Trophy,
  registrations: ClipboardList,
  partners: Handshake,
  roster: Star,
  blog: Newspaper,
  users: UserCog,
};

const GROUPS: { label: string; items: { href: string; label: string; icon: keyof typeof I; hint?: string }[] }[] = [
  { label: "General", items: [{ href: "/admin", label: "Panou", icon: "panel" }] },
  {
    label: "Operațiuni",
    items: [
      { href: "/admin/tournaments", label: "Turnee", icon: "tournaments" },
      { href: "/admin/registrations", label: "Înscrieri", icon: "registrations" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { href: "/admin/games", label: "Jocuri", icon: "games" },
      { href: "/admin/formats", label: "Formate", icon: "formats" },
      { href: "/admin/players", label: "Jucători", icon: "players" },
      { href: "/admin/teams", label: "Echipe", icon: "teams" },
      { href: "/admin/partners", label: "Parteneri", icon: "partners" },
    ],
  },
  {
    label: "Conținut",
    items: [
      { href: "/admin/roster", label: "Echipa BLG", icon: "roster" },
      { href: "/admin/blog", label: "Blog", icon: "blog" },
    ],
  },
  {
    label: "Acces",
    items: [
      { href: "/admin/utilizatori", label: "Utilizatori", icon: "users" },
    ],
  },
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
              {(() => {
                const Icon = I[it.icon];
                return <Icon aria-hidden size={18} strokeWidth={1.8} />;
              })()}
              <span>
                <strong>{it.label}</strong>
                {it.hint && <small>{it.hint}</small>}
              </span>
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}
