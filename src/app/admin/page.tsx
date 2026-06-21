import Link from "next/link";
import { getGames } from "../lib/db/queries/games";
import { getFormats } from "../lib/db/queries/formats";
import { getPlayers } from "../lib/db/queries/players";
import { getTeams } from "../lib/db/queries/teams";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  open: "Deschis", closing: "Se închide", full: "Plin", past: "Trecut",
};

function StatIcon() {
  return (
    <svg className="adm-stat-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V10M9 19V5M14 19v-6M19 19V8" />
    </svg>
  );
}

export default async function AdminDashboard() {
  const [games, formats, players, teams, active, past] = await Promise.all([
    getGames(), getFormats(), getPlayers(), getTeams(), getActiveTournaments(), getPastTournaments(),
  ]);

  const stats = [
    { num: active.length, label: "Turnee active", href: "/admin/tournaments" },
    { num: games.length, label: "Jocuri", href: "/admin/games" },
    { num: players.length, label: "Jucători", href: "/admin/players" },
    { num: teams.length, label: "Echipe", href: "/admin/teams" },
    { num: formats.length, label: "Formate", href: "/admin/formats" },
    { num: past.length, label: "Turnee încheiate", href: "/admin/tournaments" },
  ];

  const recent = active.slice(0, 6);

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h1>Panou</h1>
          <p>Privire de ansamblu asupra competițiilor și conținutului.</p>
        </div>
        <Link href="/admin/tournaments/new" className="adm-btn adm-btn-primary">+ Turneu nou</Link>
      </div>

      <div className="adm-stats">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="adm-stat" style={{ textDecoration: "none" }}>
            <StatIcon />
            <div className="adm-stat-num">{s.num}</div>
            <div className="adm-stat-label">{s.label}</div>
          </Link>
        ))}
      </div>

      <div className="adm-page-head" style={{ marginBottom: 14 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "var(--fs-h4)", color: "var(--fg-1)" }}>
          Turnee active
        </h2>
        <Link href="/admin/tournaments" className="adm-rowlink">Vezi toate →</Link>
      </div>

      {recent.length === 0 ? (
        <div className="adm-table-wrap">
          <div className="adm-empty">
            <p>Niciun turneu activ încă.</p>
            <Link href="/admin/tournaments/new" className="adm-btn adm-btn-ghost adm-btn-sm">Creează primul turneu</Link>
          </div>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Turneu</th><th>Joc</th><th>Mod</th><th>Status</th><th>Premiu</th></tr>
            </thead>
            <tbody>
              {recent.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/admin/tournaments/${t.id}`}>{t.name}</Link></td>
                  <td className="muted">{t.gameSlug}</td>
                  <td><span className={`adm-badge ${t.mode === "team" ? "is-team" : "is-solo"}`}>{t.mode === "team" ? "Echipe" : "Solo"}</span></td>
                  <td><span className={`adm-badge is-${t.status}`}>{STATUS_LABEL[t.status] ?? t.status}</span></td>
                  <td className="num">{t.prize ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
