import { getGamesMap } from "../lib/db/queries/games";
import { getPublicBrackets } from "../lib/db/queries/live";
import { BracketFull } from "../components/BracketFull";
import { Poller } from "../components/Poller";
import { ArcadeEmpty } from "../components/ArcadeEmpty";

export const dynamic = "force-dynamic";

export const metadata = { title: "Bracket-uri - BLG Hub" };

export default async function BracketPage() {
  const [GAMES, brackets] = await Promise.all([getGamesMap(), getPublicBrackets()]);
  return (
    <>
      <Poller />
      <section className="page-hero">
        <h1>Bracket-uri <span className="accent">Active</span></h1>
        <p>Sferturi, semifinale, finale. În timp real.</p>
      </section>

      <div className="ls-wrap">
        {brackets.length === 0 && (
          <ArcadeEmpty
            title="Niciun bracket activ"
            message="Apare când un turneu e generat. Până atunci, un pong."
            cta={{ href: "/turnee", label: "Vezi turneele" }}
          />
        )}
        {brackets.map((b) => {
          const g = GAMES[b.game];
          return (
            <section className="ls-section" key={b.tournamentId}>
              <div className="ls-head">
                <div>
                  <h2 className="ls-title">{b.title}</h2>
                  <p className="ls-sub">{g?.short ?? b.game} · {b.format}</p>
                </div>
              </div>
              <BracketFull bundle={b} />
            </section>
          );
        })}
      </div>
    </>
  );
}
