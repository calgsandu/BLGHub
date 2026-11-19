import Link from "next/link";
import { notFound } from "next/navigation";
import { PlaceMedal } from "../../components/Icons";
import { getGamesMap } from "../../lib/db/queries/games";
import { getTournamentDetail, type TournamentDetailView } from "../../lib/db/queries/tournaments";
import { pageMeta, clip, breadcrumbs, abs, ldImage, ORG_REF, JsonLd } from "../../lib/seo";
import { roFormat } from "../../lib/datetime";
import { formatPrize } from "../../lib/tournament/prize";
import { getBracketForTournament, getLiveMatches } from "../../lib/db/queries/live";
import { countOccupiedSlots } from "../../lib/db/queries/enrollment";
import { PosterHero, PosterFeature, pageArt } from "../../components/PosterHero";
import { TournamentPoster } from "../../components/TournamentPoster";
import { BracketFull } from "../../components/BracketFull";
import type { BracketData } from "../../lib/db/schema";
import { bgImage, cdn, IMG_W } from "../../lib/img";

export const revalidate = 60;

// Lista goală = nimic la build, fiecare URL se cache-uiește ISR la prima vizită.
// Fără funcția asta Next 16 randează ruta dinamic la FIECARE cerere (no-store), deci
// `revalidate` de mai sus era ignorat și Googlebot aștepta după Neon de fiecare dată.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  if (!tn) notFound(); // în metadata: roboții primesc 404 real, nu 200 + noindex
  const g = (await getGamesMap())[tn.gameSlug];
  return pageMeta({
    title: tn.name,
    path: `/turnee/${tn.slug}`,
    description: tournamentSummary(tn, g?.name),
    image: tn.imageUrl ? cdn(tn.imageUrl, IMG_W.social) : null,
  });
}

// O frază pe care Google o poate afișa ca snippet: joc, format, loc, dată, premiu, campion.
function tournamentSummary(tn: TournamentDetailView, gameName?: string): string {
  const when = tn.startsAt ? roFormat(tn.startsAt, { day: "numeric", month: "long", year: "numeric" }) : null;
  const prize = formatPrize(tn.prize, "");
  return clip([
    `Turneu ${gameName ?? "esports"} ${tn.mode === "solo" ? "individual" : "pe echipe"} ${tn.location ? `la ${tn.location}` : "online"}${when ? `, ${when}` : ""}.`,
    prize && `Fond de premii ${prize}.`,
    tn.winner ? `Campion: ${tn.winner}.` : tn.status !== "past" ? "Înscrieri pe BLG Hub." : "",
    tn.description ?? "",
  ].filter(Boolean).join(" "));
}

function tournamentJsonLd(tn: TournamentDetailView, gameName?: string) {
  const path = `/turnee/${tn.slug}`;
  const crumbs = breadcrumbs([{ name: "Turnee", path: "/turnee" }, { name: tn.name, path }]);
  // Google cere startDate pentru un eveniment; fără dată rămân doar firimiturile.
  if (!tn.startsAt) return [crumbs];
  const fee = Number(tn.entryFee?.replace(/[^\d.]/g, "") || NaN);
  const event = {
    "@type": "SportsEvent",
    name: tn.name,
    url: abs(path),
    description: tn.description ?? tournamentSummary(tn, gameName),
    sport: gameName,
    startDate: tn.startsAt.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: tn.location ? "https://schema.org/OfflineEventAttendanceMode" : "https://schema.org/OnlineEventAttendanceMode",
    location: tn.location
      ? { "@type": "Place", name: tn.location, address: { "@type": "PostalAddress", streetAddress: tn.location, addressCountry: "MD" } }
      : { "@type": "VirtualLocation", url: abs(path) },
    ...(tn.imageUrl ? { image: [ldImage(tn.imageUrl)] } : {}),
    organizer: ORG_REF,
    ...(Number.isFinite(fee)
      ? { offers: { "@type": "Offer", price: fee, priceCurrency: "MDL", url: abs(`${path}/inscriere`), availability: tn.status === "past" || tn.status === "full" ? "https://schema.org/SoldOut" : "https://schema.org/InStock" } }
      : {}),
  };
  return [event, crumbs];
}

