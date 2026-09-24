import Link from "next/link";
import { getGamesMap } from "../../../lib/db/queries/games";
import { getTournamentDetail } from "../../../lib/db/queries/tournaments";
import { countOccupiedSlots } from "../../../lib/db/queries/enrollment";
import { tournamentArt } from "../../../lib/steam";
import { formatPrize } from "../../../lib/tournament/prize";
import { roFormat } from "../../../lib/datetime";

const fmtDay = (d: Date) => roFormat(d, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const fmtTime = (d: Date) => roFormat(d, { hour: "2-digit", minute: "2-digit" });

/** Fișa turneului din lateralul paginilor de înscriere: ce, când, cât, câte locuri. */
export async function EnrollSummary({
  slug,
  checkin,
}: {
  slug: string;
  checkin: { opensAt: Date; closesAt: Date } | null;
}) {
  const tn = await getTournamentDetail(slug);
  if (!tn) return null;
  const [GAMES, occupied] = await Promise.all([
    getGamesMap(),
    tn.maxSlots ? countOccupiedSlots(tn.id) : Promise.resolve(null),
  ]);
  const g = GAMES[tn.gameSlug];
  const unit = tn.mode === "solo" ? "jucători" : "echipe";

  const facts: { k: string; v: string; gold?: boolean }[] = [
    { k: "Start", v: tn.startsAt ? fmtDay(tn.startsAt) : "" },
    { k: "Check-in", v: checkin ? `${fmtTime(checkin.opensAt)} – ${fmtTime(checkin.closesAt)}` : "" },
    { k: "Format", v: tn.format ?? "" },
    { k: "Fond de premii", v: formatPrize(tn.prize, ""), gold: true },
    { k: "Taxă", v: tn.entryFee ?? "" },
    { k: "Locație", v: tn.location ?? "" },
  ].filter((f) => f.v);

  return (
    <aside className="enr-sum" style={{ ["--card-tint" as string]: g?.tint ?? "#6B5797" } as React.CSSProperties}>
      <div className="enr-sum-art" style={{ backgroundImage: tournamentArt(tn, g, "poster") }}>
        <span className="tdx-pill game">{g?.short ?? tn.gameSlug} {tn.mode === "solo" ? "solo" : "echipe"}</span>
      </div>
      <div className="enr-sum-body">
        <Link href={`/turnee/${tn.slug}`} className="enr-sum-name td-name-link">{tn.name}</Link>
        <dl className="enr-sum-facts">
          {facts.map((f) => (
            <div key={f.k}>
              <dt>{f.k}</dt>
              <dd className={f.gold ? "gold" : undefined}>{f.v}</dd>
            </div>
          ))}
        </dl>
        {tn.maxSlots && occupied != null && (
          <div className="enr-sum-slots">
            <div>
              <span>Locuri ocupate</span>
              <b>{occupied}/{tn.maxSlots} {unit}</b>
            </div>
            <span className="tnt-bar" aria-hidden>
              <span className="tnt-bar-fill" style={{ display: "block", width: `${Math.min(100, (occupied / tn.maxSlots) * 100)}%` }} />
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
