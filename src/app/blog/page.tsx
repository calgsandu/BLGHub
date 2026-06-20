import Link from "next/link";
import { POSTS } from "../lib/data";
import { STEAM_HEADER } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";

export const dynamic = "force-dynamic";

export const metadata = { title: "Blog & Recap-uri — BLG Hub" };

export default async function BlogPage() {
  const GAMES = await getGamesMap();
  return (
    <>
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Recap-uri <span className="accent">& Știri</span></h1>
        <p>Ce s-a întâmplat pe scenă, ce vine în sezonul curent, ghiduri pentru jucători.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="blog-grid">
            {POSTS.map((p) => {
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
      </div>
    </>
  );
}
