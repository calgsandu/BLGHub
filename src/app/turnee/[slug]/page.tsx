import Link from "next/link";
import { notFound } from "next/navigation";
import { PlaceMedal } from "../../components/Icons";
import { getGamesMap } from "../../lib/db/queries/games";
import { getTournamentDetail, type TournamentDetailView } from "../../lib/db/queries/tournaments";
import { getIndexablePlayerLinks } from "../../lib/db/queries/players";
import { getIndexableTeamLinks } from "../../lib/db/queries/teams";
import {
  pageMeta,
  clip,
  breadcrumbs,
  abs,
  ldImage,
  parseOfferFee,
  resolveEntrantHref,
  ORG_REF,
  JsonLd,
} from "../../lib/seo";
import { roFormat } from "../../lib/datetime";
import { formatPrize } from "../../lib/tournament/prize";
import { getBracketForTournament, getLiveMatches } from "../../lib/db/queries/live";
import { countOccupiedSlots } from "../../lib/db/queries/enrollment";
import { PosterHero, PosterFeature, pageArt } from "../../components/PosterHero";
import { TournamentPoster } from "../../components/TournamentPoster";
import { BracketFull } from "../../components/BracketFull";
import type { BracketData } from "../../lib/db/schema";
import { cdn, IMG_W } from "../../lib/img";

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
    title: tournamentTitle(tn, g?.name),
    path: `/turnee/${tn.slug}`,
    description: tournamentSummary(tn, g?.name),
    image: tn.imageUrl ? cdn(tn.imageUrl, IMG_W.social) : `/turnee/${tn.slug}/opengraph-image`,
  });
}

// „BLG CS2 Cup #1” singur nu spune jocul întreg și nici anul, adică exact ce caută lumea
// („turneu counter-strike 2 moldova”). Descriptorul intră doar dacă titlul complet,
// cu „ - BLG Hub”, rămâne sub ~60 de caractere; altfel Google îl taie oricum.
function tournamentTitle(tn: TournamentDetailView, gameName?: string): string {
  if (!gameName) return tn.name;
  const year = tn.startsAt ? `, ${roFormat(tn.startsAt, { year: "numeric" })}` : "";
  const t = `${tn.name} — turneu ${gameName}${year}`;
  return t.length <= 54 ? t : tn.name;
}

// O frază pe care Google o poate afișa ca snippet: joc, format, loc, dată, premiu, campion.
function tournamentSummary(tn: TournamentDetailView, gameName?: string): string {
  const when = tn.startsAt ? roFormat(tn.startsAt, { day: "numeric", month: "long", year: "numeric" }) : null;
  const prize = formatPrize(tn.prize, "");
  return clip([
    `Turneu ${gameName ?? "esports"} ${tn.mode === "solo" ? "individual" : "pe echipe"} ${tn.location ? `la ${tn.location}` : "online în Moldova"}${when ? `, ${when}` : ""}.`,
    prize && `Fond de premii ${prize}.`,
    tn.winner ? `Campion: ${tn.winner}.` : tn.status !== "past" ? "Înscrieri pe BLG Hub." : "",
    tn.description ?? "",
  ].filter(Boolean).join(" "));
}

