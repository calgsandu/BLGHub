import "./admin.css";
import { requireAdmin } from "../lib/auth/session";
import { LogoutButton } from "../components/LogoutButton";
import { AdminSidebar } from "./Sidebar";
import { CommandPalette, CommandPaletteTrigger, type CommandItem } from "./CommandPalette";
import { getGames } from "../lib/db/queries/games";
import { getPlayers } from "../lib/db/queries/players";
import { getTeams } from "../lib/db/queries/teams";
import { getTournamentAdminList } from "../lib/db/queries/tournaments";

export const dynamic = "force-dynamic";

/** Fără asta toate paginile de admin moșteneau titlul public și tab-urile
 *  arătau identic ("BLG Hub - Casa esportului..."). */
export const metadata = {
  title: { default: "Admin", template: "%s - BLG Admin" },
  robots: { index: false, follow: false },
};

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
    { type: "nav", label: "Echipa BLG", href: "/admin/roster", keywords: "roster echipa blg hub" },
    { type: "nav", label: "Blog", href: "/admin/blog", keywords: "articole recap știri postări" },
    { type: "nav", label: "Utilizatori", href: "/admin/utilizatori", keywords: "conturi admin acces roluri" },
  ];

  const actions: CommandItem[] = [
    { type: "action", label: "Turneu nou", href: "/admin/tournaments/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Jucător nou", href: "/admin/players/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Echipă nouă", href: "/admin/teams/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Joc nou", href: "/admin/games/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Format nou", href: "/admin/formats/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Partener nou", href: "/admin/partners/new", keywords: "adaugă creează nou" },
    { type: "action", label: "Membru roster nou", href: "/admin/roster/new", keywords: "adaugă creează nou echipa blg" },
    { type: "action", label: "Articol nou", href: "/admin/blog/new", keywords: "adaugă creează nou blog recap" },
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
      <AdminSidebar />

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
