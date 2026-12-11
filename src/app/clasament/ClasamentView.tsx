import Link from "next/link";
import { BlgIndex } from "../components/BlgIndex";
import { Leaderboard } from "../components/Leaderboard";
import { PlayerRanking } from "../components/PlayerRanking";
import { getGames, getGameSlugsWithTournaments } from "../lib/db/queries/games";
import { getBlgIndexRanking, getPlayerRanking } from "../lib/db/queries/ranking";
import { getMoldovaRanking } from "../lib/faceit/moldova";
import { getSlugsByFaceit } from "../lib/db/queries/players";
import { PosterHero, pageArt } from "../components/PosterHero";
import { abs, breadcrumbs, JsonLd } from "../lib/seo";
import { SITE_URL } from "../lib/site";

type TopEntry = { rank: number; name: string; stat: string; url?: string };

async function resolveTopEntries(gameSlug: string): Promise<TopEntry[]> {
  if (gameSlug === "cs2") {
    const idx = await getBlgIndexRanking("cs2", 10);
    if (idx.length > 0) {
      return idx.map((r) => ({
        rank: r.rank,
        name: r.gamertag ?? r.name,
        stat: `${r.index} BLG Index (${r.faceitElo} ELO FACEIT)`,
        url: r.slug ? abs(`/jucatori/${r.slug}`) : undefined,
      }));
    }
  }
  const blg = await getPlayerRanking(gameSlug);
  if (blg.length > 0) {
    return blg.slice(0, 10).map((r) => ({
      rank: r.rank,
      name: r.gamertag ?? r.name,
      stat: `${r.totalPoints} puncte BLG`,
      url: r.slug ? abs(`/jucatori/${r.slug}`) : undefined,
    }));
  }
  if (gameSlug === "cs2") {
    const faceit = await getMoldovaRanking(10);
    const slugs = await getSlugsByFaceit(faceit.map((r) => ({ id: r.playerId, nickname: r.nickname })));
    return faceit.map((r) => ({
      rank: r.rank,
      name: r.nickname,
      stat: `${r.elo} ELO FACEIT (nivel ${r.skillLevel})`,
      url: slugs.has(r.playerId) ? abs(`/jucatori/${slugs.get(r.playerId)}`) : undefined,
    }));
  }
  return [];
}

export async function ClasamentView({ activeSlug }: { activeSlug: string }) {
  const [all, played, topEntries] = await Promise.all([
    getGames(),
    getGameSlugsWithTournaments(),
    resolveTopEntries(activeSlug),
  ]);
  const games = all.filter((g) => played.has(g.slug) || g.slug === "cs2");
  const active = games.find((g) => g.slug === activeSlug) ?? games.find((g) => g.slug === "cs2") ?? games[0];
  const isCs2 = active?.slug === "cs2";
  const path = isCs2 ? "/clasament" : `/clasament/${active?.slug ?? activeSlug}`;
  const hasHub = active ? played.has(active.slug) : false;
  const podium = topEntries.slice(0, 3);

  const jsonLd: Record<string, unknown>[] = [
    {
      "@type": "CollectionPage",
      "@id": abs(`${path}#page`),
      url: abs(path),
      name: isCs2
        ? "Clasament FACEIT CS2 Moldova & BLG Index"
        : `Clasament ${active?.name ?? activeSlug} Moldova — BLG Hub`,
      inLanguage: "ro-MD",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      ...(topEntries.length > 0 ? { mainEntity: { "@id": abs(`${path}#ladder`) } } : {}),
    },
    ...(topEntries.length > 0
      ? [
          {
            "@type": "ItemList",
            "@id": abs(`${path}#ladder`),
            name: isCs2
              ? "Top jucători Counter-Strike 2 din Republica Moldova"
              : `Top jucători ${active?.name ?? activeSlug} în Moldova`,
            itemListOrder: "https://schema.org/ItemListOrderDescending",
            numberOfItems: topEntries.length,
            itemListElement: topEntries.map((e) => ({
              "@type": "ListItem",
              position: e.rank,
              item: {
                "@type": "Person",
                name: e.name,
                description: e.stat,
                ...(e.url ? { url: e.url } : {}),
              },
            })),
          },
        ]
      : []),
    breadcrumbs(
      isCs2
        ? [{ name: "Clasament Moldova", path: "/clasament" }]
        : [
            { name: "Clasament Moldova", path: "/clasament" },
            { name: active?.name ?? activeSlug, path },
          ],
    ),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <PosterHero
        art={pageArt("clasament")}
        title={isCs2 ? "Clasament Moldova" : `Clasament ${active?.short ?? activeSlug} Moldova`}
        tools={
          <div className="tnt-tabs" role="tablist" aria-label="Alege jocul">
            {games.map((g) => {
              const tabHref = g.slug === "cs2" ? "/clasament" : `/clasament/${g.slug}`;
              return (
                <Link
                  key={g.slug}
                  href={tabHref}
                  role="tab"
                  aria-selected={active?.slug === g.slug}
                  className="tnt-tab"
                  data-active={active?.slug === g.slug}
                >
                  {g.short}
                </Link>
              );
            })}
          </div>
        }
      >
        <div className="ph-content">
          {isCs2 && <BlgIndex />}
          <PlayerRanking gameSlug={active?.slug} gameName={active?.short} showHeader={false} />
        </div>
      </PosterHero>

      <div className="ls-wrap">
        <Leaderboard />

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Cum funcționează clasamentul {active?.short ?? "BLG"}</h2>
          </div>
          <div className="post-body">
            {podium.length > 0 && (
              <p>
                Liderii clasamentului {active?.name ?? "esports"} din Republica Moldova sunt în prezent{" "}
                {podium.map((p, i) => (
                  <span key={p.rank}>
                    {i > 0 && (i === podium.length - 1 ? " și " : ", ")}
                    <strong>{p.name}</strong> ({p.stat})
                  </span>
                ))}
                .
              </p>
            )}
            <p>
              {isCs2 ? (
                <>
                  Clasamentul Counter-Strike 2 (CS2) din Moldova combină două ierarhii: ELO-ul oficial{" "}
                  <strong>FACEIT</strong> al jucătorilor moldoveni și <strong>BLG Index</strong>, care adună punctele
                  obținute în turneele LAN și online organizate de BLG Hub cu bonusul de nivel FACEIT.
                </>
              ) : (
                <>
                  Clasamentul {active?.name ?? "BLG Hub"} ordonează jucătorii din Moldova după punctele BLG acumulate în
                  turneele oficiale, calculate în funcție de poziția finală și numărul de participanți.
                </>
              )}
            </p>
            <p>
              Pentru a urca în ierarhie, înscrie-te la{" "}
              {hasHub && active ? (
                <Link href={`/jocuri/${active.slug}`}>turneele {active.name}</Link>
              ) : (
                <Link href="/turnee">turneele active</Link>
              )}
              , leagă-ți contul FACEIT din profil și urmărește toți concurenții în directorul de{" "}
              <Link href="/jucatori">jucători din Moldova</Link>.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
