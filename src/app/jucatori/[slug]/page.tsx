import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPlayerBySlug, getPlayerMatchStats, getPlayerPoints, getPlayerResults,
  getPlayerTeams, getPlayerTournaments,
} from "../../lib/db/queries/players";
import { PlayerFace } from "../../components/PlayerFace";
import { pageMeta, clip, breadcrumbs, abs, ldImage, JsonLd } from "../../lib/seo";
import { cdn, IMG_W } from "../../lib/img";
import { PosterHero, PosterFeature, pageArt } from "../../components/PosterHero";
import { CountUp } from "../../components/CountUp";
import { RateRing, WinLossStrip } from "../../components/StatViz";
import { PlaceMedal } from "../../components/Icons";
import { TeamBadge } from "../../components/TeamBadge";
import { FaceitStatsCard } from "../../cont/FaceitStatsCard";

export const revalidate = 60;

// Lista goală = nimic la build, fiecare URL se cache-uiește ISR la prima vizită.
// Fără funcția asta Next 16 randează ruta dinamic la FIECARE cerere (no-store), deci
// `revalidate` de mai sus era ignorat și Googlebot aștepta după Neon de fiecare dată.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  if (!player?.slug) notFound();
  const played = await getPlayerTournaments(player.id);
  const tag = player.gamertag ?? player.name;
  const faceit = player.faceitElo != null ? ` FACEIT nivel ${player.faceitSkillLevel ?? "?"}, ${player.faceitElo} ELO.` : "";
  return pageMeta({
    title: `${tag} — profil jucător esports Moldova`,
    path: `/jucatori/${player.slug}`,
    type: "profile",
    description: clip(`${tag}${player.name !== tag ? ` (${player.name})` : ""}, jucător în comunitatea esports BLG Hub din Moldova.${faceit} Echipe, turnee jucate și rezultate.`),
    image: player.avatarUrl ? cdn(player.avatarUrl, IMG_W.social) : null,
    // Profil fără niciun turneu = pagină subțire.
    noindex: played.length === 0,
  });
}

