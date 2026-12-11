import Link from "next/link";
import { TeamReveal } from "../components/TeamReveal";
import { getRosterPlayers } from "../lib/db/queries/roster";
import { getIndexablePlayerLinks } from "../lib/db/queries/players";
import { PosterHero, pageArt } from "../components/PosterHero";
import { abs, breadcrumbs, JsonLd, ORG_REF, pageMeta, resolveEntrantHref } from "../lib/seo";

export const revalidate = 300;

export const metadata = pageMeta({
  title: "Echipa CS2 BLG Hub Moldova",
  path: "/echipa",
  description:
    "Echipa oficială Counter-Strike 2 a organizației BLG Hub din Chișinău, Republica Moldova: fondatorul, antrenorul și roster-ul principal cu rolurile și statisticile FACEIT.",
});

export default async function EchipaPage() {
  const [roster, playerLinks] = await Promise.all([getRosterPlayers(), getIndexablePlayerLinks()]);
  const linkOf = (handle: string, name?: string) =>
    resolveEntrantHref(handle, "solo", playerLinks, []) ??
    resolveEntrantHref(name, "solo", playerLinks, []);

  // Textul se scrie din roster, ca să nu rămână în urmă când se schimbă jucătorii din admin.
  const main = roster.filter((p) => p.status === "Roster principal");
  const founder = roster.find((p) => p.role === "Founder");
  const coach = roster.find((p) => p.role === "Coach");
  const athletes = roster.filter((p) => p.role !== "Coach");

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "SportsTeam",
            "@id": abs("/echipa#team"),
            name: "BLG Hub CS2",
            alternateName: ["Echipa BLG Hub", "BLG Hub Counter-Strike 2"],
            url: abs("/echipa"),
            sport: "Counter-Strike 2",
            parentOrganization: ORG_REF,
            memberOf: ORG_REF,
            location: {
              "@type": "Place",
              name: "Chișinău, Republica Moldova",
              address: { "@type": "PostalAddress", addressLocality: "Chișinău", addressCountry: "MD" },
            },
            ...(founder
              ? {
                  founder: {
                    "@type": "Person",
                    name: founder.handle,
                    ...(linkOf(founder.handle, founder.name)
                      ? { url: abs(linkOf(founder.handle, founder.name)!) }
                      : {}),
                  },
                }
              : {}),
            ...(coach
              ? {
                  coach: {
                    "@type": "Person",
                    name: coach.handle,
                    ...(linkOf(coach.handle, coach.name) ? { url: abs(linkOf(coach.handle, coach.name)!) } : {}),
                  },
                }
              : {}),
            ...(athletes.length > 0
              ? {
                  athlete: athletes.map((p) => {
                    const href = linkOf(p.handle, p.name);
                    return {
                      "@type": "Person",
                      name: p.handle,
                      ...(p.name && p.name !== p.handle ? { alternateName: p.name } : {}),
                      jobTitle: p.role,
                      ...(href ? { url: abs(href) } : {}),
                    };
                  }),
                }
              : {}),
          },
          breadcrumbs([{ name: "Echipă", path: "/echipa" }]),
        ]}
      />
      <PosterHero art={pageArt("echipa")} title="Echipa BLG Hub">
        <div className="ph-content">
          <TeamReveal players={roster} aboveFold />
        </div>
      </PosterHero>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Cine e în echipă</h2>
          </div>
          <div className="post-body">
            <p>
              BLG Hub nu organizează doar turnee: are și o echipă proprie de Counter-Strike 2, formată din jucători din
              Republica Moldova care concurează pe FACEIT și în turneele regionale.
              {founder && (
                <>
                  {" "}Fondatorul BLG Hub,{" "}
                  {linkOf(founder.handle, founder.name) ? (
                    <Link href={linkOf(founder.handle, founder.name)!}>{founder.handle}</Link>
                  ) : (
                    founder.handle
                  )}
                  , face parte din echipă{founder.status?.includes("Substitute") ? " ca rezervă" : ""}.
                </>
              )}
            </p>
            {main.length > 0 && (
              <p>
                Roster-ul principal:{" "}
                {main.map((p, i) => {
                  const href = linkOf(p.handle, p.name);
                  return (
                    <span key={p.id}>
                      {i > 0 && (i === main.length - 1 ? " și " : ", ")}
                      {href ? <Link href={href}>{p.handle}</Link> : p.handle} ({p.role})
                    </span>
                  );
                })}
                .
                {coach && (
                  <>
                    {" "}Antrenorul echipei este{" "}
                    {linkOf(coach.handle, coach.name) ? (
                      <Link href={linkOf(coach.handle, coach.name)!}>{coach.handle}</Link>
                    ) : (
                      coach.handle
                    )}
                    .
                  </>
                )}
              </p>
            )}
            <p>
              Statisticile de pe carduri (ELO, nivel, K/D) vin live de pe FACEIT. Vrei să joci împotriva lor? Urmărește{" "}
              <Link href="/jocuri/cs2">turneele CS2 din Moldova</Link>, verifică{" "}
              <Link href="/clasament">clasamentul FACEIT Moldova</Link> sau scrie-ne pe pagina de{" "}
              <Link href="/contact">contact</Link>. Povestea organizației e pe pagina <Link href="/despre">Despre</Link>.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