const PLACE_LABEL: Record<number, string> = { 1: "Campion", 2: "Loc 2", 3: "Loc 3" };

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

  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const now = new Date();
  const liveMatches = await getLiveMatches();
  const isLive = liveMatches.some((m) => m.tournamentId === tn.id);
  const running = tn.status !== "past" && (isLive || tn.status === "full" || (tn.startsAt !== null && tn.startsAt <= now));
  const statusLabel = tn.status === "past" ? "încheiat" : isLive ? "live acum" : running ? "în desfășurare" : "înscrieri deschise";
  const occupied = tn.maxSlots && tn.status !== "past" ? await countOccupiedSlots(tn.id) : undefined;
  const podiumByPlace = new Map(tn.podium.map((p) => [p.place, p]));
  const champ = podiumByPlace.get(1);
  const run = championRun(tn.bracketData ?? null, tn.winner);
  const showScore = tn.scoreMode !== "winner_only";
  const recapParas = (tn.recap ?? "").split("\n").map((p) => p.trim()).filter(Boolean);
  const hasMain = recapParas.length > 0 || tn.gallery.length > 0;
  const hasAside = tn.podium.length > 0 || (run.length > 0 && !!champ);

  // Data, premiul și locurile stau pe poster; aici doar restul, fără celule goale.
  const facts: { k: string; v: string }[] = [
    { k: "Format", v: tn.format ?? "" },
    { k: "Taxă", v: tn.entryFee ?? "" },
    { k: "Locație", v: tn.location ?? "" },
    { k: "Participanți", v: tn.participants != null ? `${tn.participants} ${unit}` : "" },
  ].filter((m) => m.v);

  return (
    <article className="tdx" style={{ ["--card-tint" as string]: g?.tint ?? "#6B5797" } as React.CSSProperties}>
      <JsonLd data={tournamentJsonLd(tn, g?.name)} />
      <PosterHero
        art={pageArt("turnee")}
        title={<Link href="/turnee">← Turnee</Link>}
        titleAs="p"
      >
        {g ? (
          <TournamentPoster
            tn={tn}
            g={g}
            now={now}
            running={running}
            live={isLive}
            occupied={occupied}
            headlineAs="h1"
            desc={tn.description}
            champion={tn.status === "past" ? champ?.name ?? tn.winner ?? undefined : undefined}
            context={`${g.short}, ${tn.mode === "solo" ? "solo" : "pe echipe"}, ${statusLabel}`}
          />
        ) : (
          <PosterFeature headline={tn.name} headlineAs="h1">
            {tn.description && <p className="ph-desc">{tn.description}</p>}
          </PosterFeature>
        )}
      </PosterHero>

      <div className="tdx-wrap">
        {facts.length > 0 && (
          <dl className="tdx-facts">
            {facts.map((m) => (
              <div key={m.k}>
                <dt>{m.k}</dt>
                <dd>{m.v}</dd>
              </div>
            ))}
          </dl>
        )}

        {(hasMain || hasAside) && (
          <div className={`tdx-grid${hasMain && hasAside ? "" : " is-single"}`}>
            {hasMain && (
              <div className="tdx-main">
                {recapParas.length > 0 && (
                  <section className="tdx-block">
                    <h2 className="tdx-h">Recap</h2>
                    <div className="tdx-recap">
                      <p className="lead">{recapParas[0]}</p>
                      {recapParas.slice(1).map((p, i) => <p key={i}>{p}</p>)}
                    </div>
                  </section>
                )}
                {tn.gallery.length > 0 && (
                  <section className="tdx-block">
                    <h2 className="tdx-h">Din sală</h2>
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
            )}

            {hasAside && (
              <aside className="tdx-aside">
                {tn.podium.length > 0 && (
                  <section className="tdx-block">
                    <h2 className="tdx-h">Podium</h2>
                    <ol className="rk-list tdx-podium">
                      {[1, 2, 3].map((place) => {
                        const p = podiumByPlace.get(place);
                        if (!p) return null;
                        return (
                          <li className={`rk-row is-${place}`} key={place}>
                            <span className="rk-row-rank"><PlaceMedal place={place} size={32} /></span>
                            <span className="rk-row-id">
                              <span className="rk-row-name">{p.name}</span>
                              <span className="rk-sub">{p.detail ?? PLACE_LABEL[place]}</span>
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                )}

                {run.length > 0 && champ && (
                  <section className="tdx-block">
                    <h2 className="tdx-h">Drumul campionului</h2>
                    <ol className="rk-list tdx-run">
                      {run.map((st, i) => (
                        <li className={`rk-row ${st.won ? "won" : "lost"}`} key={i}>
                          <span className="rk-row-id">
                            <span className="rk-sub">{st.round}</span>
                            <span className="rk-row-name">vs {st.opp}</span>
                          </span>
                          {showScore && <span className="tdx-run-score">{st.for}–{st.against}</span>}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </aside>
            )}
          </div>
        )}
      </div>

      {/* BRACKET — full-bleed */}
      {bracket && bracket.rounds.length > 0 && (
        <section className="tdx-bracket-sec">
          <div className="tdx-bracket-head">
            <h2 className="tdx-h">Bracket</h2>
          </div>
          <BracketFull bundle={bracket} />
        </section>
      )}

    </article>
  );
}