export default async function JucatorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  if (!player) notFound();

  const [playerTeams, playerTournaments, points, results, matchStats] = await Promise.all([
    getPlayerTeams(player.id),
    getPlayerTournaments(player.id),
    getPlayerPoints(player.id),
    getPlayerResults(player.id),
    getPlayerMatchStats(player.id),
  ]);
  const tag = player.gamertag ?? player.name;
  const wins = playerTournaments.filter((t) => t.won).length;
  const podiums = results.filter((r) => r.placement <= 3).length;
  const winRate = matchStats.played > 0 ? (matchStats.won / matchStats.played) * 100 : null;

  // Un singur istoric: turneele jucate, cu locul și punctele acolo unde există.
  const resultBy = new Map(results.map((r) => [r.tournamentId, r]));
  const history = [
    ...playerTournaments.map((t) => ({ id: t.id, name: t.name, slug: t.slug, game: t.gameShort, won: t.won, r: resultBy.get(t.id) })),
    ...results
      .filter((r) => !playerTournaments.some((t) => t.id === r.tournamentId))
      .map((r) => ({ id: r.tournamentId, name: r.tournamentName, slug: r.tournamentSlug, game: r.gameShort, won: r.placement === 1, r })),
  ];

  const meta = [
    player.name !== tag ? player.name : null,
    player.faceitNickname && player.faceitNickname !== tag ? `FACEIT ${player.faceitNickname}` : null,
    player.country?.toLowerCase() === "md" ? "Moldova" : player.country,
  ].filter(Boolean) as string[];

  const ribbon: { k: string; v: React.ReactNode; tone?: "prize" }[] = [
    ...(player.faceitElo != null
      ? [{
          k: "ELO FACEIT",
          v: (
            <>
              {player.faceitElo}
              {player.faceitSkillLevel != null && (
                <span className={`lvl-badge lvl-${player.faceitSkillLevel}`}>LVL {player.faceitSkillLevel}</span>
              )}
            </>
          ),
        }]
      : []),
    { k: "Puncte BLG", v: <CountUp value={points} />, tone: "prize" },
    { k: "Turnee", v: <CountUp value={history.length} /> },
    { k: "Podiumuri", v: <CountUp value={podiums} /> },
    { k: "Titluri", v: <CountUp value={wins} /> },
  ];

  // Fără ELO, cardul FACEIT ar fi doar liniuțe.
  const showFaceit = !!player.faceitId && player.faceitElo != null;
  const hasSide = matchStats.played > 0 || showFaceit;

  const path = `/jucatori/${player.slug}`;
  return (
    <>
    <JsonLd
      data={[
        {
          "@type": "ProfilePage",
          url: abs(path),
          mainEntity: {
            "@type": "Person",
            name: player.name,
            ...(player.gamertag && player.gamertag !== player.name ? { alternateName: player.gamertag } : {}),
            ...(player.avatarUrl ? { image: ldImage(player.avatarUrl) } : {}),
            ...(player.country?.toLowerCase() === "md"
              ? { nationality: { "@type": "Country", name: "Moldova" } }
              : {}),
            ...(playerTeams.length > 0
              ? {
                  memberOf: playerTeams.map((t) => ({
                    "@type": "SportsTeam",
                    name: t.name,
                    url: abs(`/echipe/${t.id}`),
                  })),
                }
              : {}),
            url: abs(path),
          },
        },
        breadcrumbs([{ name: "Jucători", path: "/jucatori" }, { name: tag, path }]),
      ]}
    />
    <PosterHero
      art={pageArt("jucatori")}
      title={<Link href="/jucatori">← Jucători</Link>}
      titleAs="p"
    >
      <PosterFeature
        context={meta.length > 0 ? meta.join(", ") : undefined}
        headline={tag}
        headlineAs="h1"
        stats={ribbon}
        media={
          <span className="ph-face">
            <PlayerFace photo={player.avatarUrl} config={player.avatarConfig} />
          </span>
        }
      >
        {(playerTeams.length > 0 || matchStats.form.length > 0) && (
          <div className="pp-hero-row">
            {playerTeams.map((t) => (
              <Link key={t.id} href={`/echipe/${t.id}`} className="pp-team">
                <TeamBadge name={t.name} tag={t.tag} size={24} />
                {t.name}
              </Link>
            ))}
            {matchStats.form.length > 0 && <WinLossStrip form={matchStats.form} />}
          </div>
        )}
      </PosterFeature>
    </PosterHero>
    <div className="pp">

      <div className={`pp-body${hasSide ? "" : " single"}`}>
        <section className="pp-panel">
          <div className="pp-panel-head">
            <h2 className="enr-h">Turnee</h2>
            {history.length > 0 && <span className="pp-count">{history.length}</span>}
          </div>
          {history.length === 0 ? (
            <p className="pp-empty">Niciun turneu jucat încă.</p>
          ) : (
            <ul className="pp-history">
              {history.map((h) => {
                const place = h.r?.placement ?? (h.won ? 1 : null);
                return (
                  <li key={h.id} data-place={place != null && place <= 3 ? place : undefined}>
                    <span className="pp-h-place">
                      {place != null && place <= 3 ? <PlaceMedal place={place} size={24} /> : place != null ? `#${place}` : "–"}
                    </span>
                    <span className="pp-h-main">
                      <Link href={`/turnee/${h.slug}`} className="td-name-link">{h.name}</Link>
                      <span>{h.game}{place === 1 ? ", campion" : place != null ? `, locul ${place}` : ""}</span>
                    </span>
                    {h.r && <span className="pp-h-pts">+{h.r.points}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {hasSide && (
          <div className="pp-side">
            {matchStats.played > 0 && (
              <section className="pp-panel">
                <h2 className="enr-h">Meciuri BLG</h2>
                <div className="perf-row">
                  {winRate != null && <RateRing pct={winRate} label="Win rate" />}
                  <div className="pp-mini">
                    <div><b>{matchStats.played}</b><span>jucate</span></div>
                    <div><b>{matchStats.won}</b><span>câștigate</span></div>
                  </div>
                </div>
              </section>
            )}
            {showFaceit && (
              <FaceitStatsCard
                faceitId={player.faceitId}
                elo={player.faceitElo}
                level={player.faceitSkillLevel}
                showLinkCta={false}
                showRefreshAction={false}
              />
            )}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
