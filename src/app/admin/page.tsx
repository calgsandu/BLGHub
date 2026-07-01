import Link from "next/link";
import { Activity, CalendarDays, Radio, Trophy } from "lucide-react";
import { getGames } from "../lib/db/queries/games";
import { getFormats } from "../lib/db/queries/formats";
import { getPlayers } from "../lib/db/queries/players";
import { getTeams } from "../lib/db/queries/teams";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { CountUp } from "./CountUp";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  open: "Deschis", closing: "Se închide", full: "Plin", past: "Trecut",
};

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
  const nextTournament = recent[0];

  return (
    <div className="adm-dashboard">
      <div className="adm-hero">
        <div>
          <span className="adm-kicker">Overview</span>
          <h1>Admin Hub</h1>
          <p>Lucrează dintr-un singur loc: turnee, înscrieri, bracket și update-uri live.</p>
        </div>
        <div className="adm-hero-actions">
          <Link href="/admin/tournaments/new" className="adm-btn adm-btn-primary">Turneu nou</Link>
          <Link href="/admin/registrations?status=pending" className="adm-btn adm-btn-ghost">Înscrieri pending</Link>
          <Link href="/" className="adm-btn adm-btn-ghost">Home</Link>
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

      <div className="adm-grid-main">
        <section className="adm-panel">
          <div className="adm-section-head">
            <div>
              <span className="adm-kicker">Focus</span>
              <h2>Turnee active</h2>
            </div>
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
                        <span className="adm-subline">{t.mode === "team" ? "Echipe" : "Solo"} · {t.prize ?? "fără premiu setat"}</span>
                      </td>
                      <td className="muted">{t.gameSlug}</td>
                      <td><span className={`adm-badge is-${t.status}`}>{STATUS_LABEL[t.status] ?? t.status}</span></td>
                      <td>
                        <div className="adm-ops">
                          <Link href={`/admin/tournaments/${t.id}/bracket`}>Sloturi</Link>
                          <Link href={`/admin/tournaments/${t.id}/live`}>Live</Link>
                          <Link href={`/admin/tournaments/${t.id}/results`}>Rezultate</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="adm-side-stack">
          <section className="adm-panel">
            <div className="adm-section-head">
              <div>
                <span className="adm-kicker">Live</span>
                <h2>Update-uri</h2>
              </div>
              <Radio size={18} aria-hidden />
            </div>
            {nextTournament ? (
              <div className="adm-live-summary">
                <span className="adm-badge is-open">Activ</span>
                <h3>{nextTournament.name}</h3>
                <p>Intră direct în consola live, bracket sau participanți.</p>
                <div className="adm-actions">
                  <Link href={`/admin/tournaments/${nextTournament.id}/live`} className="adm-btn adm-btn-primary adm-btn-sm">Live</Link>
                  <Link href={`/admin/tournaments/${nextTournament.id}/bracket`} className="adm-btn adm-btn-ghost adm-btn-sm">Bracket</Link>
                </div>
              </div>
            ) : (
              <div className="adm-empty is-compact">
                <Radio size={24} aria-hidden />
                <p>Nu există turnee active pentru update-uri live.</p>
              </div>
            )}
          </section>

          <section className="adm-panel">
            <div className="adm-section-head">
              <div>
                <span className="adm-kicker">Scurtături</span>
                <h2>Lucru rapid</h2>
              </div>
              <Activity size={18} aria-hidden />
            </div>
            <div className="adm-quick-list">
              <Link href="/admin/tournaments"><CalendarDays size={16} aria-hidden /> Gestionează turnee</Link>
              <Link href="/admin/registrations?status=pending"><ClipboardIcon /> Verifică înscrieri</Link>
              <Link href="/admin/players">Actualizează jucători</Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function ClipboardIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5h6M9 12h6M9 16h4" />
      <path d="M8 4h8v3H8z" />
      <path d="M6 6H5v15h14V6h-1" />
    </svg>
  );
}
