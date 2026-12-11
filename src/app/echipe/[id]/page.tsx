import Link from "next/link";
import { notFound } from "next/navigation";
import { Crown } from "lucide-react";
import { Trophy } from "../../components/Icons";
import { getTeamById, getTeamCardStats, getTeamMembersDetailed, getTeamTournaments } from "../../lib/db/queries/teams";
import { PosterHero, PosterFeature, pageArt, type PosterStat } from "../../components/PosterHero";
import { PlayerFace } from "../../components/PlayerFace";
import { pageMeta, abs, breadcrumbs, ldImage, ORG_REF, JsonLd } from "../../lib/seo";
import { cdn, IMG_W } from "../../lib/img";
import { TeamBadge } from "../../components/TeamBadge";

export const revalidate = 60;

// Lista goală = nimic la build, fiecare URL se cache-uiește ISR la prima vizită.
// Fără funcția asta Next 16 randează ruta dinamic la FIECARE cerere (no-store), deci
// `revalidate` de mai sus era ignorat și Googlebot aștepta după Neon de fiecare dată.
export async function generateStaticParams() {
  return [];
}

const ROLE_LABEL = { captain: "Căpitan", player: "Titular", sub: "Rezervă" } as const;

async function load(idParam: string) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) return null;
  const team = await getTeamById(id).catch(() => undefined);
  return team ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const team = await load((await params).id);
  if (!team) notFound();
  const name = `${team.name}${team.tag ? ` [${team.tag}]` : ""}`;
  const members = await getTeamMembersDetailed(team.id);
  return pageMeta({
    title: `${name} — echipă esports Moldova`,
    path: `/echipe/${team.id}`,
    description: `${name}, echipă esports din comunitatea BLG Hub: jucătorii din roster, ELO-ul FACEIT și turneele jucate în Moldova.`,
    image: team.logoUrl ? cdn(team.logoUrl, IMG_W.social) : null,
    // O echipă fără jucători activi e o pagină subțire; sitemap-ul o sare deja, asta o scoate și din index.
    noindex: !members.some((m) => m.status === "active"),
  });
}

/** Pagina publică a unei echipe: cine joacă în ea și unde a jucat. */
export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const team = await load((await params).id);
  if (!team) notFound();

  const [members, tournaments, statsMap] = await Promise.all([
    getTeamMembersDetailed(team.id),
    getTeamTournaments(team.id),
    getTeamCardStats([team.id]),
  ]);
  const roster = members.filter((m) => m.status === "active");
  const s = statsMap.get(team.id);
  const stats: PosterStat[] = [
    { v: roster.length, k: roster.length === 1 ? "jucător" : "jucători" },
    ...(s?.avgElo != null ? [{ v: s.avgElo, k: "ELO mediu FACEIT" }] : []),
    { v: tournaments.length, k: tournaments.length === 1 ? "turneu" : "turnee" },
    { v: s?.wins ?? 0, k: (s?.wins ?? 0) === 1 ? "titlu" : "titluri", tone: s?.wins ? "prize" : undefined },
  ];

  return (
    <>
      {roster.length > 0 && (
        <JsonLd
          data={[
            {
              "@type": "SportsTeam",
              name: team.name,
              ...(team.tag ? { alternateName: team.tag } : {}),
              ...(team.logoUrl ? { logo: ldImage(team.logoUrl), image: ldImage(team.logoUrl) } : {}),
              url: abs(`/echipe/${team.id}`),
              sport: "Esports",
              memberOf: ORG_REF,
              athlete: roster.map((m) => ({
                "@type": "Person",
                name: m.gamertag ?? m.name,
                ...(m.slug ? { url: abs(`/jucatori/${m.slug}`) } : {}),
              })),
            },
            breadcrumbs([
              { name: "Clasament Moldova", path: "/clasament" },
              { name: team.name, path: `/echipe/${team.id}` },
            ]),
          ]}
        />
      )}
      <PosterHero art={pageArt("echipa")} title={<Link href="/clasament">← Clasament</Link>} titleAs="p">
        <PosterFeature
          context={team.tag ? `[${team.tag}]` : "Echipă BLG Hub"}
          headline={team.name}
          headlineAs="h1"
          stats={stats}
          media={
            <span className="ac-team-mark">
              <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={180} />
            </span>
          }
        />
      </PosterHero>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="ls-head">
            <h2 className="ls-title">Jucători</h2>
          </div>
          {roster.length === 0 ? (
            <p className="pp-empty">Echipa n-are încă jucători activi.</p>
          ) : (
            <div className="pp-grid">
              {roster.map((m) => {
                const tag = m.gamertag ?? m.name;
                const body = (
                  <>
                    <span className="pp-face">
                      <PlayerFace photo={m.avatarUrl} config={m.avatarConfig} />
                    </span>
                    <span className="pp-id">
                      <b>{tag}</b>
                      <span>
                        {m.role === "captain" && <Crown size={12} aria-hidden />} {ROLE_LABEL[m.role]}
                        {m.name !== tag ? `, ${m.name}` : ""}
                      </span>
                    </span>
                    <span className="pp-stats">
                      {m.faceitElo != null ? (
                        <span className="pp-elo">
                          {m.faceitLevel != null && <span className={`lvl-badge lvl-${m.faceitLevel}`}>LVL {m.faceitLevel}</span>}
                          <b>{m.faceitElo}</b>
                        </span>
                      ) : (
                        <span className="pp-muted">Fără FACEIT</span>
                      )}
                    </span>
                  </>
                );
                return m.slug ? (
                  <Link key={m.id} href={`/jucatori/${m.slug}`} className="pp-card">{body}</Link>
                ) : (
                  <div key={m.id} className="pp-card">{body}</div>
                );
              })}
            </div>
          )}
        </section>

        {tournaments.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Turnee jucate</h2>
            </div>
            <ol className="rk-list tm-tournaments">
              {tournaments.map((t) => (
                <li key={t.id}>
                  <Link href={`/turnee/${t.slug}`} className="rk-row">
                    <span className="rk-row-id">
                      <span className="rk-row-name">{t.name}</span>
                      <span className="rk-sub">{t.gameShort}</span>
                    </span>
                    {t.won && <span className="tm-won"><Trophy size={16} /> Campioni</span>}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  );
}
