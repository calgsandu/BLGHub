import Link from "next/link";
import { tournamentArt } from "../lib/steam";
import type { GameView } from "../lib/db/transforms";
import type { TournamentView } from "../lib/db/queries/tournaments";
import { tournamentEnrollmentPath } from "../lib/tournament/registration";
import { formatPrize } from "../lib/tournament/prize";
import { roFormat } from "../lib/datetime";

export function TournamentFeatured({ tn, g, badge }: { tn: TournamentView; g: GameView; badge?: string }) {
  const dateStr = tn.startsAt
    ? roFormat(tn.startsAt, { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })
    : "—";
  return (
    <div
      className="tnt-featured"
      style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
    >
      <div className="tnt-featured-art" style={{ backgroundImage: tournamentArt(tn, g, "poster") }}>
        <span className="tnt-featured-badge">{badge ?? "★ Turneul săptămânii"}</span>
      </div>
      <div className="tnt-featured-body">
        <span className="tnt-featured-tag">
          {g.short} {tn.mode === "solo" ? "1v1 solo" : "echipe"}
        </span>
        <Link href={`/turnee/${tn.slug}`} className="td-name-link" style={{ textDecoration: "none" }}>
          <h3>{tn.name}</h3>
        </Link>
        {tn.description && <p className="tnt-featured-desc">{tn.description}</p>}
        <div className="tnt-featured-stats">
          <div>
            <span className="k">Start</span>
            <span className="v">{dateStr}</span>
          </div>
          <div>
            <span className="k">Fond de premii</span>
            <span className="v prize">{formatPrize(tn.prize)}</span>
          </div>
          {tn.maxSlots && (
            <div>
              <span className="k">Locuri</span>
              <span className="v">{tn.maxSlots}</span>
            </div>
          )}
        </div>
        <Link href={tournamentEnrollmentPath(tn.slug)} className="btn-primary tnt-featured-cta">
          Înscrie-te<span className="arrow">→</span>
        </Link>
      </div>
    </div>
  );
}
