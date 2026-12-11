import Link from "next/link";
import { RankLadder, LevelBadge, type RankItem } from "./RankLadder";
import { getPlayerRanking } from "../lib/db/queries/ranking";
import { getMoldovaRanking } from "../lib/faceit/moldova";
import { getSlugsByFaceit } from "../lib/db/queries/players";
import { PlayerFace } from "./PlayerFace";

// Maps a set of stat values to bar widths, keeping a 35% floor so the lowest
// ranked player still reads as a bar rather than an empty track.
function scaleBars(values: number[]): (v: number) => number {
  const max = Math.max(...values, 0);
  const min = Math.min(...values, max);
  return (v) => (max === min ? 100 : Math.round(35 + 65 * ((v - min) / (max - min))));
}

export async function PlayerRanking({
  limit, gameSlug = "cs2", gameName = "CS2", showHeader = true, title = "Clasament jucători MD",
}: {
  limit?: number;
  title?: string;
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
  // Sursa cifrelor, o dată, sub tabel — nu ca sub-titlu care repetă titlul.
  const note = (
    <p className="rk-note">
      {useFaceit ? "ELO FACEIT live, jucători din Moldova." : `Puncte BLG din turnee ${gameName}, după mărimea turneului.`}
    </p>
  );
  const Header = showHeader ? (
    <div className="ls-head">
      <div>
        <h2 className="ls-title">{title}</h2>
      </div>
      {limit && total > limit && (
        <Link href={gameSlug === "cs2" ? "/clasament" : `/clasament/${gameSlug}`} className="ls-ghost-btn">
          Vezi tot clasamentul →
        </Link>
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
    const slugs = await getSlugsByFaceit(rows.map((r) => ({ id: r.playerId, nickname: r.nickname })));
    const items: RankItem[] = rows.map((r) => ({
      ...(slugs.has(r.playerId)
        ? { href: `/jucatori/${slugs.get(r.playerId)}` }
        : { href: `https://www.faceit.com/en/players/${encodeURIComponent(r.nickname)}`, external: true }),
      key: r.playerId,
      rank: r.rank,
      name: r.nickname,
      avatar: r.avatar,
      primary: r.elo.toLocaleString("en-US"),
      barPct: bar(r.elo),
      badge: <LevelBadge level={r.skillLevel} />,
    }));
    return (
      <section className="ls-section">
        {Header}
        <RankLadder items={items} primaryLabel="ELO" />
        {note}
      </section>
    );
  }

  const rows = limit ? blg.slice(0, limit) : blg;
  const bar = scaleBars(rows.map((r) => r.totalPoints));
  const items: RankItem[] = rows.map((r) => ({
    key: r.playerId,
    rank: r.rank,
    href: r.slug ? `/jucatori/${r.slug}` : undefined,
    name: r.gamertag ?? r.name,
    face: <PlayerFace photo={r.avatarUrl} config={r.avatarConfig} />,
    sub: <>{r.events} {r.events === 1 ? "turneu" : "turnee"}</>,
    primary: r.totalPoints.toLocaleString("en-US"),
    barPct: bar(r.totalPoints),
    badge: r.faceitElo ? <span className="lvl-badge lvl-7">{r.faceitElo} ELO</span> : null,
  }));
  return (
    <section className="ls-section">
      {Header}
      <RankLadder items={items} primaryLabel="Puncte" />
      {note}
    </section>
  );
}
