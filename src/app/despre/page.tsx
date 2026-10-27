import Link from "next/link";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { getGamesMap } from "../lib/db/queries/games";
import { getPartners } from "../lib/db/queries/partners";
import { PosterHero, PosterFeature, pageArt, type PosterStat } from "../components/PosterHero";
import { pageMeta, abs, JsonLd } from "../lib/seo";
import { roFormat } from "../lib/datetime";
import { SOCIALS } from "../lib/social";
import { FOUNDER, SITE_NAME, SITE_URL } from "../lib/site";

export const revalidate = 3600;

// ponytail: fără „din {an}” în titlu până dă owner-ul anul fondării real.
const meta = pageMeta({
  title: "Despre",
  path: "/despre",
  description: `Cine e BLG Hub (blghub.md): comunitatea și organizatorul de turnee esports din Chișinău, fondat de ${FOUNDER}. Istoric, echipă, parteneri și conturi oficiale.`,
});
export const metadata = { ...meta, title: { absolute: "Despre BLG Hub (blghub) — esports din Moldova" } };

const date = (d: Date) => roFormat(d, { day: "numeric", month: "long", year: "numeric" });

/** Pagina-entitate: un singur loc care spune cine e BLG Hub, de când și ce nu e. */
export default async function DesprePage() {
  const [past, active, GAMES, partners] = await Promise.all([
    getPastTournaments(),
    getActiveTournaments(),
    getGamesMap(),
    getPartners(),
  ]);
  // Cronologia = turneele în ordinea în care s-au jucat; cele fără dată n-au loc în ea.
  const timeline = [...past, ...active]
    .filter((t): t is typeof t & { startsAt: Date } => t.startsAt !== null)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const first = timeline[0];
  const stats: PosterStat[] = [
    { v: past.length, k: past.length === 1 ? "turneu jucat" : "turnee jucate" },
    ...(first ? [{ v: first.startsAt.getFullYear(), k: "primul turneu" }] : []),
  ];

  return (
    <>
      <JsonLd
        data={{
          "@type": "AboutPage",
          url: abs("/despre"),
          name: `Despre ${SITE_NAME}`,
          inLanguage: "ro-MD",
          mainEntity: { "@id": `${SITE_URL}/#organization` },
        }}
      />
      <PosterHero art={pageArt("echipa")} title="Despre" titleAs="p">
        <PosterFeature headline="Despre BLG Hub (blghub)" headlineAs="h1" stats={stats}>
          <p className="ph-desc">
            BLG Hub (blghub.md) e comunitatea și platforma de turnee esports din Chișinău, Republica Moldova,
            fondată de {FOUNDER}.
            {first && <> Primul turneu, {first.name}, s-a jucat pe {date(first.startsAt)}.</>}
          </p>
        </PosterFeature>
      </PosterHero>

      <div className="ls-wrap">
        {timeline.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Cronologie</h2>
            </div>
            <ol className="rk-list tm-tournaments">
              {timeline.map((t) => (
                <li key={t.id}>
                  <Link href={`/turnee/${t.slug}`} className="rk-row">
                    <span className="rk-row-id">
                      <span className="rk-row-name">{t.name}</span>
                      <span className="rk-sub">{[date(t.startsAt), GAMES[t.gameSlug]?.short].filter(Boolean).join(", ")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Echipa</h2>
            <Link href="/echipa" className="ls-ghost-btn">Vezi toată echipa →</Link>
          </div>
          <div className="post-body">
            <p>{FOUNDER}, fondatorul BLG Hub, organizează turneele împreună cu echipa și jucătorii din roster-ul CS2.</p>
            {partners.length > 0 && (
              <p>
                Parteneri:{" "}
                {partners.map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && ", "}
                    {p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : p.name}
                  </span>
                ))}
                .
              </p>
            )}
            <p>
              Conturi oficiale:{" "}
              {SOCIALS.map((s, i) => (
                <span key={s.label}>
                  {i > 0 && ", "}
                  <a href={s.url} target="_blank" rel="me noreferrer">{s.label}</a>
                </span>
              ))}
              .
            </p>
            <p>
              BLG Hub din Moldova nu este afiliat cu Bilibili Gaming (BLG, China) sau cu platforma blghub.app
              (Battle League Gaming, Africa de Sud).
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
