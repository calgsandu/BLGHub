import Link from "next/link";
import { gameArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments } from "../lib/db/queries/tournaments";
import { tournamentEnrollmentPath } from "../lib/tournament/registration";
import { Winners } from "../components/Winners";
import { TournamentEmptyState } from "../components/TournamentEmptyState";
import { TournamentFeatured } from "../components/TournamentFeatured";

export const dynamic = "force-dynamic";

export const metadata = { title: "Turnee - BLG Hub" };

export default async function TurneePage() {
  const GAMES = await getGamesMap();
  const tournaments = await getActiveTournaments();

  return (
    <>
      <section className="page-hero">
        <h1>Turnee <span className="accent">Esports</span></h1>
        <p>Solo, 1v1 sau pe echipe.</p>
      </section>

      <div className="ls-wrap">
        {tournaments.length === 0 ? (
          <TournamentEmptyState />
        ) : (
          <section id="inscrieri" className="ls-section">
            <div className="ls-head">
              <div>
                <h2 className="ls-title">Înscrieri deschise</h2>
                <p className="ls-sub">Locuri limitate.</p>
              </div>
            </div>
            {GAMES[tournaments[0].gameSlug] && (
              <TournamentFeatured tn={tournaments[0]} g={GAMES[tournaments[0].gameSlug]} />
            )}
            <div className="tnt-grid">
              {tournaments.slice(1).map((tn) => {
                const g = GAMES[tn.gameSlug];
                if (!g) return null;
                const unit = tn.mode === "solo" ? "jucători" : "echipe";
                const dateStr = tn.startsAt
                  ? tn.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
                  : "—";
                return (
                  <article
                    key={tn.id}
                    className="tnt-card"
                    style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
                  >
                    <div className="tnt-poster" style={{ backgroundImage: gameArt(g, "poster") }} />
                    <div className="tnt-top">
                      <span className="tnt-game-tag">{g.short} · {tn.mode === "solo" ? "SOLO" : "ECHIPĂ"}</span>
                      {tn.status === "closing" && <span className="tnt-pill closing">Se închide curând</span>}
                      {tn.status === "open" && <span className="tnt-pill open">Deschis</span>}
                    </div>
                    <div className="tnt-body">
                      <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
                      {tn.description && <p className="tnt-desc">{tn.description}</p>}
                      <div className="tnt-meta">
                        <div>
                          <span className="k">Start</span>
                          <span className="v">{dateStr}</span>
                        </div>
                        <div>
                          <span className="k">Fond de premii</span>
                          <span className="v big">{tn.prize ?? "—"}</span>
                        </div>
                      </div>
                      {tn.format && (
                        <div className="caption" style={{ color: "var(--fg-4)" }}>
                          Format: {tn.format}
                        </div>
                      )}
                      {tn.maxSlots && (
                        <div className="tnt-bar-meta">
                          <span>Max {tn.maxSlots} {unit}</span>
                        </div>
                      )}
                      <Link href={tournamentEnrollmentPath(tn.slug)} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                        Înscrie-te
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <Winners />
      </div>
    </>
  );
}
