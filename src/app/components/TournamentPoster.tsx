import Link from "next/link";
import { Trophy } from "./Icons";
import { tournamentArt } from "../lib/steam";
import type { GameView } from "../lib/db/transforms";
import type { TournamentView } from "../lib/db/queries/tournaments";
import { tournamentEnrollmentPath } from "../lib/tournament/registration";
import { formatPrize } from "../lib/tournament/prize";
import { roFormat, TZ } from "../lib/datetime";
import { PosterFeature, PosterMedia, type PosterStat } from "./PosterHero";

const DAY = 86_400_000;

/** Zile calendaristice (Chișinău) până la start: „azi”, „mâine”, „12 zile”. */
export function untilLabel(start: Date, now: Date): string {
  const day = (d: Date) => new Date(d.toLocaleString("en-US", { timeZone: TZ })).setHours(0, 0, 0, 0);
  const n = Math.round((day(start) - day(now)) / DAY);
  if (n <= 0) return "Azi";
  if (n === 1) return "Mâine";
  return `${n} zile`;
}

/** Turneul ca erou al posterului: pe /turnee, /jocuri/[slug] și pe pagina lui. */
export function TournamentPoster({
  tn, g, now, running, occupied, context, headlineAs = "h2", live = false, liveMatchId, desc, champion, championHref,
}: {
  tn: TournamentView & { imageUrl?: string | null };
  g: GameView;
  now: Date;
  running: boolean;
  occupied?: number;
  context?: string;
  headlineAs?: "h1" | "h2";
  live?: boolean;
  /** ID-ul meciului live (când există un singur meci activ); altfel trimite la /live, NU la /live/<tournamentId>. */
  liveMatchId?: number;
  desc?: string | null;
  /** Doar pe turneele încheiate: campionul stă pe poster, nu pierdut mai jos. */
  champion?: string;
  championHref?: string;
}) {
  const done = tn.status === "past";
  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const stats: PosterStat[] = [];
  if (tn.startsAt) {
    stats.push(
      done
        ? { v: roFormat(tn.startsAt, { day: "numeric", month: "short", year: "numeric" }), k: "Încheiat" }
        : running
        ? { v: roFormat(tn.startsAt, { day: "numeric", month: "short" }), k: live ? "Live acum" : "În desfășurare", tone: live ? "live" : undefined }
        : { v: untilLabel(tn.startsAt, now), k: roFormat(tn.startsAt, { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) },
    );
  }
  const prize = formatPrize(tn.prize, "");
  if (prize) stats.push({ v: prize, k: "Fond de premii", tone: "prize" });
  if (tn.maxSlots && !done) {
    stats.push(occupied != null
      ? { v: `${occupied}/${tn.maxSlots}`, k: unit }
      : { v: tn.maxSlots, k: `locuri, ${unit}` });
  }

  const detail = `/turnee/${tn.slug}`;
  const liveHref = liveMatchId ? `/live/${liveMatchId}` : "/live";
  const cta = done ? null : live ? (
    <Link href={liveHref} className="btn-primary">Urmărește live<span className="arrow">→</span></Link>
  ) : running ? (
    headlineAs === "h1" ? null : <Link href={detail} className="btn-primary">Vezi turneul<span className="arrow">→</span></Link>
  ) : (
    <Link href={tournamentEnrollmentPath(tn.slug)} className="btn-primary">
      {tn.mode === "solo" ? "Înscrie-te" : "Înscrie echipa"}<span className="arrow">→</span>
    </Link>
  );
  const art = tournamentArt(tn, g, "banner");

  return (
    <PosterFeature
      context={context ?? `${g.short}, ${tn.mode === "solo" ? "solo" : "pe echipe"}`}
      headline={tn.name}
      headlineAs={headlineAs}
      href={headlineAs === "h1" ? undefined : detail}
      stats={stats}
      actions={cta}
      media={
        art ? (
          <PosterMedia
            image={art}
            href={headlineAs === "h1" ? undefined : detail}
            alt={`${tn.name} — turneu ${g.name} organizat de BLG Hub în Moldova`}
          />
        ) : undefined
      }
    >
      {champion && (
        <p className="ph-champ">
          <Trophy size={32} />
          <span>
            <b>{championHref ? <Link href={championHref}>{champion}</Link> : champion}</b>
            <span>{tn.mode === "solo" ? "Campion" : "Echipa campioană"}</span>
          </span>
        </p>
      )}
      {desc && <p className="ph-desc">{desc}</p>}
    </PosterFeature>
  );
}
