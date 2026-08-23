import Link from "next/link";
import { Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { PlaceMedal } from "../../components/Icons";
import { getGamesMap } from "../../lib/db/queries/games";
import { formatPrize } from "../../lib/tournament/prize";
import { getTournamentDetail } from "../../lib/db/queries/tournaments";
import { getBracketForTournament } from "../../lib/db/queries/live";
import { BracketFull } from "../../components/BracketFull";
import type { BracketData } from "../../lib/db/schema";
import { roFormat } from "../../lib/datetime";
import { bgImage, IMG_W } from "../../lib/img";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  return { title: tn ? tn.name : "Turneu" };
}

const PLACE_LABEL: Record<number, string> = { 1: "Campion", 2: "Loc 2", 3: "Loc 3" };
const STAGE_ORDER = [2, 1, 3];

// Walks the bracket and reconstructs the champion's run (their matches, in order).
type RunStep = { round: string; opp: string; for: number | string; against: number | string; won: boolean };
function numWin(x: number | string, y: number | string) {
  return typeof x === "number" && typeof y === "number" && x > y;
}
// Matches a podium/winner name to a bracket entry: first significant token in common
// (handles "Blanaru Rareș (iRares)" vs "Blanaru Rareș").
function sameEntrant(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").trim();
  const na = norm(a), nb = norm(b);
  if (!na || !nb) return false;
  return na === nb || na.startsWith(nb) || nb.startsWith(na);
}
function championRun(data: BracketData | null, winner: string | null): RunStep[] {
  if (!data || !winner) return [];
  const steps: RunStep[] = [];
  for (const r of data.rounds) {
    if (r.label === "Finala mică") continue;
    for (const m of r.matches) {
      const aIs = sameEntrant(winner, m.a);
      const bIs = sameEntrant(winner, m.b);
      if (aIs && !bIs) steps.push({ round: r.label, opp: m.b, for: m.sa, against: m.sb, won: numWin(m.sa, m.sb) });
      else if (bIs && !aIs) steps.push({ round: r.label, opp: m.a, for: m.sb, against: m.sa, won: numWin(m.sb, m.sa) });
    }
  }
  return steps;
}

