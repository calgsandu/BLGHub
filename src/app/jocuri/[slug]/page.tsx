import Link from "next/link";
import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { formatPrize } from "../../lib/tournament/prize";
import { getGamesMap } from "../../lib/db/queries/games";
import {
  getActiveTournaments,
  getPastTournaments,
  type TournamentView,
} from "../../lib/db/queries/tournaments";
import { getLiveMatches } from "../../lib/db/queries/live";
import { tournamentEnrollmentPath } from "../../lib/tournament/registration";
import { ArcadeEmpty } from "../../components/ArcadeEmpty";
import { PlayerRanking } from "../../components/PlayerRanking";
import { roFormat } from "../../lib/datetime";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const GAMES = await getGamesMap();
  const g = GAMES[slug];
  // layout-ul adaugă deja „- BLG Hub” prin `title.template`.
  return g ? { title: `Turnee ${g.name}` } : {};
}

function fmtDate(d: Date | null): string {
  return d
    ? roFormat(d, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : "—";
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
  const upcoming = current.filter((t) => t.gameSlug === slug);
  const finished = past.filter((t) => t.gameSlug === slug);

  const isRunning = (t: TournamentView) =>
    liveIds.has(t.id) || t.status === "full" || (t.startsAt !== null && t.startsAt <= now);

  return (
    <>
      <section className="page-hero">
        <h1>Turnee <span className="accent">{g.name}</span></h1>
        <p>{g.tag}, toate turneele {g.short} de pe BLG Hub.</p>
      </section>

      <div className="ls-wrap">
        {upcoming.length === 0 && finished.length === 0 && (
          <ArcadeEmpty
            title={`Niciun turneu ${g.short} încă`}
            message="Primul turneu pe acest joc apare aici imediat ce e anunțat."
            cta={{ href: "/turnee", label: "Vezi toate turneele" }}
          />
        )}

        {upcoming.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <div>
                <h2 className="ls-title">Active & viitoare</h2>
                <p className="ls-sub">Înscrieri și meciuri {g.short}.</p>
              </div>
            </div>
            <div className="tnt-grid">
              {upcoming.map((tn) => {
                const running = isRunning(tn);
                const isLive = liveIds.has(tn.id);
                return (
                  <article
                    key={tn.id}
                    className="tnt-card"
                    style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
                  >
                    <div className="tnt-poster" style={{ backgroundImage: gameArt(g, "poster") }} />
                    <div className="tnt-top">
                      <span className="tnt-game-tag">{g.short} {tn.mode === "solo" ? "solo" : "echipe"}</span>
                      {isLive && <span className="tnt-pill live"><span className="tnt-live-dot" aria-hidden /> LIVE</span>}
                      {!isLive && tn.status === "closing" && <span className="tnt-pill closing">Se închide curând</span>}
                      {!isLive && tn.status === "open" && <span className="tnt-pill open">Deschis</span>}
                    </div>
                    <div className="tnt-body">
                      <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
                      {tn.description && <p className="tnt-desc">{tn.description}</p>}
                      <div className="tnt-meta">
                        <div>
                          <span className="k">Start</span>
                          <span className="v">{fmtDate(tn.startsAt)}</span>
                        </div>
                        <div>
                          <span className="k">Fond de premii</span>
                          <span className="v big">{formatPrize(tn.prize)}</span>
                        </div>
                      </div>
                      {tn.format && (
                        <div className="caption" style={{ color: "var(--fg-4)" }}>Format: {tn.format}</div>
                      )}
                      {isLive ? (
                        <Link href={`/live/${tn.id}`} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                          Urmărește live →
                        </Link>
                      ) : running ? (
                        <Link href={`/turnee/${tn.slug}`} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                          Vezi bracket →
                        </Link>
                      ) : (
                        <Link href={tournamentEnrollmentPath(tn.slug)} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                          Înscrie-te
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {finished.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <div>
                <h2 className="ls-title">Încheiate</h2>
                <p className="ls-sub">Istoric {g.short}.</p>
              </div>
            </div>
            <div className="tnt-grid">
              {finished.map((tn) => (
                <article
                  key={tn.id}
                  className="tnt-card"
                  style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
                >
                  <div className="tnt-poster" style={{ backgroundImage: gameArt(g, "poster") }} />
                  <div className="tnt-top">
                    <span className="tnt-game-tag">{g.short} {tn.mode === "solo" ? "solo" : "echipe"}</span>
                    <span className="tnt-pill">Încheiat</span>
                  </div>
                  <div className="tnt-body">
                    <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
                    <div className="tnt-meta">
                      <div>
                        <span className="k">Dată</span>
                        <span className="v">{fmtDate(tn.startsAt)}</span>
                      </div>
                      <div className="tnt-meta-wide">
                        <span className="k">Câștigător</span>
                        <span className="v big">{tn.winner ?? "—"}</span>
                      </div>
                    </div>
                    <Link href={`/turnee/${tn.slug}`} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                      Vezi rezultatele →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <PlayerRanking gameSlug={slug} gameName={g.short} limit={10} />
      </div>
    </>
  );
}
