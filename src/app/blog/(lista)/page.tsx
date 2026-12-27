import Link from "next/link";
import { gameArt } from "../../lib/steam";
import { bgImage, bgUrl, IMG_W } from "../../lib/img";
import { getGamesMap } from "../../lib/db/queries/games";
import { getPosts } from "../../lib/db/queries/posts";
import { Winners } from "../../components/Winners";
import { ArcadeEmpty } from "../../components/ArcadeEmpty";
import { PosterHero, PosterFeature, PosterMedia, pageArt } from "../../components/PosterHero";
import { abs, breadcrumbs, JsonLd, ORG_REF, pageMeta } from "../../lib/seo";
import { SITE_NAME, SITE_URL } from "../../lib/site";

export const revalidate = 300;

export const metadata = pageMeta({
  title: "Blog & Recap-uri Esports Moldova",
  path: "/blog",
  description:
    "Recap-uri de turnee, campioni, interviuri și știri din esports-ul moldovenesc (CS2, EA FC 26, UFC, Clash Royale), scrise de echipa BLG Hub.",
});

export default async function BlogPage() {
  const [GAMES, posts] = await Promise.all([getGamesMap(), getPosts()]);
  const cover = (p: (typeof posts)[number]) => {
    const g = p.gameSlug ? GAMES[p.gameSlug] : undefined;
    const bg = bgImage(p.imageUrl, IMG_W.banner) ?? gameArt(g, "banner");
    return { g, bg, src: bgUrl(bg) };
  };
  const [lead, ...rest] = posts;
  const leadCover = lead ? cover(lead) : undefined;

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "Blog",
            "@id": abs("/blog#blog"),
            url: abs("/blog"),
            name: `Blog & Recap-uri — ${SITE_NAME}`,
            description: "Recap-uri de turnee, campioni și știri din esports-ul din Republica Moldova.",
            inLanguage: "ro-MD",
            isPartOf: { "@id": `${SITE_URL}/#website` },
            publisher: ORG_REF,
            ...(posts.length > 0
              ? {
                  blogPost: posts.slice(0, 15).map((p) => ({
                    "@type": "BlogPosting",
                    headline: p.title,
                    url: abs(`/blog/${p.slug}`),
                    datePublished: p.publishedAt,
                    description: p.excerpt,
                  })),
                }
              : {}),
          },
          breadcrumbs([{ name: "Blog", path: "/blog" }]),
        ]}
      />
      <PosterHero art={pageArt("blog")} title="Recap-uri & știri">
        {lead && leadCover && (
          <PosterFeature
            context={[lead.tag, lead.date, lead.read].filter(Boolean).join(", ")}
            headline={lead.title}
            href={`/blog/${lead.slug}`}
            actions={<Link href={`/blog/${lead.slug}`} className="btn-primary">Citește recap-ul<span className="arrow">→</span></Link>}
            media={
              leadCover.bg ? (
                <PosterMedia image={leadCover.bg} href={`/blog/${lead.slug}`} alt={lead.title} />
              ) : undefined
            }
          >
            {lead.excerpt && <p className="ph-desc">{lead.excerpt}</p>}
          </PosterFeature>
        )}
        {!lead && (
          <div className="ph-content">
            <ArcadeEmpty
              title="Niciun recap încă"
              message="Primul recap apare după primul turneu. Până atunci, un pong."
              cta={{ href: "/turnee", label: "Vezi turneele" }}
            />
          </div>
        )}
      </PosterHero>

      <div className="ls-wrap">
        {rest.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Mai vechi</h2>
            </div>
            <div className="blog-grid">
              {rest.map((p) => {
                const { g, bg, src } = cover(p);
                return (
                  <Link href={`/blog/${p.slug}`} key={p.id} className="blog-card">
                    <div className="blog-img" style={src ? undefined : { backgroundImage: bg }}>
                      {src && (
                        <img className="card-cover-img" src={src} alt={p.title} loading="lazy" decoding="async" />
                      )}
                      <span className="blog-tag">{p.tag}</span>
                    </div>
                    <div className="blog-body">
                      <div className="blog-meta">{[p.date, p.read, g?.short ?? p.gameSlug].filter(Boolean).join(", ")}</div>
                      <h3 className="blog-title">{p.title}</h3>
                      <p className="blog-excerpt">{p.excerpt}</p>
                      <span className="blog-read">Citește recap-ul →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <Winners title="Campionii turneelor" />
      </div>
    </>
  );
}
