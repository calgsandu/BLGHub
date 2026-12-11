import Link from "next/link";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { getGamesMap } from "../lib/db/queries/games";
import { getPartners } from "../lib/db/queries/partners";
import { PosterHero, PosterFeature, pageArt, type PosterStat } from "../components/PosterHero";
import { pageMeta, abs, breadcrumbs, faqJsonLd, JsonLd } from "../lib/seo";
import { roFormat } from "../lib/datetime";
import { SOCIALS } from "../lib/social";
import { FOUNDER, FOUNDING_DATE, SITE_NAME, SITE_URL } from "../lib/site";

export const revalidate = 3600;

const founded = new Date(`${FOUNDING_DATE}T12:00:00Z`);
const date = (d: Date) => roFormat(d, { day: "numeric", month: "long", year: "numeric" });

const meta = pageMeta({
  title: "Despre",
  path: "/despre",
  description: `Cine e BLG Hub (blghub.md): comunitatea și organizatorul de turnee esports din Chișinău, fondat de ${FOUNDER} pe ${date(founded)}. Istoric, turnee, echipă și parteneri.`,
});
export const metadata = {
  ...meta,
  title: { absolute: `Despre BLG Hub (blghub) — esports din Moldova din ${founded.getUTCFullYear()}` },
};

