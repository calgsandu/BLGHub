import Link from "next/link";
import { BlgIndex } from "../components/BlgIndex";
import { Leaderboard } from "../components/Leaderboard";
import { PlayerRanking } from "../components/PlayerRanking";
import { getGames, getGameSlugsWithTournaments } from "../lib/db/queries/games";
import { PosterHero, pageArt } from "../components/PosterHero";
import { pageMeta } from "../lib/seo";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Clasament FACEIT CS2 Moldova",
  path: "/clasament",
  description: "Clasamentul FACEIT CS2 al jucătorilor din Moldova, actualizat din oră în oră, plus BLG Index și clasamentul echipelor din turneele BLG Hub.",
});

export default async function ClasamentPage({
  searchParams,
}: {
  searchParams: Promise<{ joc?: string }>;
}) {
  const { joc } = await searchParams;
  // Tab-uri doar pentru jocurile cu turnee; restul ar arăta un clasament gol.
  const [all, played] = await Promise.all([getGames(), getGameSlugsWithTournaments()]);
  const games = all.filter((g) => played.has(g.slug) || g.slug === "cs2");
  const active =
    games.find((g) => g.slug === joc) ?? games.find((g) => g.slug === "cs2") ?? games[0];

  return (
    <>
      <PosterHero
        art={pageArt("clasament")}
        title="Clasament Moldova"
        tools={
          <div className="tnt-tabs" role="tablist" aria-label="Alege jocul">
            {games.map((g) => (
              <Link
                key={g.slug}
                href={`/clasament?joc=${g.slug}`}
                role="tab"
                aria-selected={active?.slug === g.slug}
                className="tnt-tab"
                data-active={active?.slug === g.slug}
              >
                {g.short}
              </Link>
            ))}
          </div>
        }
      >
        <div className="ph-content">
          {active?.slug === "cs2" && <BlgIndex />}
          <PlayerRanking gameSlug={active?.slug} gameName={active?.short} showHeader={false} />
        </div>
      </PosterHero>

      <div className="ls-wrap">
        <Leaderboard />
      </div>
    </>
  );
}
