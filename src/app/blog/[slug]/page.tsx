import Link from "next/link";
import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";
import { getPostViewBySlug } from "../../lib/db/queries/posts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostViewBySlug(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      ...(post.imageUrl ? { images: [post.imageUrl] } : {}),
    },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostViewBySlug(slug);
  if (!post) notFound();
  const GAMES = await getGamesMap();
  const g = post.gameSlug ? GAMES[post.gameSlug] : undefined;
  const bg = post.imageUrl ? `url(${post.imageUrl})` : gameArt(g, "banner");

  return (
    <>
      <section className="page-hero" style={{ paddingTop: 60, paddingBottom: 40 }}>
        <div style={{ marginBottom: 16 }}>
          <span className="tag" style={{ color: "var(--blg-mvp-gold)" }}>{post.tag}</span>
          <span style={{ margin: "0 12px", color: "var(--fg-4)" }}>·</span>
          <span className="mono" style={{ fontSize: 12, color: "var(--fg-3)", letterSpacing: "0.12em" }}>
            {[post.date, post.read, g?.short ?? post.gameSlug].filter(Boolean).join(" · ")}
          </span>
        </div>
        <h1 style={{ maxWidth: 900, margin: "0 auto" }}>{post.title}</h1>
      </section>

      <div className="ls-wrap">
        <article style={{ maxWidth: 720, margin: "0 auto", padding: "40px 0 80px" }}>
          {bg && (
            <div
              style={{
                height: 340,
                borderRadius: 16,
                backgroundImage: bg,
                backgroundSize: "cover",
                backgroundPosition: "center",
                marginBottom: 40,
              }}
            />
          )}
          <p style={{ fontSize: 18, lineHeight: 1.7, marginBottom: 24, color: "var(--fg-2)" }}>
            {post.excerpt}
          </p>
          {post.body.map((para, i) => (
            <p key={i} style={{ fontSize: 16, lineHeight: 1.75, marginBottom: 20, color: "var(--fg-2)" }}>
              {para}
            </p>
          ))}

          <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
            <Link href="/blog" className="btn-ghost">← Înapoi la blog</Link>
            <Link href="/turnee" className="btn-primary">Vezi turneele active</Link>
          </div>
        </article>
      </div>
    </>
  );
}
