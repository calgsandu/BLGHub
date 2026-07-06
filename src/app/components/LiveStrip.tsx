import Link from "next/link";
import { gameArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getLiveMatches } from "../lib/db/queries/live";

export async function LiveStrip() {
  const GAMES = await getGamesMap();
  const live = await getLiveMatches();
  if (live.length === 0) return null;
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Live acum</h2>
        </div>
        <Link href="/live" className="ls-ghost-btn">Toate stream-urile →</Link>
      </div>
      <div className="live-grid">
        {live.map((m) => {
          const g = GAMES[m.game];
          return (
            <article className="live-card" key={m.matchId}>
              <div className="live-banner" style={{ backgroundImage: gameArt(g, "banner") }}>
                <span className="live-tag"><span className="pulse" />LIVE</span>
              </div>
              <div className="live-body">
                <div className="live-meta">
                  {g?.short ?? m.game}
                  {m.roundLabel ? ` · ${m.roundLabel}` : ""}
                </div>
                <div className="live-teams">
                  <div className="lt">
                    <span className="crest" style={{ background: "linear-gradient(135deg,#3A2F4F,#6B5797)" }}>
                      {m.a.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="name">{m.a}</span>
                  </div>
                  {m.scoreMode === "winner_only"
                    ? <div className="ls-score"><span className="sep">vs</span></div>
                    : <div className="ls-score">{m.sa}<span className="sep">—</span>{m.sb}</div>}
                  <div className="lt">
                    <span className="crest" style={{ background: "linear-gradient(135deg,#E2495E,#B83247)" }}>
                      {m.b.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="name">{m.b}</span>
                  </div>
                </div>
                <Link href={`/live/${m.matchId}`} className="live-cta" style={{ display: "grid", placeItems: "center" }}>
                  Vezi meciul →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
