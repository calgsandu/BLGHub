import "./admin.css";
import Link from "next/link";
import { requireAdmin } from "../lib/auth/session";
import { LogoutButton } from "../components/LogoutButton";
import { AdminNav } from "./AdminNav";
import { CommandPalette, CommandPaletteTrigger, type CommandItem } from "./CommandPalette";
import { getGames } from "../lib/db/queries/games";
import { getPlayers } from "../lib/db/queries/players";
import { getTeams } from "../lib/db/queries/teams";
import { getTournamentAdminList } from "../lib/db/queries/tournaments";

export const dynamic = "force-dynamic";

async function buildCommandIndex(): Promise<CommandItem[]> {
  const [games, players, teams, tournaments] = await Promise.all([
    getGames(), getPlayers(), getTeams(), getTournamentAdminList(),
  ]);

  const nav: CommandItem[] = [
    { type: "nav", label: "Panou", href: "/admin", keywords: "dashboard acasă" },
    { type: "nav", label: "Jocuri", href: "/admin/games" },
    { type: "nav", label: "Formate", href: "/admin/formats" },
    { type: "nav", label: "Jucători", href: "/admin/players" },
    { type: "nav", label: "Echipe", href: "/admin/teams" },
    { type: "nav", label: "Parteneri", href: "/admin/partners" },
    { type: "nav", label: "Turnee", href: "/admin/tournaments" },
    { type: "nav", label: "Înscrieri", href: "/admin/registrations" },
  ];

  const actions: CommandItem[] = [
    { type: "action", label: "Turneu nou", href: "/admin/tournaments/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Jucător nou", href: "/admin/players/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Echipă nouă", href: "/admin/teams/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Joc nou", href: "/admin/games/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Format nou", href: "/admin/formats/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Partener nou", href: "/admin/partners/new", keywords: "adaugă creează nou" },
  ];

  return [
    ...actions,
    ...nav,
    ...tournaments.map((t): CommandItem => ({
      type: "tournament", label: t.name, sub: t.gameName ?? undefined,
      href: `/admin/tournaments/${t.id}`, keywords: `${t.status} ${t.mode}`,
    })),
    ...players.map((p): CommandItem => ({
      type: "player", label: p.name, sub: p.gamertag ?? undefined,
      href: `/admin/players/${p.id}`, keywords: p.country ?? "",
    })),
    ...teams.map((t): CommandItem => ({
      type: "team", label: t.name, sub: t.tag ?? undefined, href: `/admin/teams/${t.id}`,
    })),
    ...games.map((g): CommandItem => ({
      type: "game", label: g.name, sub: g.slug, href: `/admin/games/${g.id}`, keywords: g.tag,
    })),
  ];
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const initial = (user.email?.[0] ?? "A").toUpperCase();
  const commandIndex = await buildCommandIndex();

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <div className="adm-brand-block">
          <Link href="/admin" className="adm-brand">
            <span className="adm-dot" />
            <span>BLG Admin</span>
          </Link>
          <p>Operațiuni turnee, conținut și înscrieri.</p>
        </div>
        <nav>
          <AdminNav />
        </nav>
        <div className="adm-sidebar-foot">
          <Link href="/" className="adm-home-link">Înapoi la Home</Link>
          <span>BLG Hub · panou de administrare</span>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <span className="adm-kicker">Admin</span>
            <CommandPaletteTrigger />
          </div>
          <div className="adm-topbar-right">
            <span className="adm-user">
              <span className="adm-avatar">{initial}</span>
              {user.email}
            </span>
            <LogoutButton className="adm-btn adm-btn-ghost adm-btn-sm" label="Ieși" />
          </div>
        </header>
        <main className="adm-content">{children}</main>
      </div>
      <CommandPalette index={commandIndex} />
    </div>
  );
}
