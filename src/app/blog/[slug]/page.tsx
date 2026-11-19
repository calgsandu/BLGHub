import Link from "next/link";
import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { bgImage, cdn, IMG_W } from "../../lib/img";
import { getGamesMap } from "../../lib/db/queries/games";
import { getPostViewBySlug } from "../../lib/db/queries/posts";
import { pageMeta, clip, breadcrumbs, abs, ldImage, ORG_REF, JsonLd } from "../../lib/seo";
import { PosterHero, PosterFeature, PosterMedia, pageArt } from "../../components/PosterHero";

export const revalidate = 300;

// Lista goală = nimic la build, fiecare URL se cache-uiește ISR la prima vizită.
// Fără funcția asta Next 16 randează ruta dinamic la FIECARE cerere (no-store), deci
// `revalidate` de mai sus era ignorat și Googlebot aștepta după Neon de fiecare dată.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostViewBySlug(slug);
  if (!post) notFound(); // în metadata: roboții primesc 404 real, nu 200 + noindex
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
  const GAMES = await getGamesMap();
  const g = post.gameSlug ? GAMES[post.gameSlug] : undefined;
  const bg = bgImage(post.imageUrl, IMG_W.hero) ?? gameArt(g, "banner");

  const path = `/blog/${post.slug}`;
  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "BlogPosting",
            headline: post.title,
            description: post.excerpt,
            datePublished: post.publishedAt,
            url: abs(path),
            mainEntityOfPage: abs(path),
            inLanguage: "ro-MD",
            ...(post.imageUrl ? { image: [ldImage(post.imageUrl)] } : {}),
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
          media={bg ? <PosterMedia image={bg} /> : undefined}
        >
          {post.excerpt && <p className="ph-desc">{post.excerpt}</p>}
        </PosterFeature>
      </PosterHero>

      <div className="ls-wrap">
        <article className="post-body">
          {post.body.map((para, i) => <p key={i}>{para}</p>)}
          <div className="post-actions">
            <Link href="/blog" className="btn-ghost">← Înapoi la blog</Link>
            <Link href="/turnee" className="btn-primary">Vezi turneele active</Link>
          </div>
        </article>
      </div>
    </>
  );
}
