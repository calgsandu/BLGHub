import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { FaceitMark } from "../components/BrandMarks";
import { getCs2Stats } from "../lib/faceit/client";
import { refreshFaceit } from "./actions";

/** Server component: statistici CS2 de pe FACEIT pentru un jucător legat. */
export async function FaceitStatsCard({
  faceitId, elo, level, showLinkCta = true, showRefreshAction = true,
}: {
  faceitId: string | null;
  elo: number | null;
  level: number | null;
  showLinkCta?: boolean;
  showRefreshAction?: boolean;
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
        <div className="acc-card-actions">
          {level != null && <span className={`lvl-badge lvl-${level}`}>LVL {level}</span>}
          {showRefreshAction && (
            <form action={refreshFaceit}>
              <button
                type="submit"
                className="acc-icon-btn"
                title="Actualizează statisticile FACEIT"
                aria-label="Actualizează statisticile FACEIT"
              >
                <RefreshCw size={15} aria-hidden />
              </button>
            </form>
          )}
        </div>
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
        className="acc-cardlink acc-cardlink-faceit"
      >
        <FaceitMark />
        Vezi pe FACEIT
      </Link>
    </section>
  );
}
