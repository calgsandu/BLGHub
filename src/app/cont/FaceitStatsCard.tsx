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
  const cells: ({ k: string; v: string | number } | null)[] = [
    elo != null ? { k: "ELO", v: elo } : null,
    stats ? { k: "Meciuri", v: stats.matches } : null,
    stats ? { k: "Win rate", v: `${stats.winRate}%` } : null,
    stats ? { k: "K/D", v: stats.kd } : null,
    stats ? { k: "HS", v: `${stats.hsPercent}%` } : null,
  ];
  const shown = cells.filter((c) => c !== null);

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
      {shown.length > 0 ? (
        <dl className="fc-stats">
          {shown.map((c) => (
            <div key={c.k}><dt>{c.k}</dt><dd>{c.v}</dd></div>
          ))}
        </dl>
      ) : (
        // Fără date, cinci liniuțe arătau a pagină stricată; o propoziție e mai cinstită.
        <p className="acc-empty">FACEIT n-a trimis încă statistici. Apasă pe reîmprospătare peste câteva minute.</p>
      )}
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