export default async function TournamentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  if (!tn) notFound();

  const GAMES = await getGamesMap();
  const g = GAMES[tn.gameSlug];
  const dbBracket = await getBracketForTournament(tn.id);
  const bracket = tn.bracketData ?? (dbBracket ? { rounds: dbBracket.rounds } : null);

  const hasHeroImage = Boolean(tn.imageUrl);
  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const dateStr = tn.startsAt
    ? roFormat(tn.startsAt, { day: "2-digit", month: "long", year: "numeric" })
    : null;
  const timeStr = tn.startsAt
    ? roFormat(tn.startsAt, { hour: "2-digit", minute: "2-digit" })
    : null;
  const isOpen = tn.status === "open" || tn.status === "closing";
  const podiumByPlace = new Map(tn.podium.map((p) => [p.place, p]));
  const champ = podiumByPlace.get(1);
  const run = championRun(tn.bracketData ?? null, tn.winner);
  const recapParas = (tn.recap ?? "").split("\n").map((p) => p.trim()).filter(Boolean);

  // Only real data makes it into the ribbon — empty "—" cells read as unfinished.
  const ribbon: { k: string; v: string; gold?: boolean }[] = [
    { k: "Data", v: dateStr ? (timeStr ? `${dateStr}, ${timeStr}` : dateStr) : "" },
    { k: tn.participants != null ? "Participanți" : "Locuri", v: tn.participants != null ? `${tn.participants} ${unit}` : tn.maxSlots ? `Max ${tn.maxSlots} ${unit}` : "" },
    { k: "Format", v: tn.format ?? "" },
    { k: "Fond premii", v: formatPrize(tn.prize, ""), gold: true },
    { k: "Taxă", v: tn.entryFee ?? "" },
    { k: "Locație", v: tn.location ?? "" },
  ].filter((m) => m.v);

  return (
    <article className="tdx" style={{ ["--card-tint" as string]: g?.tint ?? "#6B5797" } as React.CSSProperties}>
      {/* HERO */}
      <header className={`tdx-hero ${hasHeroImage ? "has-img" : "no-img"}`}>
        {hasHeroImage ? (
          <div className="tdx-hero-art" style={{ backgroundImage: bgImage(tn.imageUrl, IMG_W.hero) }} aria-hidden />
        ) : (
          <div className="tdx-hero-art tdx-hero-pattern" aria-hidden>
            <div className="tdx-hero-grid" />
            <span className="tdx-hero-glyph">{g?.short ?? tn.gameSlug}</span>
          </div>
        )}
        <div className="tdx-hero-scrim" aria-hidden />
        <div className="tdx-hero-inner">
          <Link href="/turnee" className="tdx-back">← Toate turneele</Link>
          <h1 className="tdx-title">{tn.name}</h1>
          <div className="tdx-hero-tags">
            <span className="tdx-pill game">{g?.short ?? tn.gameSlug} {tn.mode === "solo" ? "solo" : "echipe"}</span>
            {tn.status === "past" ? (
              <span className="tdx-pill done">Încheiat</span>
            ) : (
              <span className="tdx-pill open"><span className="dot" aria-hidden />Înscrieri deschise</span>
            )}
            {champ && (
              <span className="tdx-champ-ribbon">
                <span className="t"><Trophy size={13} className="ico-inline" aria-hidden /> Campion</span>
                <span className="n">{champ.name}</span>
              </span>
            )}
          </div>
          {tn.description && <p className="tdx-desc">{tn.description}</p>}
        </div>
      </header>

      {/* STAT RIBBON */}
      <div className="tdx-ribbon">
        <div className="tdx-ribbon-inner">
          {ribbon.map((m) => (
            <div className={`tdx-ribbon-cell${m.gold ? " gold" : ""}`} key={m.k}>
              <span className="k">{m.k}</span>
              <span className="v">{m.v}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="tdx-body">
        {/* PODIUM */}
        {tn.podium.length > 0 && (
          <section className="tdx-sec">
            <div className="tdx-sec-head">
              <h2 className="tdx-h2">Podium</h2>
            </div>
            <div className="tdx-stage">
              {STAGE_ORDER.map((place) => {
                const p = podiumByPlace.get(place);
                if (!p) return null;
                return (
                  <div className={`tdx-stand tdx-stand-${place}`} key={place}>
                    <div className="tdx-stand-card">
                      <span className="tdx-stand-medal"><PlaceMedal place={place} /></span>
                      <span className="tdx-stand-place-label">{PLACE_LABEL[place] ?? `Loc ${place}`}</span>
                      <span className="tdx-stand-name">{p.name}</span>
                      {p.detail && <span className="tdx-stand-detail">{p.detail}</span>}
                    </div>
                    <div className="tdx-stand-block"><span>{place}</span></div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CHAMPION RUN */}
        {run.length > 0 && champ && (
          <section className="tdx-sec">
            <div className="tdx-sec-head">
              <h2 className="tdx-h2">{champ.name}</h2>
            </div>
            <ol className="tdx-run">
              {run.map((s, i) => (
                <li className={`tdx-run-step ${s.won ? "won" : "lost"}`} key={i}>
                  <span className="tdx-run-round">{s.round}</span>
                  {tn.scoreMode !== "winner_only" && <span className="tdx-run-score">{s.for}<i>–</i>{s.against}</span>}
                  <span className="tdx-run-opp">vs {s.opp}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* RECAP */}
        {recapParas.length > 0 && (
          <section className="tdx-sec">
            <div className="tdx-sec-head">
              <h2 className="tdx-h2">Recap</h2>
            </div>
            <div className="tdx-recap">
              {recapParas.map((p, i) => (
                <p key={i} className={i === 0 ? "lead" : ""}>{p}</p>
              ))}
            </div>
          </section>
        )}

        {/* GALLERY */}
        {tn.gallery.length > 0 && (
          <section className="tdx-sec">
            <div className="tdx-sec-head">
              <h2 className="tdx-h2">Imagini din competiție</h2>
            </div>
            <div className="tdx-gallery">
              {tn.gallery.map((img, i) => (
                <figure className="tdx-shot" key={i}>
                  <div className="tdx-shot-img" style={{ backgroundImage: bgImage(img.url, IMG_W.poster) }} />
                  {img.caption && <figcaption>{img.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* BRACKET — full-bleed */}
      {bracket && bracket.rounds.length > 0 && (
        <section className="tdx-bracket-sec">
          <div className="tdx-bracket-head">
            <h2 className="tdx-h2">Bracket complet</h2>
          </div>
          <BracketFull bundle={bracket} />
        </section>
      )}

      {isOpen && (
        <div className="tdx-cta-wrap">
          <div className="tdx-join">
            <div className="tdx-join-info">
              <span className="k">Înscrieri deschise</span>
              <span className="v">
                {dateStr ? `Start ${dateStr}${timeStr ? `, ${timeStr}` : ""}` : "Locuri limitate"}
              </span>
            </div>
            <Link href={`/turnee/${tn.slug}/inscriere`} className="btn-primary tdx-cta">
              Înscrie-te<span className="arrow">→</span>
            </Link>
          </div>
        </div>
      )}
    </article>
  );
}
