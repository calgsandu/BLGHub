import { TeamReveal } from "../components/TeamReveal";
import { getRosterPlayers } from "../lib/db/queries/roster";
import { PosterHero, pageArt } from "../components/PosterHero";
import { pageMeta } from "../lib/seo";

export const revalidate = 300;

export const metadata = pageMeta({
  title: "Echipă",
  path: "/echipa",
  description: "Echipa din spatele BLG Hub: oamenii care organizează turneele esports din Chișinău și online.",
});

export default async function EchipaPage() {
  const roster = await getRosterPlayers();
  return (
    <>
      <PosterHero art={pageArt("echipa")} title="Echipa BLG Hub">
        <div className="ph-content">
          <TeamReveal players={roster} aboveFold />
        </div>
      </PosterHero>
    </>
  );
}
