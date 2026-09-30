import { getGamesMap } from "../lib/db/queries/games";
import { getPublicBrackets } from "../lib/db/queries/live";
import { BracketFull } from "../components/BracketFull";
import { Poller } from "../components/Poller";
import { ArcadeEmpty } from "../components/ArcadeEmpty";
import { PosterHero, pageArt } from "../components/PosterHero";
import { pageMeta } from "../lib/seo";

export const revalidate = 30;

const BRACKET_META = pageMeta({
  title: "Bracket-uri",
  path: "/bracket",
  description: "Bracket-urile turneelor BLG Hub aflate în desfășurare, cu scorurile actualizate pe măsură ce se joacă meciurile.",
});

// Fără bracket activ, pagina e doar jocul Pong: o ținem afară din index până atunci.
export async function generateMetadata() {
  const brackets = await getPublicBrackets();
  return brackets.length ? BRACKET_META : { ...BRACKET_META, robots: { index: false, follow: true } };
}

export default async function BracketPage() {
  const [GAMES, brackets] = await Promise.all([getGamesMap(), getPublicBrackets()]);
  return (
    <>
      <Poller />
      <PosterHero art={pageArt("turnee")} title="Bracket-uri active">
        {brackets.length === 0 && (
          <div className="ph-content">
            <ArcadeEmpty
              title="Niciun bracket activ"
              message="Apare când un turneu e generat. Până atunci, un pong."
              cta={{ href: "/turnee", label: "Vezi turneele" }}
            />
          </div>
        )}
      </PosterHero>

      <div className="ls-wrap">
        {brackets.map((b) => {
          const g = GAMES[b.game];
          return (
            <section className="ls-section" key={b.tournamentId}>
              <div className="ls-head">
                <div>
                  <h2 className="ls-title">{b.title}</h2>
                  <p className="ls-sub">{g?.short ?? b.game}, {b.format}</p>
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
