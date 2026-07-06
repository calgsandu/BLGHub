import Link from "next/link";
import { getCs2Stats } from "../lib/faceit/client";

/** Server component: statistici CS2 de pe FACEIT pentru un jucător legat. */
export async function FaceitStatsCard({
  faceitId, elo, level, showLinkCta = true,
}: {
  faceitId: string | null;
  elo: number | null;
  level: number | null;
  showLinkCta?: boolean;
}) {
  if (!faceitId) {
    if (!showLinkCta) return null;
    return (
      <section className="acc-card">
        <div className="acc-card-head">
          <h2 className="acc-card-title">Statistici CS2</h2>
        </div>
        <div className="acc-empty-box">
          <p className="acc-empty">Leagă-ți contul FACEIT ca să-ți vezi statisticile aici.</p>
        </div>
      </section>
    );
  }

  const stats = await getCs2Stats(faceitId);

  return (
    <section className="acc-card">
      <div className="acc-card-head">
        <h2 className="acc-card-title">Statistici CS2</h2>
        {level != null && <span className={`lvl-badge lvl-${level}`}>LVL {level}</span>}
      </div>
      <div className="acc-stats-grid">
        <div className="acc-stat-box"><b>{elo ?? "—"}</b><span>ELO</span></div>
        <div className="acc-stat-box"><b>{stats?.matches ?? "—"}</b><span>Meciuri</span></div>
        <div className="acc-stat-box"><b>{stats ? `${stats.winRate}%` : "—"}</b><span>Win rate</span></div>
        <div className="acc-stat-box"><b>{stats?.kd ?? "—"}</b><span>K/D</span></div>
        <div className="acc-stat-box"><b>{stats ? `${stats.hsPercent}%` : "—"}</b><span>HS%</span></div>
      </div>
      <Link
        href="https://www.faceit.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="acc-cardlink"
      >
        Vezi pe FACEIT →
      </Link>
    </section>
  );
}
