import Link from "next/link";
import { getGamesMap, getGameSlugsWithTournaments } from "../../lib/db/queries/games";
import {
  getActiveTournaments,
  getPastTournaments,
  type TournamentView,
} from "../../lib/db/queries/tournaments";
import { getLiveMatches } from "../../lib/db/queries/live";
import { countOccupiedSlots } from "../../lib/db/queries/enrollment";
import { Winners } from "../../components/Winners";
import { TournamentEmptyState } from "../../components/TournamentEmptyState";
import { TournamentCard, isRunning } from "../../components/TournamentCard";
import { TournamentPoster } from "../../components/TournamentPoster";
import { PosterHero, pageArt } from "../../components/PosterHero";
import { abs, breadcrumbs, JsonLd, ORG_REF, pageMeta } from "../../lib/seo";
import { SITE_URL } from "../../lib/site";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Turnee esports în Moldova — CS2, EA FC 26, UFC, Clash Royale",
  path: "/turnee",
  description:
    "Turnee esports LAN în Chișinău și online în Republica Moldova: înscrieri deschise, competiții în desfășurare și arhiva campionilor la CS2, EA FC 26 (FIFA), UFC și Clash Royale.",
});

type Phase = "active" | "viitoare";

const phaseOf = (t: TournamentView, liveIds: Set<number>, now: Date): Phase =>
  isRunning(t, liveIds, now) ? "active" : "viitoare";

export default async function TurneePage() {
  const now = new Date();
  const [GAMES, playedSlugs, current, past, liveMatches] = await Promise.all([
    getGamesMap(),
    getGameSlugsWithTournaments(),
    getActiveTournaments(),
    getPastTournaments(),
    getLiveMatches(),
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

  const hero = buckets.viitoare[0] ?? buckets.active[0];
  const heroGame = hero ? GAMES[hero.gameSlug] : undefined;
  const heroRunning = hero ? phaseOf(hero, liveIds, now) === "active" : false;
  const heroLive = hero ? live(hero.id) : [];
  const sections: { phase: Phase; title: string; list: TournamentView[] }[] = [
    { phase: "viitoare", title: "Înscrieri deschise", list: buckets.viitoare.filter((t) => t.id !== hero?.id) },
    { phase: "active", title: "În desfășurare", list: buckets.active.filter((t) => t.id !== hero?.id) },
  ];

  const activeGameHubs = Object.values(GAMES).filter((g) => playedSlugs.has(g.slug));
  const allListed = [...buckets.viitoare, ...buckets.active, ...past.slice().reverse()].slice(0, 20);

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "CollectionPage",
            "@id": abs("/turnee#page"),
            url: abs("/turnee"),
            name: "Turnee esports în Republica Moldova — BLG Hub",
            inLanguage: "ro-MD",
            isPartOf: { "@id": `${SITE_URL}/#website` },
            ...(allListed.length > 0 ? { mainEntity: { "@id": abs("/turnee#list") } } : {}),
          },
          ...(allListed.length > 0
            ? [
                {
                  "@type": "ItemList",
                  "@id": abs("/turnee#list"),
                  name: "Turnee esports organizate de BLG Hub în Moldova",
                  numberOfItems: allListed.length,
                  itemListElement: allListed.map((t, i) => ({
                    "@type": "ListItem",
                    position: i + 1,
                    item: {
                      "@type": "SportsEvent",
                      name: t.name,
                      url: abs(`/turnee/${t.slug}`),
                      sport: GAMES[t.gameSlug]?.name ?? "Esports",
                      ...(t.startsAt ? { startDate: t.startsAt.toISOString() } : {}),
                      organizer: ORG_REF,
                    },
                  })),
                },
              ]
            : []),
          breadcrumbs([{ name: "Turnee", path: "/turnee" }]),
        ]}
      />
      <PosterHero
        art={pageArt("turnee")}
        title="Turnee"
        tools={
          activeGameHubs.length > 0 ? (
            <nav className="tnt-tabs" aria-label="Turnee pe jocuri">
              {activeGameHubs.map((g) => (
                <Link key={g.slug} href={`/jocuri/${g.slug}`} className="tnt-tab">
                  {g.short}
                </Link>
              ))}
            </nav>
          ) : undefined
        }
      >
        {hero && heroGame && (
          <TournamentPoster
            tn={hero}
            g={heroGame}
            now={now}
            running={heroRunning}
            live={heroLive.length > 0}
            liveMatchId={heroLive.length === 1 ? heroLive[0].matchId : undefined}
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

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Competiții LAN în Chișinău și online</h2>
          </div>
          <div className="post-body">
            <p>
              BLG Hub organizează turnee esports în Republica Moldova
              {past.length > 0 && <> ({past.length} {past.length === 1 ? "ediție încheiată" : "ediții încheiate"}{current.length > 0 ? ` și ${current.length} active` : ""})</>}:
              competiții offline (LAN) la iziPlay Gaming Club în Chișinău și turnee online pe FACEIT.
              Rezultatele fiecărui turneu alimentează <Link href="/clasament">clasamentul național</Link> și{" "}
              <Link href="/jucatori">profilurile jucătorilor</Link>.
            </p>
            {activeGameHubs.length > 0 && (
              <div className="seo-hub-pills">
                {activeGameHubs.map((g) => (
                  <Link key={g.slug} href={`/jocuri/${g.slug}`} className="seo-hub-pill">
                    Turnee {g.name} →
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
