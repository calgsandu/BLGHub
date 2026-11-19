import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";
import { pageMeta } from "../../lib/seo";
import {
  getActiveTournaments,
  getPastTournaments,
  type TournamentView,
} from "../../lib/db/queries/tournaments";
import { getLiveMatches } from "../../lib/db/queries/live";
import { countOccupiedSlots } from "../../lib/db/queries/enrollment";
import { ArcadeEmpty } from "../../components/ArcadeEmpty";
import { PlayerRanking } from "../../components/PlayerRanking";
import { Winners } from "../../components/Winners";
import { TournamentCard, isRunning } from "../../components/TournamentCard";
import { TournamentPoster } from "../../components/TournamentPoster";
import { PosterHero, pageArt } from "../../components/PosterHero";

export const revalidate = 300;

// Lista goală = nimic la build, fiecare URL se cache-uiește ISR la prima vizită.
// Fără funcția asta Next 16 randează ruta dinamic la FIECARE cerere (no-store), deci
// `revalidate` de mai sus era ignorat și Googlebot aștepta după Neon de fiecare dată.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [GAMES, current, past] = await Promise.all([getGamesMap(), getActiveTournaments(), getPastTournaments()]);
  const g = GAMES[slug];
  // layout-ul adaugă deja „- BLG Hub” prin `title.template`.
  if (!g) notFound();
  return pageMeta({
    title: `Turnee ${g.name} în Moldova`,
    path: `/jocuri/${slug}`,
    description: `Turnee ${g.name} în Moldova, organizate de BLG Hub: înscrieri deschise, turnee în desfășurare, campioni și clasament.`,
    // Joc fără niciun turneu = pagină goală; sitemap-ul o sare, asta o scoate și din index.
    noindex: ![...current, ...past].some((t) => t.gameSlug === slug),
  });
}

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [GAMES, current, past, liveMatches] = await Promise.all([
    getGamesMap(), getActiveTournaments(), getPastTournaments(), getLiveMatches(),
  ]);
  const g = GAMES[slug];
  if (!g) notFound();

  const liveIds = new Set(liveMatches.map((m) => m.tournamentId));
  const now = new Date();
  const upcoming = current
    .filter((t) => t.gameSlug === slug)
    .sort((a, b) => (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity));
  const finished = past.filter((t) => t.gameSlug === slug);
  const running = (t: TournamentView) => isRunning(t, liveIds, now);

  // Eroul: următorul turneu pe joc (deschis înaintea celor care rulează), altfel ultimul jucat.
  const hero = upcoming.find((t) => !running(t)) ?? upcoming[0] ?? finished[0];
  const occupied = hero?.maxSlots && hero.status !== "past" ? await countOccupiedSlots(hero.id) : undefined;
  const rest = upcoming.filter((t) => t.id !== hero?.id);

  return (
    <>
      <PosterHero art={gameArt(g, "banner") ?? pageArt("turnee")} title={`Turnee ${g.name}`}>
        {hero ? (
          <TournamentPoster
            tn={hero}
            g={g}
            now={now}
            running={running(hero)}
            live={liveIds.has(hero.id)}
            occupied={occupied}
            context={hero.status === "past" ? `Ultimul turneu ${g.short}` : undefined}
          />
        ) : (
          <div className="ph-content">
            <ArcadeEmpty
              title={`Niciun turneu ${g.short} încă`}
              message="Primul turneu pe acest joc apare aici imediat ce e anunțat."
              cta={{ href: "/turnee", label: "Vezi toate turneele" }}
            />
          </div>
        )}
      </PosterHero>

      <div className="ls-wrap">
        {rest.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Alte turnee {g.short}</h2>
            </div>
            <div className="tnt-grid">
              {rest.map((tn) => (
                <TournamentCard
                  key={tn.id}
                  tn={tn}
                  g={g}
                  now={now}
                  running={running(tn)}
                  live={liveMatches.filter((m) => m.tournamentId === tn.id)}
                />
              ))}
            </div>
          </section>
        )}

        <Winners gameSlug={slug} title="Încheiate" />

        <PlayerRanking gameSlug={slug} gameName={g.short} limit={10} />
      </div>
    </>
  );
}
