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
import { pageMeta, SITE_DESCRIPTION } from "./lib/seo";

// ISR instead of force-dynamic: these pages read no session, so every visitor
// gets the same HTML. Admin mutations call revalidatePath; this TTL is the
// backstop. force-dynamic also disabled the fetch cache (FACEIT calls) site-wide.
export const revalidate = 30;

// "BLG Hub" singur pierde query-ul "blg hub" in fata BLG (avocati, logistica) si
// blghub.app; doar homepage-ul primeste ambele scrieri + nisa.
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
  const roster = await getRosterPlayers();
  return (
    <>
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
        <Newsletter />
      </div>
    </>
  );
}