/** „a, b și c” */
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} și ${xs.at(-1)}`);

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
  // Jocurile în ordinea primului turneu jucat pe ele.
  const gameNames = [...new Set(timeline.map((t) => t.gameSlug))].map((s) => GAMES[s]?.name).filter((n): n is string => !!n);
  const stats: PosterStat[] = [
    { v: founded.getUTCFullYear(), k: "fondat" },
    { v: past.length, k: past.length === 1 ? "turneu jucat" : "turnee jucate" },
    ...(gameNames.length > 0 ? [{ v: gameNames.length, k: gameNames.length === 1 ? "joc" : "jocuri" }] : []),
  ];

  const faq: { q: string; a: React.ReactNode; plain: string }[] = [
    {
      q: "Ce este BLG Hub?",
      a: <>BLG Hub (blghub) e o comunitate și o platformă de turnee esports din Chișinău, Republica Moldova, fondată de {FOUNDER} pe {date(founded)}. Organizăm turnee LAN și online, cu înscriere, bracket, rezultate live și clasament direct pe blghub.md.</>,
      plain: `BLG Hub (blghub.md) este o comunitate și o platformă de turnee esports din Chișinău, Republica Moldova, fondată de ${FOUNDER} pe ${date(founded)}. Organizăm turnee LAN și online de CS2, EA FC 26 (FIFA), UFC și Clash Royale, cu înscriere, bracket, rezultate live și clasament direct pe blghub.md.`,
    },
    {
      q: "Unde se joacă turneele?",
      a: <>Turneele LAN de până acum s-au jucat la iziPlay Gaming Club, pe str. Independenței 21, în Chișinău. Turneele online se joacă pe FACEIT. Locația exactă e scrisă pe pagina fiecărui <Link href="/turnee">turneu</Link>.</>,
      plain: "Turneele LAN se joacă la iziPlay Gaming Club, pe str. Independenței 21, în Chișinău, Republica Moldova. Turneele online de Counter-Strike 2 se joacă pe FACEIT. Locația exactă apare pe pagina fiecărui turneu de pe blghub.md/turnee.",
    },
    {
      q: "Cât costă înscrierea?",
      a: <>Depinde de turneu. Unele au fost gratuite, altele au avut taxă de intrare, de la jucător sau de la echipă. Taxa și fondul de premii sunt afișate pe pagina turneului înainte să te înscrii.</>,
      plain: "Depinde de turneu: unele turnee sunt gratuite, iar altele au taxă de intrare per jucător sau per echipă. Taxa exactă și fondul de premii sunt afișate transparent pe pagina fiecărui turneu înainte de înscriere.",
    },
    {
      q: "Cum mă înscriu la un turneu?",
      a: <>Îți faci cont pe blghub.md, alegi turneul din pagina <Link href="/turnee">Turnee</Link> și te înscrii singur sau cu echipa ta. La unele turnee CS2 trebuie să ai contul FACEIT legat de profil.</>,
      plain: "Îți creezi cont pe blghub.md, alegi turneul din pagina Turnee și te înscrii individual sau cu echipa ta. Pentru turneele CS2 este necesar să ai contul FACEIT conectat la profilul BLG Hub.",
    },
    {
      q: "Cum funcționează clasamentul?",
      a: <>După fiecare turneu, jucătorii primesc puncte BLG în funcție de locul ocupat și de mărimea turneului. Pentru CS2, pagina <Link href="/clasament">Clasament</Link> arată și ELO-ul FACEIT al jucătorilor din Moldova.</>,
      plain: "După fiecare turneu oficial, jucătorii primesc puncte BLG în funcție de locul ocupat și de numărul de participanți. Pentru CS2, pagina Clasament afișează atât ELO-ul FACEIT al jucătorilor din Republica Moldova, cât și BLG Index.",
    },
    {
      q: "BLG Hub are legătură cu Bilibili Gaming sau cu blghub.app?",
      a: <>Nu. BLG Hub din Moldova nu este afiliat cu Bilibili Gaming (BLG, echipa de League of Legends din China) și nici cu platforma blghub.app (Battle League Gaming, Africa de Sud).</>,
      plain: "Nu. BLG Hub (blghub.md) din Republica Moldova nu este afiliat cu Bilibili Gaming (BLG, echipa din China) și nici cu platforma blghub.app (Battle League Gaming, Africa de Sud).",
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "AboutPage",
            "@id": abs("/despre#page"),
            url: abs("/despre"),
            name: `Despre ${SITE_NAME}`,
            inLanguage: "ro-MD",
            isPartOf: { "@id": `${SITE_URL}/#website` },
            mainEntity: { "@id": `${SITE_URL}/#organization` },
          },
          faqJsonLd(faq.map((f) => ({ q: f.q, a: f.plain }))),
          breadcrumbs([{ name: "Despre", path: "/despre" }]),
        ]}
      />
      <PosterHero art={pageArt("echipa")} title="Despre" titleAs="p">
        <PosterFeature headline="Despre BLG Hub (blghub)" headlineAs="h1" stats={stats}>
          <p className="ph-desc">
            BLG Hub (blghub.md) e comunitatea și platforma de turnee esports din Chișinău, Republica Moldova,
            fondată de {FOUNDER} pe {date(founded)}.
            {first && <> Primul turneu, {first.name}, s-a jucat pe {date(first.startsAt)}.</>}
          </p>
        </PosterFeature>
      </PosterHero>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Ce facem</h2>
          </div>
          <div className="post-body">
            <p>
              Organizăm turnee esports pentru jucătorii din Moldova: LAN-uri în Chișinău și turnee online.
              {gameNames.length > 0 && <> Până acum am avut turnee de {list(gameNames)}.</>}
            </p>
            <p>
              Fiecare turneu are pagina lui pe blghub.md, cu înscrierea, bracket-ul, meciurile live și podiumul.
              Jucătorii își fac cont, își leagă profilul FACEIT și se înscriu singuri sau cu echipa, direct de pe site.
            </p>
            <p>
              Rezultatele intră în <Link href="/clasament">clasament</Link>, iar după turnee publicăm{" "}
              <Link href="/blog">recap-uri</Link> cu campionii și momentele importante.
            </p>
          </div>
        </section>

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Cronologie</h2>
          </div>
          <ol className="rk-list tm-tournaments">
            <li>
              <div className="rk-row">
                <span className="rk-row-id">
                  <span className="rk-row-name">Se lansează BLG Hub</span>
                  <span className="rk-sub">{date(founded)}</span>
                </span>
              </div>
            </li>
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

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Echipa</h2>
            <Link href="/echipa" className="ls-ghost-btn">Vezi toată echipa →</Link>
          </div>
          <div className="post-body">
            <p>
              {FOUNDER}, fondatorul BLG Hub, organizează turneele împreună cu echipa. BLG Hub are și o echipă proprie de
              Counter-Strike 2, prezentată pe pagina <Link href="/echipa">Echipa</Link>.
            </p>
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
          </div>
        </section>

        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Întrebări frecvente</h2>
          </div>
          <div className="post-body">
            {faq.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
