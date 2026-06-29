import { getBlgIndexRanking } from "../lib/db/queries/ranking";

function Crest({ seed }: { seed: string }) {
  return (
    <span className="crest" style={{ background: "var(--blg-purple-600)" }}>
      {seed.slice(0, 2).toUpperCase()}
    </span>
  );
}

export async function BlgIndex({ gameSlug = "cs2", limit = 10 }: { gameSlug?: string; limit?: number }) {
  const rows = await getBlgIndexRanking(gameSlug, limit);
  if (rows.length === 0) return null; // fall back to the other ladders on the page

  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">BLG Index</h2>
          <p className="ls-sub">Puncte din turneele BLG Hub + ELO FACEIT, combinate. Doar jucători din turneele noastre cu cont FACEIT (CS2).</p>
        </div>
      </div>
      <div className="lb-table">
        <div className="lb-head">
          <span>Loc</span>
          <span>Jucător</span>
          <span className="num">Index</span>
          <span className="num">Puncte</span>
          <span className="num">ELO</span>
          <span className="num">Turnee</span>
        </div>
        {rows.map((r) => (
          <div className="lb-row" key={r.playerId}>
            <span className="lb-rank">#{r.rank}</span>
            <span className="lb-team">
              <Crest seed={r.gamertag ?? r.name} />
              <span>
                <span className="lb-name">{r.gamertag ?? r.name}</span>
                {r.country && <span className="lb-tag">{r.country}</span>}
              </span>
            </span>
            <span className="num lb-pts">{r.index}</span>
            <span className="num">{r.totalPoints}</span>
            <span className="num">{r.faceitElo}</span>
            <span className="num">{r.events}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
