import Link from "next/link";
import { gameArt } from "../lib/steam";
import { bgImage, bgUrl, IMG_W } from "../lib/img";
import { getGamesMap } from "../lib/db/queries/games";
import { getPosts } from "../lib/db/queries/posts";

export async function BlogStrip({ limit }: { limit?: number }) {
  const [GAMES, posts] = await Promise.all([getGamesMap(), getPosts()]);
  const list = limit ? posts.slice(0, limit) : posts;
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Recap-uri & știri</h2>
        </div>
        <Link href="/blog" className="ls-ghost-btn">Vezi toate →</Link>
      </div>
      <div className="blog-grid">
        {list.map((p) => {
          const g = p.gameSlug ? GAMES[p.gameSlug] : undefined;
          const bg = bgImage(p.imageUrl, IMG_W.banner) ?? gameArt(g, "banner");
          const src = bgUrl(bg);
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
  );
}
