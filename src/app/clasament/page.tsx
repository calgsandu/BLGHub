import Link from "next/link";
import { BlgIndex } from "../components/BlgIndex";
import { Leaderboard } from "../components/Leaderboard";
import { PlayerRanking } from "../components/PlayerRanking";
import { getGames } from "../lib/db/queries/games";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clasament · BLG Hub",
  description: "Clasamentul jucătorilor și echipelor din scena esports a Moldovei.",
};

export default async function ClasamentPage({
  searchParams,
}: {
  searchParams: Promise<{ joc?: string }>;
}) {
  const { joc } = await searchParams;
  const games = await getGames();
  const active =
    games.find((g) => g.slug === joc) ?? games.find((g) => g.slug === "cs2") ?? games[0];

  return (
    <>
      <section className="page-hero">
        <h1>Clasament <span className="accent">Moldova</span></h1>
        <p>Puncte din turnee, per joc.</p>
      </section>

      <div className="ls-wrap">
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

        {active?.slug === "cs2" && <BlgIndex />}
        <PlayerRanking gameSlug={active?.slug} gameName={active?.short} />
        <Leaderboard />
      </div>
    </>
  );
}