function tournamentJsonLd(
  tn: TournamentDetailView,
  gameName: string | undefined,
  linkOf: (name: string | null | undefined) => string | undefined,
) {
  const path = `/turnee/${tn.slug}`;
  const crumbs = breadcrumbs([
    { name: "Turnee", path: "/turnee" },
    ...(gameName ? [{ name: gameName, path: `/jocuri/${tn.gameSlug}` }] : []),
    { name: tn.name, path },
  ]);
  // Google cere startDate pentru un eveniment; fără dată rămân doar firimiturile.
  if (!tn.startsAt) return [crumbs];

  const offerFee = parseOfferFee(tn.entryFee);
  // Google Events validează mai curat când există și endDate (fereastră de 6h în ziua turneului).
  const endDate = new Date(tn.startsAt.getTime() + 6 * 3600_000).toISOString();
  const isChisinau = tn.location ? /chi[șs]in[ăa]u|iziplay/i.test(tn.location) : false;

  const entrantType = tn.mode === "solo" ? "Person" : "SportsTeam";
  const competitorNames =
    tn.podium.length > 0
      ? tn.podium.map((p) => p.name)
      : tn.winner
        ? [tn.winner]
        : [];
  const competitors = competitorNames.map((name) => {
    const href = linkOf(name);
    return {
      "@type": entrantType,
      name,
      ...(href ? { url: abs(href) } : {}),
    };
  });

  const images = [
    ldImage(tn.imageUrl ?? `/turnee/${tn.slug}/opengraph-image`),
    ...tn.gallery.map((img) => ldImage(img.url)),
  ];

  const event: Record<string, unknown> = {
    "@type": "SportsEvent",
    "@id": abs(`${path}#event`),
    name: tn.name,
    url: abs(path),
    description: tn.description ?? tournamentSummary(tn, gameName),
    inLanguage: "ro-MD",
    sport: gameName ?? "Esports",
    startDate: tn.startsAt.toISOString(),
    endDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: tn.location
      ? "https://schema.org/OfflineEventAttendanceMode"
      : "https://schema.org/OnlineEventAttendanceMode",
    location: tn.location
      ? {
          "@type": "Place",
          name: tn.location,
          address: {
            "@type": "PostalAddress",
            streetAddress: tn.location,
            ...(isChisinau ? { addressLocality: "Chișinău" } : {}),
            addressCountry: "MD",
          },
        }
      : { "@type": "VirtualLocation", url: abs(path) },
    image: [...new Set(images)],
    organizer: ORG_REF,
    ...(tn.maxSlots ? { maximumAttendeeCapacity: tn.maxSlots } : {}),
    ...(competitors.length > 0 ? { competitor: competitors, performer: competitors } : {}),
    ...(offerFee?.isFree ? { isAccessibleForFree: true } : {}),
    ...(offerFee
      ? {
          offers: {
            "@type": "Offer",
            price: offerFee.price,
            priceCurrency: offerFee.priceCurrency,
            url: abs(tn.status === "past" ? path : `${path}/inscriere`),
            availability:
              tn.status === "past" || tn.status === "full"
                ? "https://schema.org/SoldOut"
                : "https://schema.org/InStock",
          },
        }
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

  const [GAMES, dbBracket, liveMatches, playerLinks, teamLinks] = await Promise.all([
    getGamesMap(),
    getBracketForTournament(tn.id),
    getLiveMatches(),
    getIndexablePlayerLinks(),
    getIndexableTeamLinks(),
  ]);
  const g = GAMES[tn.gameSlug];
  const bracket = tn.bracketData ?? (dbBracket ? { rounds: dbBracket.rounds } : null);
  const linkOf = (name: string | null | undefined) =>
    resolveEntrantHref(name, tn.mode, playerLinks, teamLinks);

  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const now = new Date();
  const tnLive = liveMatches.filter((m) => m.tournamentId === tn.id);
  const isLive = tnLive.length > 0;
  const running = tn.status !== "past" && (isLive || tn.status === "full" || (tn.startsAt !== null && tn.startsAt <= now));
  const statusLabel = tn.status === "past" ? "încheiat" : isLive ? "live acum" : running ? "în desfășurare" : "înscrieri deschise";
  const occupied = tn.maxSlots && tn.status !== "past" ? await countOccupiedSlots(tn.id) : undefined;
  const podiumByPlace = new Map(tn.podium.map((p) => [p.place, p]));
  const champ = podiumByPlace.get(1);
  const champName = tn.status === "past" ? champ?.name ?? tn.winner ?? undefined : undefined;
  const run = championRun(tn.bracketData ?? null, tn.winner);
  const showScore = tn.scoreMode !== "winner_only";
  const recapParas = (tn.recap ?? "").split("\n").map((p) => p.trim()).filter(Boolean);
  const hasMain = recapParas.length > 0 || tn.gallery.length > 0;
  const hasAside = tn.podium.length > 0 || (run.length > 0 && !!champ);

  // Data, premiul și locurile stau pe poster; aici doar restul, fără celule goale.
  const facts: { k: string; v: string; href?: string }[] = [
    { k: "Joc", v: g?.name ?? "", href: `/jocuri/${tn.gameSlug}` },
    { k: "Clasament", v: g ? `Top ${g.short} Moldova` : "", href: tn.gameSlug === "cs2" ? "/clasament" : `/clasament/${tn.gameSlug}` },
    { k: "Format", v: tn.format ?? "" },
    { k: "Taxă", v: tn.entryFee ?? "" },
    { k: "Locație", v: tn.location ?? "" },
    { k: "Participanți", v: tn.participants != null ? `${tn.participants} ${unit}` : "" },
  ].filter((m) => m.v);

  return (
    <article className="tdx" style={{ ["--card-tint" as string]: g?.tint ?? "#6B5797" } as React.CSSProperties}>
      <JsonLd data={tournamentJsonLd(tn, g?.name, linkOf)} />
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
            liveMatchId={tnLive.length === 1 ? tnLive[0].matchId : undefined}
            occupied={occupied}
            headlineAs="h1"
            desc={tn.description}
            champion={champName}
            championHref={linkOf(champName)}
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
                <dd>{m.href ? <Link href={m.href}>{m.v}</Link> : m.v}</dd>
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
                          <img
                            className="tdx-shot-img"
                            src={cdn(img.url, IMG_W.poster)}
                            alt={
                              img.caption ??
                              `${tn.name} — fotografie din turneul ${g?.name ?? "esports"} BLG Hub Moldova (${i + 1})`
                            }
                            loading="lazy"
                            decoding="async"
                          />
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
                        const href = linkOf(p.name);
                        const rowBody = (
                          <>
                            <span className="rk-row-rank"><PlaceMedal place={place} size={32} /></span>
                            <span className="rk-row-id">
                              <span className="rk-row-name">{p.name}</span>
                              <span className="rk-sub">{p.detail ?? PLACE_LABEL[place]}</span>
                            </span>
                          </>
                        );
                        return (
                          <li key={place}>
                            {href ? (
                              <Link href={href} className={`rk-row is-${place}`}>
                                {rowBody}
                              </Link>
                            ) : (
                              <div className={`rk-row is-${place}`}>{rowBody}</div>
                            )}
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
