import { RefreshCw } from "lucide-react";
import { getCs2Stats } from "../lib/faceit/client";
import { WinLossStrip } from "../components/StatViz";
import { refreshFaceit } from "./actions";

/** Statisticile CS2 de pe FACEIT, pe toată lățimea contului. Doar valorile reale. */
export async function CsStats({ faceitId }: { faceitId: string }) {
  const stats = await getCs2Stats(faceitId);
  const tiles = stats
    ? [
        { k: "Meciuri", v: stats.matches.toLocaleString("ro-RO") },
        stats.wins != null ? { k: "Victorii", v: stats.wins.toLocaleString("ro-RO") } : null,
        { k: "Win rate", v: `${Math.round(stats.winRate)}%`, tone: stats.winRate >= 50 ? "up" : undefined },
        { k: "K/D", v: stats.kd.toFixed(2), tone: stats.kd >= 1 ? "up" : undefined },
        { k: "Headshot", v: `${Math.round(stats.hsPercent)}%` },
        stats.longestStreak != null ? { k: "Cea mai lungă serie", v: `${stats.longestStreak} victorii` } : null,
      ].filter((t) => t !== null)
    : [];

  return (
    <section className="ac-block cs" aria-labelledby="cs-title">
      <div className="ac-block-head">
        <h2 className="ac-h" id="cs-title">Statistici CS2</h2>
        <form action={refreshFaceit}>
          <button type="submit" className="ac-link cs-refresh" title="Ia datele noi de pe FACEIT">
            <RefreshCw size={14} aria-hidden /> Actualizează
          </button>
        </form>
      </div>
      {tiles.length === 0 ? (
        <p className="ac-note">FACEIT n-a trimis încă statistici. Apasă pe Actualizează peste câteva minute.</p>
      ) : (
        <div className="cs-panel">
          <dl className="cs-tiles">
            {tiles.map((t) => (
              <div key={t.k} data-tone={t.tone}>
                <dt>{t.k}</dt>
                <dd>{t.v}</dd>
              </div>
            ))}
          </dl>
          {stats?.recent && stats.recent.length > 0 && (
            <div className="cs-recent">
              <span>Ultimele {stats.recent.length} meciuri{stats.streak ? `, serie de ${stats.streak} victorii acum` : ""}</span>
              <WinLossStrip form={stats.recent} label="Ultimele meciuri FACEIT" />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
