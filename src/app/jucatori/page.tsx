import Link from "next/link";
import { getPointsByPlayer, getPublicPlayers } from "../lib/db/queries/players";
import { PlayerFace } from "../components/PlayerFace";
import { PosterHero, PosterFeature, pageArt, type PosterStat } from "../components/PosterHero";
import { PlayerDirectory } from "./PlayerDirectory";
import { abs, breadcrumbs, JsonLd, pageMeta } from "../lib/seo";
import { SITE_URL } from "../lib/site";

export const revalidate = 60;
export const metadata = pageMeta({
  title: "Jucători esports din Moldova",
  path: "/jucatori",
  description:
    "Jucătorii din comunitatea BLG Hub: profiluri publice, echipe, ELO și nivel FACEIT CS2 și turneele jucate în esports-ul din Republica Moldova.",
});

export default async function JucatoriPage() {
  // Fără searchParams pe server ca Next 16 să păstreze pagina în ISR (60s);
  // filtrarea ?q= se sincronizează instant în PlayerDirectory pe client.
  const players = await getPublicPlayers();
  const points = await getPointsByPlayer(players.map((p) => p.id));

  const sortedForRanking = [...players]
    .filter((p) => p.slug)
    .sort((a, b) => (points.get(b.id) ?? 0) - (points.get(a.id) ?? 0) || (b.faceitElo ?? 0) - (a.faceitElo ?? 0));

  // Eroul: liderul la puncte BLG (la egalitate, ELO-ul mai mare).
  const leader = sortedForRanking.find((p) => (points.get(p.id) ?? 0) > 0);
  const leaderStats: PosterStat[] = leader ? [
    { v: points.get(leader.id) ?? 0, k: "puncte BLG", tone: "prize" },
    ...(leader.faceitElo != null ? [{ v: leader.faceitElo, k: `ELO FACEIT${leader.faceitSkillLevel != null ? `, nivel ${leader.faceitSkillLevel}` : ""}` }] : []),
  ] : [];

  const topListed = sortedForRanking.slice(0, 20);

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "CollectionPage",
            "@id": abs("/jucatori#page"),
            url: abs("/jucatori"),
            name: "Jucători esports din Republica Moldova — BLG Hub",
            inLanguage: "ro-MD",
            isPartOf: { "@id": `${SITE_URL}/#website` },
            ...(topListed.length > 0 ? { mainEntity: { "@id": abs("/jucatori#list") } } : {}),
          },
          ...(topListed.length > 0
            ? [
                {
                  "@type": "ItemList",
                  "@id": abs("/jucatori#list"),
                  name: "Jucători înregistrați pe BLG Hub Moldova",
                  numberOfItems: topListed.length,
                  itemListElement: topListed.map((p, i) => ({
                    "@type": "ListItem",
                    position: i + 1,
                    item: {
                      "@type": "Person",
                      name: p.gamertag ?? p.name,
                      url: abs(`/jucatori/${p.slug}`),
                    },
                  })),
                },
              ]
            : []),
          breadcrumbs([{ name: "Jucători", path: "/jucatori" }]),
        ]}
      />
      <PosterHero
        art={pageArt("jucatori")}
        title="Jucători esports din Moldova"
      >
        {leader && (
          <PosterFeature
            context="Liderul la puncte BLG"
            headline={leader.gamertag ?? leader.name}
            href={`/jucatori/${leader.slug}`}
            stats={leaderStats}
            actions={<Link href={`/jucatori/${leader.slug}`} className="btn-primary">Vezi profilul<span className="arrow">→</span></Link>}
            media={
              <Link href={`/jucatori/${leader.slug}`} className="ph-face" tabIndex={-1} aria-hidden>
                <PlayerFace photo={leader.avatarUrl} config={leader.avatarConfig} />
              </Link>
            }
          >
            {leader.gamertag && leader.name !== leader.gamertag && <p className="ph-desc">{leader.name}</p>}
          </PosterFeature>
        )}
      </PosterHero>

      <div className="ls-wrap">
        <PlayerDirectory
          players={players.filter((p) => p.slug).map((p) => ({
            id: p.id,
            slug: p.slug!,
            tag: p.gamertag ?? p.name,
            name: p.name,
            faceitNickname: p.faceitNickname,
            faceitElo: p.faceitElo,
            faceitLevel: p.faceitSkillLevel,
            avatarUrl: p.avatarUrl,
            avatarConfig: p.avatarConfig,
            points: points.get(p.id) ?? 0,
          }))}
        />

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Cum apari în listă</h2>
          </div>
          <div className="post-body">
            <p>
              Aici sunt jucătorii din Republica Moldova cu profil public pe BLG Hub. Îți faci cont pe blghub.md,
              îți legi contul FACEIT și te înscrii la un <Link href="/turnee">turneu</Link>, singur sau cu echipa.
            </p>
            <p>
              Profilul arată turneele jucate, echipa, punctele BLG și, pentru CS2, ELO-ul și nivelul FACEIT. Punctele
              vin din locul ocupat la turnee și intră în <Link href="/clasament">clasamentul Moldovei</Link>.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
