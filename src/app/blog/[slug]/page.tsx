import Link from "next/link";
import { notFound } from "next/navigation";
import { POSTS } from "../../lib/data";
import { STEAM_HEADER } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  const GAMES = await getGamesMap();
  const g = GAMES[post.gameId];

  return (
    <>
      <section className="page-hero" style={{ paddingTop: 60, paddingBottom: 40 }}>
        <div className="arena-grid" />
        <div style={{ marginBottom: 16 }}>
          <span className="tag" style={{ color: "var(--blg-mvp-gold)" }}>{post.tag}</span>
          <span style={{ margin: "0 12px", color: "var(--fg-4)" }}>·</span>
          <span className="mono" style={{ fontSize: 12, color: "var(--fg-3)", letterSpacing: "0.12em" }}>
            {post.date} · {post.read} · {g?.short ?? post.gameId}
          </span>
        </div>
        <h1 style={{ maxWidth: 900, margin: "0 auto" }}>{post.title}</h1>
      </section>

      <div className="ls-wrap">
        <article style={{ maxWidth: 720, margin: "0 auto", padding: "40px 0 80px" }}>
          <div
            style={{
              height: 340,
              borderRadius: 16,
              backgroundImage: g?.steamAppId ? `url(${STEAM_HEADER(g.steamAppId)})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
              marginBottom: 40,
            }}
          />
          <p style={{ fontSize: 18, lineHeight: 1.7, marginBottom: 24, color: "var(--fg-2)" }}>
            {post.excerpt}
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.75, marginBottom: 20, color: "var(--fg-2)" }}>
            Ediția BLG Hub a fost printre cele mai disputate din istoria competiției locale. Echipele au pornit, doar una a rămas în picioare. În acest recap punem cap la cap cele mai importante momente, deciziile tactice care au făcut diferența și jucătorii care au impus tonul.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.75, marginBottom: 20, color: "var(--fg-2)" }}>
            Format: dublu eliminare, BO3 din semifinale, BO5 în marea finală. Premii totale: 50 000 MDL plus echipament și slot direct pentru calificările internaționale.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.75, marginBottom: 40, color: "var(--fg-2)" }}>
            <em>Articol complet în pregătire. Abonează-te la newsletter ca să fii primul care îl citește.</em>
          </p>

          <div style={{ display: "flex", gap: 12 }}>
            <Link href="/blog" className="btn-ghost">← Înapoi la blog</Link>
            <Link href="/turnee" className="btn-primary">Vezi turneele active</Link>
          </div>
        </article>
      </div>
    </>
  );
}
