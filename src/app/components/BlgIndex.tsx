import { RankLadder, type RankItem } from "./RankLadder";
import { getBlgIndexRanking } from "../lib/db/queries/ranking";

function scaleBars(values: number[]): (v: number) => number {
  const max = Math.max(...values, 0);
  const min = Math.min(...values, max);
  return (v) => (max === min ? 100 : Math.round(35 + 65 * ((v - min) / (max - min))));
}

export async function BlgIndex({ gameSlug = "cs2", limit = 10 }: { gameSlug?: string; limit?: number }) {
  const rows = await getBlgIndexRanking(gameSlug, limit);
  if (rows.length === 0) return null; // fall back to the other ladders on the page

  const bar = scaleBars(rows.map((r) => r.index));
  const items: RankItem[] = rows.map((r) => ({
    key: r.playerId,
    rank: r.rank,
    name: r.gamertag ?? r.name,
    sub: (
      <>
        {r.country ?? "—"} · {r.events} {r.events === 1 ? "turneu" : "turnee"}
      </>
    ),
    primary: r.index.toLocaleString("en-US"),
    barPct: bar(r.index),
    badge: r.faceitElo ? <span className="lvl-badge lvl-7">{r.faceitElo} ELO</span> : null,
  }));

  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">BLG Index</h2>
          <p className="ls-sub">Puncte din turnee + ELO FACEIT (CS2).</p>
        </div>
      </div>
      <RankLadder items={items} primaryLabel="INDEX" />
    </section>
  );
}
