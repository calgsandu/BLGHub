import Link from "next/link";
import { tournamentArt } from "../lib/steam";
import { bgUrl } from "../lib/img";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments } from "../lib/db/queries/tournaments";
import { tournamentEnrollmentPath } from "../lib/tournament/registration";
import { formatPrize } from "../lib/tournament/prize";
import { TournamentEmptyState } from "./TournamentEmptyState";
import { TournamentFeatured } from "./TournamentFeatured";
import { roFormat } from "../lib/datetime";

export async function Tournaments({ limit }: { limit?: number }) {
  const GAMES = await getGamesMap();
  const all = await getActiveTournaments();
  const list = limit ? all.slice(0, limit) : all;
  const featuredGame = list.length === 1 ? GAMES[list[0].gameSlug] : undefined;
  return (
    <section id="inscrieri" className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Turnee deschise</h2>
        </div>
        <Link href="/turnee" className="ls-ghost-btn">Vezi toate →</Link>
      </div>
      {list.length === 0 ? (
        <TournamentEmptyState />
      ) : list.length === 1 && featuredGame ? (
        <TournamentFeatured tn={list[0]} g={featuredGame} badge="★ Turneu activ" />
      ) : (
      <div className="tnt-grid">
        {list.map((tn) => {
          const g = GAMES[tn.gameSlug];
          if (!g) return null;
          const unit = tn.mode === "solo" ? "jucători" : "echipe";
          const dateStr = tn.startsAt
            ? roFormat(tn.startsAt, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
            : "—";
          const posterBg = tournamentArt(tn, g, "poster");
          const posterSrc = bgUrl(posterBg);
          return (
            <article
              key={tn.id}
              className="tnt-card"
              style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
            >
              <div className="tnt-poster" style={posterSrc ? undefined : { backgroundImage: posterBg }}>
                {posterSrc && (
                  <img
                    className="card-cover-img"
                    src={posterSrc}
                    alt={`${tn.name} — turneu ${g.name} Moldova`}
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </div>
              <div className="tnt-top">
                <span className="tnt-game-tag">{g.short} {tn.mode === "solo" ? "solo" : "echipe"}</span>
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
                    <span className="v big">{formatPrize(tn.prize)}</span>
                  </div>
                </div>
                {tn.maxSlots && (
                  <div className="tnt-bar-meta">
                    <span>Max {tn.maxSlots} {unit}</span>
                  </div>
                )}
                <Link href={tournamentEnrollmentPath(tn.slug)} className="tnt-cta" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
                  Înscrie-te
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </section>
  );
}
