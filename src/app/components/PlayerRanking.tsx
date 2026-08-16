import Link from "next/link";
import { MdFlag } from "./Icons";
import { RankLadder, LevelBadge, type RankItem } from "./RankLadder";
import { getPlayerRanking } from "../lib/db/queries/ranking";
import { getMoldovaRanking } from "../lib/faceit/moldova";

// Maps a set of stat values to bar widths, keeping a 35% floor so the lowest
// ranked player still reads as a bar rather than an empty track.
function scaleBars(values: number[]): (v: number) => number {
  const max = Math.max(...values, 0);
  const min = Math.min(...values, max);
  return (v) => (max === min ? 100 : Math.round(35 + 65 * ((v - min) / (max - min))));
}

export async function PlayerRanking({
  limit, gameSlug = "cs2", gameName = "CS2", showHeader = true,
}: {
  limit?: number;
  gameSlug?: string;
  gameName?: string;
  showHeader?: boolean;
}) {
  const blg = await getPlayerRanking(gameSlug);
  // Until tournaments produce BLG points, show a live ladder of Moldovan
  // players ranked by current FACEIT CS2 ELO. FACEIT covers only CS2, so the
  // fallback never applies to other games — those get an empty state instead.
  const useFaceit = blg.length === 0 && gameSlug === "cs2";
  const faceit = useFaceit ? await getMoldovaRanking(limit ? Math.max(limit, 10) : 10) : [];

  const total = useFaceit ? faceit.length : blg.length;
  const Header = showHeader ? (
    <div className="ls-head">
      <div>
        <h2 className="ls-title">Clasament jucători MD</h2>
        <p className="ls-sub">
          {useFaceit
            ? "Live, după ELO FACEIT (CS2)."
            : `Puncte din turnee, după mărimea lor. ${gameName}.`}
        </p>
      </div>
      {limit && total > limit && (
        <Link href={`/clasament?joc=${gameSlug}`} className="ls-ghost-btn">Vezi tot clasamentul →</Link>
      )}
    </div>
  ) : null;

  if (!useFaceit && blg.length === 0) {
    return (
      <section className="ls-section">
        {Header}
        <div className="lb-empty">
          <span className="lb-empty-mark" aria-hidden>⌁</span>
          <div className="lb-empty-text">
            <strong>Clasamentul {gameName} e gol.</strong>
            <span>Primul turneu oficial deschide clasamentul.</span>
          </div>
          <Link href="/turnee" className="ls-ghost-btn">Intră în clasament →</Link>
        </div>
      </section>
    );
  }

  if (useFaceit) {
    const rows = limit ? faceit.slice(0, limit) : faceit;
    if (rows.length === 0) {
      return (
        <section className="ls-section">
          {Header}
          <div className="lb-empty">
            <span className="lb-empty-mark" aria-hidden>⌁</span>
            <div className="lb-empty-text">
              <strong>Clasamentul se încarcă.</strong>
              <span>Nu am putut contacta FACEIT acum, revino în câteva minute.</span>
            </div>
            <Link href="/turnee" className="ls-ghost-btn">Intră în clasament →</Link>
          </div>
        </section>
      );
    }
    const bar = scaleBars(rows.map((r) => r.elo));
    const items: RankItem[] = rows.map((r) => ({
      key: r.playerId,
      rank: r.rank,
      name: r.nickname,
      avatar: r.avatar,
      sub: <><MdFlag size={12} /> Moldova</>,
      primary: r.elo.toLocaleString("en-US"),
      barPct: bar(r.elo),
      badge: <LevelBadge level={r.skillLevel} />,
    }));
    return (
      <section className="ls-section">
        {Header}
        <RankLadder items={items} primaryLabel="ELO" />
      </section>
    );
  }

  const rows = limit ? blg.slice(0, limit) : blg;
  const bar = scaleBars(rows.map((r) => r.totalPoints));
  const items: RankItem[] = rows.map((r) => ({
    key: r.playerId,
    rank: r.rank,
    name: r.gamertag ?? r.name,
    sub: (
      <>
        {r.country ?? "—"}, {r.events} {r.events === 1 ? "turneu" : "turnee"}
      </>
    ),
    primary: r.totalPoints.toLocaleString("en-US"),
    barPct: bar(r.totalPoints),
    badge: r.faceitElo ? <span className="lvl-badge lvl-7">{r.faceitElo} ELO</span> : null,
  }));
  return (
    <section className="ls-section">
      {Header}
      <RankLadder items={items} primaryLabel="Puncte" />
    </section>
  );
}
