import { getGamesMap } from "../lib/db/queries/games";
import { getPublicBrackets } from "../lib/db/queries/live";
import type { PublicMatch } from "../lib/tournament/live";
import { Poller } from "../components/Poller";

export const dynamic = "force-dynamic";

export const metadata = { title: "Bracket-uri — BLG Hub" };

function MatchCard({ m, accent }: { m: PublicMatch; accent?: "live" | "final" }) {
  const numA = typeof m.sa === "number";
  const numB = typeof m.sb === "number";
  const aWin = numA && numB && (m.sa as number) > (m.sb as number);
  const bWin = numA && numB && (m.sb as number) > (m.sa as number);
  return (
    <div className={`bk-match ${accent ?? ""}`} style={{ position: "relative" }}>
      <div className="bk-row">
        <span className={`bk-name ${aWin ? "win" : m.a === "?" || m.a === "TBD" ? "muted" : ""}`}>{m.a}</span>
        <span className={`bk-score ${m.a === "?" || m.a === "TBD" ? "muted" : ""}`}>{m.sa}</span>
      </div>
      <div className="bk-row">
        <span className={`bk-name ${bWin ? "win" : m.b === "?" || m.b === "TBD" ? "muted" : ""}`}>{m.b}</span>
        <span className={`bk-score ${m.b === "?" || m.b === "TBD" ? "muted" : ""}`}>{m.sb}</span>
      </div>
      {m.live && <span className="bk-live"><span className="pulse" />LIVE</span>}
      {accent === "final" && <span className="bk-trophy">🏆</span>}
    </div>
  );
}

export default async function BracketPage() {
  const [GAMES, brackets] = await Promise.all([getGamesMap(), getPublicBrackets()]);
  return (
    <>
      <Poller />
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Bracket-uri <span className="accent">Active</span></h1>
        <p>Toate competițiile în desfășurare. Sferturi, semifinale, finale — pe fiecare joc, în timp real.</p>
      </section>

      <div className="ls-wrap">
        {brackets.length === 0 && (
          <section className="ls-section"><div className="ls-head"><div><h2 className="ls-title">Niciun bracket activ</h2><p className="ls-sub">Bracket-urile apar aici când un turneu e generat.</p></div></div></section>
        )}
        {brackets.map((b) => {
          const g = GAMES[b.game];
          return (
            <section className="ls-section" key={b.tournamentId}>
              <div className="ls-head">
                <div>
                  <div className="ls-eyebrow">{g?.short ?? b.game} · {b.title.length > 24 ? b.title.slice(0, 24) : b.title}</div>
                  <h2 className="ls-title">{b.title}</h2>
                  <p className="ls-sub">{b.format}</p>
                </div>
              </div>
              <div className="bracket-full">
                <div className="rounds">
                  {b.rounds.map((r) => {
                    const isFinal = r.label === "Finală";
                    return (
                      <div className="round" key={r.label}>
                        <div>
                          <div className="round-label">{r.label}</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: isFinal ? 16 : 24 }}>
                            {r.matches.map((m, i) => (
                              <MatchCard
                                key={i}
                                m={m}
                                accent={m.live ? "live" : isFinal ? "final" : undefined}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
