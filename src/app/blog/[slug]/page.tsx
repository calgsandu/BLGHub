import Link from "next/link";
import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { bgImage, bgUrl, cdn, IMG_W } from "../../lib/img";
import { getGamesMap, getGameSlugsWithTournaments } from "../../lib/db/queries/games";
import { getPosts, getPostViewBySlug } from "../../lib/db/queries/posts";
import { getActiveTournaments, getPastTournaments } from "../../lib/db/queries/tournaments";
import { pageMeta, clip, breadcrumbs, abs, ldImage, gameAliases, ORG_REF, JsonLd } from "../../lib/seo";
import { PosterHero, PosterFeature, PosterMedia, pageArt } from "../../components/PosterHero";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostViewBySlug(slug);
  if (!post) notFound();
  return pageMeta({
    title: post.title,
    path: `/blog/${post.slug}`,
    description: clip(post.excerpt),
    type: "article",
    image: post.imageUrl ? cdn(post.imageUrl, IMG_W.social) : null,
  });
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostViewBySlug(slug);
  if (!post) notFound();
  const [GAMES, played, allPosts, activeTns, pastTns] = await Promise.all([
    getGamesMap(),
    getGameSlugsWithTournaments(),
    getPosts(),
    getActiveTournaments(),
    getPastTournaments(),
  ]);
  const g = post.gameSlug ? GAMES[post.gameSlug] : undefined;
  const gameHub = g && played.has(g.slug) ? `/jocuri/${g.slug}` : null;
  const bg = bgImage(post.imageUrl, IMG_W.hero) ?? gameArt(g, "banner");
  const wordCount = post.body.join(" ").split(/\s+/).filter(Boolean).length;

  const relatedTournaments = post.gameSlug
    ? [...activeTns, ...pastTns.slice().reverse()].filter((t) => t.gameSlug === post.gameSlug).slice(0, 3)
    : [];
  const otherPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  const path = `/blog/${post.slug}`;
  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "BlogPosting",
            "@id": abs(`${path}#article`),
            headline: post.title,
            description: post.excerpt,
            datePublished: post.publishedAt,
            dateModified: post.publishedAt,
            articleSection: post.tag,
            wordCount,
            url: abs(path),
            mainEntityOfPage: abs(path),
            inLanguage: "ro-MD",
            image: [ldImage(post.imageUrl ?? "/opengraph-image")],
            ...(g
              ? {
                  about: {
                    "@type": "VideoGame",
                    name: g.name,
                    alternateName: gameAliases(g.slug, g.name, g.short),
                  },
                }
              : {}),
            author: ORG_REF,
            publisher: ORG_REF,
          },
          breadcrumbs([{ name: "Blog", path: "/blog" }, { name: post.title, path }]),
        ]}
      />
      <PosterHero art={pageArt("blog")} title={<Link href="/blog">← Blog</Link>} titleAs="p">
        <PosterFeature
          context={[post.tag, post.date, post.read, g?.short ?? post.gameSlug].filter(Boolean).join(", ")}
          headline={post.title}
          headlineAs="h1"
          media={bg ? <PosterMedia image={bg} alt={post.title} /> : undefined}
        >
          {post.excerpt && <p className="ph-desc">{post.excerpt}</p>}
        </PosterFeature>
      </PosterHero>

      <div className="ls-wrap">
        <article className="post-body">
          {post.body.map((para, i) => <p key={i}>{para}</p>)}

          {relatedTournaments.length > 0 && (
            <>
              <h3>Turnee {g?.short ?? "BLG Hub"} asociate</h3>
              <div className="seo-hub-pills">
                {relatedTournaments.map((t) => (
                  <Link key={t.id} href={`/turnee/${t.slug}`} className="seo-hub-pill">
                    {t.name} →
                  </Link>
                ))}
              </div>
            </>
          )}

          <div className="post-actions">
            <Link href="/blog" className="btn-ghost">← Înapoi la blog</Link>
            {gameHub && <Link href={gameHub} className="btn-ghost">Toate turneele {g!.short}</Link>}
            <Link href="/turnee" className="btn-primary">Vezi turneele active</Link>
          </div>
        </article>

        {otherPosts.length > 0 && (
          <section className="ls-section">
            <div className="ls-head">
              <h2 className="ls-title">Alte recap-uri</h2>
              <Link href="/blog" className="ls-ghost-btn">Vezi toate →</Link>
            </div>
            <div className="blog-grid">
              {otherPosts.map((p) => {
                const pg = p.gameSlug ? GAMES[p.gameSlug] : undefined;
                const pBg = bgImage(p.imageUrl, IMG_W.banner) ?? gameArt(pg, "banner");
                const pSrc = bgUrl(pBg);
                return (
                  <Link href={`/blog/${p.slug}`} key={p.id} className="blog-card">
                    <div className="blog-img" style={pSrc ? undefined : { backgroundImage: pBg }}>
                      {pSrc && (
                        <img className="card-cover-img" src={pSrc} alt={p.title} loading="lazy" decoding="async" />
                      )}
                      <span className="blog-tag">{p.tag}</span>
                    </div>
                    <div className="blog-body">
                      <div className="blog-meta">{[p.date, p.read, pg?.short ?? p.gameSlug].filter(Boolean).join(", ")}</div>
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
      </div>
    </>
  );
}
