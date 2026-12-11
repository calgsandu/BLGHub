import Link from "next/link";
import { Hero } from "./components/Hero";
import { Tournaments } from "./components/Tournaments";
import { LiveStrip } from "./components/LiveStrip";
import { Bracket } from "./components/Bracket";
import { Winners } from "./components/Winners";
import { BlogStrip } from "./components/BlogStrip";
import { Newsletter } from "./components/Newsletter";
import { TeamReveal } from "./components/TeamReveal";
import { PlayerRanking } from "./components/PlayerRanking";
import { Partners } from "./components/Partners";
import { DiscordCTA } from "./components/DiscordCTA";
import { getRosterPlayers } from "./lib/db/queries/roster";
import { getGamesMap, getGameSlugsWithTournaments } from "./lib/db/queries/games";
import { getActiveTournaments, getPastTournaments } from "./lib/db/queries/tournaments";
import { abs, JsonLd, pageMeta, SITE_DESCRIPTION } from "./lib/seo";
import { FOUNDER, SITE_NAME, SITE_URL } from "./lib/site";

// ISR instead of force-dynamic: these pages read no session, so every visitor
// gets the same HTML. Admin mutations call revalidatePath; this TTL is the
// backstop. force-dynamic also disabled the fetch cache (FACEIT calls) site-wide.
export const revalidate = 30;

// "BLG Hub" singur pierde query-ul "blg hub" în fața BLG (avocați, logistică) și
// blghub.app; doar homepage-ul primește ambele scrieri + nișa.
const HOME_TITLE = "BLG Hub (blghub) — turnee esports în Moldova | CS2, EA FC 26";
const HOME_SHARE_TITLE = "BLG Hub (blghub) — esports în Moldova";
const base = pageMeta({ path: "/", description: SITE_DESCRIPTION });
export const metadata = {
  ...base,
  title: { absolute: HOME_TITLE },
  openGraph: { ...base.openGraph, title: HOME_SHARE_TITLE },
  twitter: { ...base.twitter, title: HOME_SHARE_TITLE },
};

export default async function Home() {
  const [roster, GAMES, playedSlugs, activeTns, pastTns] = await Promise.all([
    getRosterPlayers(),
    getGamesMap(),
    getGameSlugsWithTournaments(),
    getActiveTournaments(),
    getPastTournaments(),
  ]);
  const activeGames = Object.values(GAMES).filter((g) => playedSlugs.has(g.slug));

  return (
    <>
      <JsonLd
        data={{
          "@type": "WebPage",
          "@id": abs("/#webpage"),
          url: SITE_URL,
          name: HOME_TITLE,
          description: SITE_DESCRIPTION,
          inLanguage: "ro-MD",
          isPartOf: { "@id": `${SITE_URL}/#website` },
          about: { "@id": `${SITE_URL}/#organization` },
          primaryImageOfPage: {
            "@type": "ImageObject",
            url: `${SITE_URL}/icon-512.png`,
            width: 512,
            height: 512,
          },
        }}
      />
      <Hero />
      <div className="ls-wrap">
        <Tournaments limit={4} />
        <LiveStrip />
        <Bracket />
        <Winners />
        <section className="ls-section">
          <div className="ls-head">
            <div>
              <h2 className="ls-title">Echipa BLG Hub</h2>
            </div>
            <Link href="/echipa" className="ls-ghost-btn">Vezi toată echipa →</Link>
          </div>
          <TeamReveal players={roster} />
        </section>
        <DiscordCTA />
        <PlayerRanking limit={10} />
        <Partners />
        <BlogStrip limit={3} />

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Esports în Republica Moldova</h2>
            <Link href="/despre" className="ls-ghost-btn">Despre {SITE_NAME} →</Link>
          </div>
          <div className="post-body">
            <p>
              <strong>{SITE_NAME}</strong> (blghub.md), fondat în Chișinău de {FOUNDER}, organizează turnee esports
              offline (LAN la iziPlay Gaming Club, str. Independenței 21) și competiții online pe FACEIT pentru
              jucătorii din Republica Moldova
              {pastTns.length > 0 && (
                <> — cu {pastTns.length} {pastTns.length === 1 ? "turneu încheiat" : "turnee încheiate"}{activeTns.length > 0 ? ` și ${activeTns.length} cu înscrieri active` : ""}</>
              )}
              . Înscrierea, bracket-urile, scorurile live, <Link href="/clasament">clasamentul FACEIT CS2 Moldova</Link>{" "}
              și <Link href="/jucatori">profilurile jucătorilor</Link> sunt actualizate direct pe platformă.
            </p>
            {activeGames.length > 0 && (
              <div className="seo-hub-pills">
                {activeGames.map((g) => (
                  <Link key={g.slug} href={`/jocuri/${g.slug}`} className="seo-hub-pill">
                    Turnee {g.name} →
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <Newsletter />
      </div>
    </>
  );
}
