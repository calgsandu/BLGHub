import Link from "next/link";
import { Trophy } from "lucide-react";
import { getGames } from "../lib/db/queries/games";
import { getFormats } from "../lib/db/queries/formats";
import { getPlayers } from "../lib/db/queries/players";
import { getTeams } from "../lib/db/queries/teams";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { CountUp } from "./CountUp";
import { requireAdmin } from "../lib/auth/session";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  open: "Deschis", closing: "Se închide", full: "Plin", past: "Trecut",
};

export default async function AdminDashboard() {
  await requireAdmin();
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
    <div className="adm-dashboard">
      <div className="adm-hero">
        <div>
          <h1>Admin Hub</h1>
        </div>
        <div className="adm-hero-actions">
          <Link href="/admin/tournaments/new" className="adm-btn adm-btn-primary">Turneu nou</Link>
          <Link href="/admin/registrations?status=pending" className="adm-btn adm-btn-ghost">Înscrieri pending</Link>
        </div>
      </div>

      <div className="adm-stats adm-stats-compact">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="adm-stat">
            <div className="adm-stat-num"><CountUp value={s.num} /></div>
            <div className="adm-stat-label">{s.label}</div>
          </Link>
        ))}
      </div>

      <section className="adm-panel">
        <div className="adm-section-head">
          <h2>Turnee active</h2>
          <Link href="/admin/tournaments" className="adm-rowlink">Vezi toate</Link>
        </div>

        {recent.length === 0 ? (
          <div className="adm-empty">
            <Trophy size={28} aria-hidden />
            <p>Niciun turneu activ încă.</p>
            <Link href="/admin/tournaments/new" className="adm-btn adm-btn-ghost adm-btn-sm">Creează primul turneu</Link>
          </div>
        ) : (
          <div className="adm-table-wrap is-flat">
            <table className="adm-table adm-table-ops">
              <thead>
                <tr><th>Turneu</th><th>Joc</th><th>Status</th><th>Acțiuni</th></tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/admin/tournaments/${t.id}`} className="adm-strong-link">{t.name}</Link>
                      <span className="adm-subline">{t.mode === "team" ? "Echipe" : "Solo"}, {t.prize ?? "fără premiu setat"}</span>
                    </td>
                    <td className="muted">{t.gameSlug}</td>
                    <td><span className={`adm-badge is-${t.status}`}>{STATUS_LABEL[t.status] ?? t.status}</span></td>
                    <td>
                      <div className="adm-ops">
                        <Link href={`/admin/tournaments/${t.id}/bracket`}>Bracket</Link>
                        <Link href={`/admin/tournaments/${t.id}/live`}>Meciuri</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
