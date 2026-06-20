import Link from "next/link";
import { POSTS } from "../lib/data";
import { STEAM_HEADER } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";

export async function BlogStrip({ limit }: { limit?: number }) {
  const GAMES = await getGamesMap();
  const list = limit ? POSTS.slice(0, limit) : POSTS;
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <div className="ls-eyebrow">04 · Blog</div>
          <h2 className="ls-title">Recap-uri & știri</h2>
          <p className="ls-sub">Ce s-a întâmplat și ce vine pe arenă.</p>
        </div>
        <Link href="/blog" className="ls-ghost-btn">Vezi toate →</Link>
      </div>
      <div className="blog-grid">
        {list.map((p) => {
          const g = GAMES[p.gameId];
          return (
            <Link href={`/blog/${p.slug}`} key={p.id} className="blog-card">
              <div className="blog-img" style={{ backgroundImage: g?.steamAppId ? `url(${STEAM_HEADER(g.steamAppId)})` : undefined }}>
                <span className="blog-tag">{p.tag}</span>
              </div>
              <div className="blog-body">
                <div className="blog-meta">{p.date} · {p.read} · {g?.short ?? p.gameId}</div>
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
