import { getGamesMap } from "../../lib/db/queries/games";
import { getActiveTournaments, type TournamentView } from "../../lib/db/queries/tournaments";
import { getLiveMatches } from "../../lib/db/queries/live";
import { countOccupiedSlots } from "../../lib/db/queries/enrollment";
import { Winners } from "../../components/Winners";
import { TournamentEmptyState } from "../../components/TournamentEmptyState";
import { TournamentCard, isRunning } from "../../components/TournamentCard";
import { TournamentPoster } from "../../components/TournamentPoster";
import { PosterHero, pageArt } from "../../components/PosterHero";
import { pageMeta } from "../../lib/seo";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Turnee esports în Moldova",
  path: "/turnee",
  description: "Turnee esports în Moldova: înscrieri deschise, turnee în desfășurare și campionii de până acum. CS2, EA FC 26, UFC și Clash Royale.",
});

type Phase = "active" | "viitoare";

const phaseOf = (t: TournamentView, liveIds: Set<number>, now: Date): Phase =>
  isRunning(t, liveIds, now) ? "active" : "viitoare";

export default async function TurneePage() {
  const now = new Date();
  const [GAMES, current, liveMatches] = await Promise.all([
    getGamesMap(), getActiveTournaments(), getLiveMatches(),
  ]);
  const liveIds = new Set(liveMatches.map((m) => m.tournamentId));

  const buckets: Record<Phase, TournamentView[]> = { active: [], viitoare: [] };
  for (const t of current) if (t.status !== "past") buckets[phaseOf(t, liveIds, now)].push(t);
  const byStart = (a: TournamentView, b: TournamentView) =>
    (a.startsAt?.getTime() ?? Infinity) - (b.startsAt?.getTime() ?? Infinity);
  buckets.viitoare.sort(byStart);

  const occupied = new Map<number, number>();
  for (const t of [...buckets.active, ...buckets.viitoare]) {
    if (t.maxSlots) occupied.set(t.id, await countOccupiedSlots(t.id));
  }
  const live = (id: number) => liveMatches.filter((m) => m.tournamentId === id);

  // ponytail: cu câteva turnee pe sezon, filtrele de fază ascundeau jumătate din
  // listă; acum totul e pe o pagină: erou, deschise, în desfășurare, trecute.
  // Eroul: următorul turneu cu înscrieri deschise; altfel unul care rulează acum.
  const hero = buckets.viitoare[0] ?? buckets.active[0];
  const heroGame = hero ? GAMES[hero.gameSlug] : undefined;
  const heroRunning = hero ? phaseOf(hero, liveIds, now) === "active" : false;
  const sections: { phase: Phase; title: string; list: TournamentView[] }[] = [
    { phase: "viitoare", title: "Înscrieri deschise", list: buckets.viitoare.filter((t) => t.id !== hero?.id) },
    { phase: "active", title: "În desfășurare", list: buckets.active.filter((t) => t.id !== hero?.id) },
  ];

  return (
    <>
      <PosterHero art={pageArt("turnee")} title="Turnee">
        {hero && heroGame && (
          <TournamentPoster
            tn={hero}
            g={heroGame}
            now={now}
            running={heroRunning}
            live={liveIds.has(hero.id)}
            occupied={occupied.get(hero.id)}
            context={heroRunning ? undefined : `Următorul turneu, ${heroGame.short} ${hero.mode === "solo" ? "solo" : "pe echipe"}`}
          />
        )}
      </PosterHero>

      <div className="ls-wrap">
        {!hero && <TournamentEmptyState />}
        {sections.map(({ phase, title, list }) => list.length > 0 && (
          <section key={phase} id={phase === "viitoare" ? "inscrieri" : undefined} className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">{title}</h2>
            </div>
            <div className="tnt-grid">
              {list.map((tn) => {
                const g = GAMES[tn.gameSlug];
                if (!g) return null;
                return (
                  <TournamentCard
                    key={tn.id}
                    tn={tn}
                    g={g}
                    now={now}
                    running={phase === "active"}
                    live={live(tn.id)}
                    occupied={occupied.get(tn.id)}
                  />
                );
              })}
            </div>
          </section>
        ))}

        <Winners />
      </div>
    </>
  );
}
