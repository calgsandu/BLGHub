import Link from "next/link";
import { tournamentArt } from "../lib/steam";
import { bgUrl } from "../lib/img";
import type { GameView } from "../lib/db/transforms";
import type { TournamentView } from "../lib/db/queries/tournaments";
import type { LiveMatchView } from "../lib/db/queries/live";
import { checkinWindow } from "../lib/tournament/checkin";
import { tournamentEnrollmentPath } from "../lib/tournament/registration";
import { formatPrize } from "../lib/tournament/prize";
import { roFormat } from "../lib/datetime";

export function fmtTnDate(d: Date | null): string {
  return d
    ? roFormat(d, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : "—";
}

/** Un turneu a început dacă are meci live, e plin sau i-a trecut ora de start. */
export function isRunning(t: TournamentView, liveIds: Set<number>, now: Date): boolean {
  return liveIds.has(t.id) || t.status === "full" || (t.startsAt !== null && t.startsAt <= now);
}

/** Cardul unic pentru turneele curente (/turnee, /jocuri/[slug]). */
export function TournamentCard({
  tn, g, now, running, live = [], occupied,
}: {
  tn: TournamentView;
  g: GameView;
  now: Date;
  running: boolean;
  live?: LiveMatchView[];
  occupied?: number;
}) {
  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const isLive = live.length > 0;
  const liveHref = live.length === 1 ? `/live/${live[0].matchId}` : "/live";
  const win = checkinWindow({ startsAt: tn.startsAt, checkinOpensAt: null, checkinClosesAt: null });
  const checkinSoon = win && now < win.opensAt && !running;
  const posterBg = tournamentArt(tn, g, "poster");
  const posterSrc = bgUrl(posterBg);

  return (
    <article className="tnt-card" style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}>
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
        {isLive && <span className="tnt-pill live">LIVE</span>}
        {!isLive && running && <span className="tnt-pill open">În desfășurare</span>}
        {!isLive && !running && tn.status === "closing" && <span className="tnt-pill closing">Se închide curând</span>}
      </div>
      <div className="tnt-body">
        <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
        {tn.description && <p className="tnt-desc">{tn.description}</p>}
        <div className="tnt-meta">
          <div>
            <span className="k">Start</span>
            <span className="v">{fmtTnDate(tn.startsAt)}</span>
          </div>
          <div>
            <span className="k">Fond de premii</span>
            <span className="v big">{formatPrize(tn.prize)}</span>
          </div>
        </div>

        {isLive && (
          <div className="tnt-live-matches">
            {live.slice(0, 2).map((m) => (
              <Link key={m.matchId} href={`/live/${m.matchId}`} className="tnt-live-row">
                <span className="tnt-live-teams">{m.a} <b>{m.sa}:{m.sb}</b> {m.b}</span>
                {m.roundLabel && <span className="tnt-live-round">{m.roundLabel}</span>}
              </Link>
            ))}
          </div>
        )}

        {tn.maxSlots && occupied != null && (
          <div className="tnt-bar-meta">
            <span>{occupied}/{tn.maxSlots} {unit}</span>
            <span className="tnt-bar" aria-hidden>
              <span className="tnt-bar-fill" style={{ width: `${Math.min(100, (occupied / tn.maxSlots) * 100)}%` }} />
            </span>
          </div>
        )}
        {checkinSoon && (
          <div className="caption" style={{ color: "var(--fg-4)" }}>
            Check-in: {fmtTnDate(win.opensAt)} → {fmtTnDate(win.closesAt)}
          </div>
        )}

        {isLive ? (
          <Link href={liveHref} className="tnt-cta">Urmărește live →</Link>
        ) : running ? (
          <Link href={`/turnee/${tn.slug}`} className="tnt-cta">Vezi turneul →</Link>
        ) : (
          <Link href={tournamentEnrollmentPath(tn.slug)} className="tnt-cta">Înscrie-te</Link>
        )}
      </div>
    </article>
  );
}
