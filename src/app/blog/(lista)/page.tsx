import Link from "next/link";
import { gameArt } from "../../lib/steam";
import { bgImage, IMG_W } from "../../lib/img";
import { getGamesMap } from "../../lib/db/queries/games";
import { getPosts } from "../../lib/db/queries/posts";
import { ArcadeEmpty } from "../../components/ArcadeEmpty";
import { PosterHero, PosterFeature, PosterMedia, pageArt } from "../../components/PosterHero";
import { pageMeta } from "../../lib/seo";

export const revalidate = 300;

export const metadata = pageMeta({
  title: "Blog & Recap-uri",
  path: "/blog",
  description: "Recap-uri de turnee, campioni și știri din esports-ul moldovenesc, scrise de echipa BLG Hub.",
});

export default async function BlogPage() {
  const [GAMES, posts] = await Promise.all([getGamesMap(), getPosts()]);
  const cover = (p: (typeof posts)[number]) => {
    const g = p.gameSlug ? GAMES[p.gameSlug] : undefined;
    return { g, bg: bgImage(p.imageUrl, IMG_W.banner) ?? gameArt(g, "banner") };
  };
  const [lead, ...rest] = posts;
  const leadCover = lead ? cover(lead) : undefined;

  return (
    <>
      <PosterHero art={pageArt("blog")} title="Recap-uri & știri">
        {lead && leadCover && (
          <PosterFeature
            context={[lead.tag, lead.date, lead.read].filter(Boolean).join(", ")}
            headline={lead.title}
            href={`/blog/${lead.slug}`}
            actions={<Link href={`/blog/${lead.slug}`} className="btn-primary">Citește recap-ul<span className="arrow">→</span></Link>}
            media={leadCover.bg ? <PosterMedia image={leadCover.bg} href={`/blog/${lead.slug}`} /> : undefined}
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

      {rest.length > 0 && (
        <div className="ls-wrap">
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Mai vechi</h2>
            </div>
            <div className="blog-grid">
              {rest.map((p) => {
                const { g, bg } = cover(p);
                return (
                  <Link href={`/blog/${p.slug}`} key={p.id} className="blog-card">
                    <div className="blog-img" style={{ backgroundImage: bg }}>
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
        </div>
      )}
    </>
  );
}
