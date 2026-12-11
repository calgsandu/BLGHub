import Link from "next/link";
import { notFound } from "next/navigation";
import { roFormat } from "../../lib/datetime";
import { gameArt } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";
import { abs, breadcrumbs, faqJsonLd, gameAliases, JsonLd, ORG_REF, pageMeta } from "../../lib/seo";
import { SITE_URL } from "../../lib/site";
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

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [GAMES, current, past] = await Promise.all([getGamesMap(), getActiveTournaments(), getPastTournaments()]);
  const g = GAMES[slug];
  if (!g) notFound();

  const aliases = gameAliases(g.slug, g.name, g.short).filter((a) => a !== g.name);
  const synonymHint = slug === "eafc26" ? " (FIFA / EA FC 26)" : slug === "cs2" ? " (CS2)" : aliases[0] ? ` (${aliases[0]})` : "";

  return pageMeta({
    title: `Turnee ${g.name}${slug === "eafc26" ? " (FIFA)" : ""} în Moldova`,
    path: `/jocuri/${slug}`,
    description: `Turnee ${g.name}${synonymHint} în Chișinău și online în Republica Moldova, organizate de BLG Hub: înscrieri deschise, campioni, premii și clasament.`,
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
  const heroLive = hero ? liveMatches.filter((m) => m.tournamentId === hero.id) : [];
  const occupied = hero?.maxSlots && hero.status !== "past" ? await countOccupiedSlots(hero.id) : undefined;
  const rest = upcoming.filter((t) => t.id !== hero?.id);

  const played = finished
    .filter((t): t is typeof t & { startsAt: Date } => t.startsAt !== null)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const champions = played.filter((t) => t.winner).map((t) => `${t.winner} (${t.name})`);
  const formats = [...new Set(played.map((t) => t.format).filter((f): f is string => !!f))];
  const day = (d: Date) => roFormat(d, { day: "numeric", month: "long", year: "numeric" });
  const aliases = gameAliases(g.slug, g.name, g.short);
  const rankingPath = slug === "cs2" ? "/clasament" : `/clasament/${slug}`;

  const faqItems = [
    {
      q: `Cum mă înscriu la un turneu ${g.name} în Moldova?`,
      a: `Creezi un cont pe blghub.md, intri pe pagina turneului ${g.short} activ și apeși „Înscrie-te” (individual sau cu echipa, în funcție de format).${slug === "cs2" ? " Pentru turneele CS2 este recomandată conectarea contului FACEIT din profil." : ""}`,
    },
    {
      q: `Unde se joacă turneele ${g.short} organizate de BLG Hub?`,
      a:
        slug === "cs2"
          ? "Turneele LAN de Counter-Strike 2 se joacă în Chișinău (la iziPlay Gaming Club, str. Independenței 21), iar competițiile online se desfășoară pe FACEIT cu bracket și scoruri live pe blghub.md."
          : `Competițiile ${g.name}${slug === "eafc26" ? " (cunoscut anterior ca FIFA)" : ""} se joacă atât LAN în Chișinău (iziPlay Gaming Club), cât și online, în funcție de ediția anunțată pe pagina turneului.`,
    },
  ];

  const allGameTournaments = [...upcoming, ...finished.slice().reverse()];
  const hasAny = played.length > 0 || upcoming.length > 0;

  return (
    <>
      {hasAny && (
        <JsonLd
          data={[
            {
              "@type": "CollectionPage",
              "@id": abs(`/jocuri/${slug}#page`),
              url: abs(`/jocuri/${slug}`),
              name: `Turnee ${g.name} în Republica Moldova — BLG Hub`,
              inLanguage: "ro-MD",
              isPartOf: { "@id": `${SITE_URL}/#website` },
              about: {
                "@type": "VideoGame",
                name: g.name,
                alternateName: aliases,
                genre: "Esports",
              },
              mainEntity: { "@id": abs(`/jocuri/${slug}#events`) },
            },
            {
              "@type": "ItemList",
              "@id": abs(`/jocuri/${slug}#events`),
              name: `Turnee ${g.name} organizate de BLG Hub în Moldova`,
              numberOfItems: allGameTournaments.length,
              itemListElement: allGameTournaments.map((t, i) => ({
                "@type": "ListItem",
                position: i + 1,
                item: {
                  "@type": "SportsEvent",
                  name: t.name,
                  url: abs(`/turnee/${t.slug}`),
                  sport: g.name,
                  ...(t.startsAt ? { startDate: t.startsAt.toISOString() } : {}),
                  organizer: ORG_REF,
                },
              })),
            },
            faqJsonLd(faqItems),
            breadcrumbs([
              { name: "Turnee", path: "/turnee" },
              { name: g.name, path: `/jocuri/${slug}` },
            ]),
          ]}
        />
      )}
      <PosterHero art={gameArt(g, "banner") ?? pageArt("turnee")} title={`Turnee ${g.name}`}>
        {hero ? (
          <TournamentPoster
            tn={hero}
            g={g}
            now={now}
            running={running(hero)}
            live={heroLive.length > 0}
            liveMatchId={heroLive.length === 1 ? heroLive[0].matchId : undefined}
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
        {hasAny && (
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Turnee {g.name} la BLG Hub Moldova</h2>
            </div>
            <div className="post-body">
              <p>
                {played.length > 0
                  ? played.length === 1
                    ? <>BLG Hub a organizat un turneu {g.name}{slug === "eafc26" ? " (EA FC 26 / FIFA)" : ""} în Republica Moldova, pe {day(played[0].startsAt)}.</>
                    : <>BLG Hub a organizat {played.length} turnee {g.name}{slug === "eafc26" ? " (EA FC 26 / FIFA)" : ""} în Republica Moldova, primul pe {day(played[0].startsAt)}.</>
                  : <>Primul turneu {g.name} BLG Hub din Moldova e deja anunțat.</>}
                {upcoming.length > 0 && <> {upcoming.length === 1 ? "Un turneu e acum deschis" : `${upcoming.length} turnee sunt acum deschise`} sau în desfășurare.</>}
                {formats.length > 0 && <> Formate jucate: {formats.join(", ")}.</>}
              </p>
              {champions.length > 0 && (
                <p>{champions.length === 1 ? "Campion" : "Campioni"}: {champions.join("; ")}.</p>
              )}
              <p>
                Fiecare turneu are pagina lui cu bracket, rezultate și podium, iar punctele BLG câștigate intră în{" "}
                <Link href={rankingPath}>clasamentul {g.short} Moldova</Link>. Recap-urile turneelor sunt pe{" "}
                <Link href="/blog">blog</Link>.
              </p>
              {faqItems.map((f) => (
                <div key={f.q}>
                  <h3>{f.q}</h3>
                  <p>{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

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
