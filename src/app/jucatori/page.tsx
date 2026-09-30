import Link from "next/link";
import { getPointsByPlayer, getPublicPlayers } from "../lib/db/queries/players";
import { PlayerFace } from "../components/PlayerFace";
import { PosterHero, PosterFeature, pageArt, type PosterStat } from "../components/PosterHero";
import { PlayerDirectory } from "./PlayerDirectory";
import { pageMeta } from "../lib/seo";

export const revalidate = 60;
export const metadata = pageMeta({
  title: "Jucători esports din Moldova",
  path: "/jucatori",
  description: "Jucătorii din comunitatea BLG Hub: profiluri, echipe, nivel FACEIT și turneele jucate în esports-ul din Moldova.",
});

export default async function JucatoriPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  // Toată lista vine o dată; căutarea filtrează în browser, pe loc.
  const players = await getPublicPlayers();
  const points = await getPointsByPlayer(players.map((p) => p.id));

  // Eroul: liderul la puncte BLG (la egalitate, ELO-ul mai mare).
  const leader = [...players]
    .filter((p) => (points.get(p.id) ?? 0) > 0)
    .sort((a, b) => (points.get(b.id) ?? 0) - (points.get(a.id) ?? 0) || (b.faceitElo ?? 0) - (a.faceitElo ?? 0))[0];
  const leaderStats: PosterStat[] = leader ? [
    { v: points.get(leader.id) ?? 0, k: "puncte BLG", tone: "prize" },
    ...(leader.faceitElo != null ? [{ v: leader.faceitElo, k: `ELO FACEIT${leader.faceitSkillLevel != null ? `, nivel ${leader.faceitSkillLevel}` : ""}` }] : []),
  ] : [];

  return (
    <>
      <PosterHero
        art={pageArt("jucatori")}
        title="Jucătorii BLG"
      >
        {leader && (
          <PosterFeature
            context="Liderul la puncte BLG"
            headline={leader.gamertag ?? leader.name}
            href={`/jucatori/${leader.slug}`}
            stats={leaderStats}
            actions={<Link href={`/jucatori/${leader.slug}`} className="btn-primary">Vezi profilul<span className="arrow">→</span></Link>}
            media={
              <Link href={`/jucatori/${leader.slug}`} className="ph-face" tabIndex={-1} aria-hidden>
                <PlayerFace photo={leader.avatarUrl} config={leader.avatarConfig} />
              </Link>
            }
          >
            {leader.gamertag && leader.name !== leader.gamertag && <p className="ph-desc">{leader.name}</p>}
          </PosterFeature>
        )}
      </PosterHero>

      <div className="ls-wrap">
        <PlayerDirectory
          initialQuery={q ?? ""}
          players={players.filter((p) => p.slug).map((p) => ({
            id: p.id,
            slug: p.slug!,
            tag: p.gamertag ?? p.name,
            name: p.name,
            faceitNickname: p.faceitNickname,
            faceitElo: p.faceitElo,
            faceitLevel: p.faceitSkillLevel,
            avatarUrl: p.avatarUrl,
            avatarConfig: p.avatarConfig,
            points: points.get(p.id) ?? 0,
          }))}
        />
      </div>
    </>
  );
}
